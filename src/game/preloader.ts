import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { loadPhysics, type Bullet } from './physics'

export type MixamoClipKey = 'idle' | 'run' | 'jump' | 'runBack' | 'runLeft' | 'walkBack' | 'walkLeft'

export interface MixamoBundle {
  character: T.Group
  clips: Record<MixamoClipKey, T.AnimationClip>
  scale: number
  footOffset: number
}

export interface PreloadState {
  mixamo: MixamoBundle | null
  physics: Bullet | null
}

export const preloaded: PreloadState = {
  mixamo: null,
  physics: null,
}

const CLIP_KEYS: MixamoClipKey[] = ['idle', 'run', 'jump', 'runBack', 'runLeft', 'walkBack', 'walkLeft']

const TEXTURE_URLS = [
  './images/panel.webp',
  './images/panel_normal.webp',
  './images/steel.webp',
  './images/steel_normal.webp',
  './images/floor.webp',
  './images/floor_normal.webp',
]

const VOICE_URLS = [
  './voice/0-intro.mp3',
  './voice/laser.mp3',
  './voice/gap.mp3',
  './voice/reconstruct.mp3',
]

function warmImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = url
  })
}

let bootPromise: Promise<void> | null = null

export function preloadAllAssets(onProgress: (percent: number, label: string) => void): Promise<void> {
  if (bootPromise) {
    onProgress(100, 'Facility ready')
    return bootPromise
  }

  bootPromise = (async () => {
    let pct = 5
    const emit = (next: number, label: string) => {
      pct = Math.max(pct, Math.min(99, Math.round(next)))
      onProgress(pct, label)
    }

    emit(8, 'Initializing physics & surface shaders...')
    const physicsTask = loadPhysics()
      .then((api) => {
        preloaded.physics = api
        emit(pct + 22, 'Physics engine online')
      })
      .catch(() => emit(pct + 22, 'Physics fallback ready'))

    const mediaTask = Promise.all([
      ...TEXTURE_URLS.map(warmImage),
      ...VOICE_URLS.map((u) => fetch(u).catch(() => {})),
    ]).then(() => emit(pct + 22, 'WebP PBR textures & Iris voice cached'))

    // Load single Draco-compressed GLB containing the character mesh, WebP textures, and all 7 animations
    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath('./draco/')
    const loader = new GLTFLoader()
    loader.setDRACOLoader(dracoLoader)

    emit(16, 'Streaming Draco character rig & animations...')
    try {
      const gltf = await new Promise<{ scene: T.Group; animations: T.AnimationClip[] }>((resolve, reject) => {
        loader.load(
          './models/character.glb',
          (res) => resolve(res as unknown as { scene: T.Group; animations: T.AnimationClip[] }),
          (ev) => {
            if (ev.lengthComputable && ev.total > 0) {
              const frac = ev.loaded / ev.total
              emit(16 + frac * 42, `Streaming Draco character (${Math.round(frac * 100)}%)...`)
            }
          },
          reject,
        )
      })

      const base = gltf.scene
      base.traverse((obj) => {
        if ((obj as T.Mesh).isMesh) {
          const m = obj as T.Mesh
          m.frustumCulled = false
          m.castShadow = false
          m.receiveShadow = false
        }
      })
      base.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(base)
      const rawHeight = Math.max(0.001, box.max.y - box.min.y)
      const targetHeight = 1.72
      const scale = targetHeight / rawHeight
      const footOffset = -box.min.y * scale

      const byName = new Map<string, T.AnimationClip>()
      for (const clip of gltf.animations) {
        byName.set(clip.name, clip)
      }
      const fallback = byName.get('idle') ?? gltf.animations[0] ?? new T.AnimationClip('idle', 1, [])
      const clips = {} as Record<MixamoClipKey, T.AnimationClip>
      for (const key of CLIP_KEYS) {
        clips[key] = byName.get(key) ?? fallback
      }

      preloaded.mixamo = { character: base, clips, scale, footOffset }
      emit(88, 'Draco character rig & 7 animations decoded')
    } catch (err) {
      console.warn('Draco GLB character failed to preload:', err)
      preloaded.mixamo = null
    } finally {
      dracoLoader.dispose()
    }

    await Promise.all([physicsTask, mediaTask])
    onProgress(100, 'YB Labs facility ready')
  })()

  return bootPromise
}
