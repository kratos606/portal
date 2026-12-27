import * as T from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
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

const ANIM_FILES: [MixamoClipKey, string, string][] = [
  ['run', './models/mixamo/rifle-run.fbx', 'Rifle Run'],
  ['jump', './models/mixamo/rifle-jump.fbx', 'Rifle Jump'],
  ['runBack', './models/mixamo/run-backward.fbx', 'Run Backward'],
  ['runLeft', './models/mixamo/run-forward-left.fbx', 'Run Forward Left'],
  ['walkBack', './models/mixamo/walk-backward.fbx', 'Walk Backward'],
  ['walkLeft', './models/mixamo/walk-forward-left.fbx', 'Walk Forward Left'],
]

const TEXTURE_URLS = [
  './images/panel.jpg',
  './images/panel_normal.jpg',
  './images/steel.jpg',
  './images/steel_normal.jpg',
  './images/floor.jpg',
  './images/floor_normal.jpg',
]

const VOICE_URLS = [
  './voice/0-intro.mp3',
  './voice/laser.mp3',
  './voice/gap.mp3',
  './voice/reconstruct.mp3',
]

/**
 * Strip horizontal X/Z root-motion drift from Mixamo Hips.position tracks
 * while preserving natural vertical Y bounce/jump height so animations stay in-place.
 */
function stripRootMotion(clip: T.AnimationClip, name: string): T.AnimationClip {
  const cloned = clip.clone()
  cloned.name = name
  for (const track of cloned.tracks) {
    if (track.name.endsWith('.position') && /hips/i.test(track.name)) {
      const vals = track.values
      if (vals.length >= 3) {
        const baseX = vals[0]
        const baseZ = vals[2]
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = baseX
          vals[i + 2] = baseZ
        }
      }
    }
  }
  return cloned
}

function loadFBX(loader: FBXLoader, url: string): Promise<T.Group> {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject)
  })
}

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
    const totalSteps = 1 + ANIM_FILES.length + 2 // base character + 6 anims + physics + textures/voice
    let done = 0
    const bump = (label: string) => {
      done++
      onProgress(Math.min(99, Math.round((done / totalSteps) * 100)), label)
    }

    onProgress(4, 'Initializing physics & surface shaders...')
    const physicsTask = loadPhysics()
      .then((api) => {
        preloaded.physics = api
        bump('Physics engine online')
      })
      .catch(() => bump('Physics fallback ready'))

    const mediaTask = Promise.all([
      ...TEXTURE_URLS.map(warmImage),
      ...VOICE_URLS.map((u) => fetch(u).catch(() => {})),
    ]).then(() => bump('PBR textures & Iris voice cached'))

    const loader = new FBXLoader()
    onProgress(12, 'Loading Mixamo character rig (Rifle Idle)...')
    try {
      const base = await loadFBX(loader, './models/mixamo/rifle-idle.fbx')
      // Normalize materials and measure exact height so feet plant cleanly at y = 0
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

      const clips = {} as Record<MixamoClipKey, T.AnimationClip>
      if (base.animations.length > 0) {
        clips.idle = stripRootMotion(base.animations[0], 'idle')
      } else {
        clips.idle = new T.AnimationClip('idle', 1, [])
      }
      bump('Mixamo character rig loaded')

      // Load all 6 additional Mixamo animation FBX files in parallel
      await Promise.all(
        ANIM_FILES.map(async ([key, url, title]) => {
          try {
            const animGroup = await loadFBX(loader, url)
            if (animGroup.animations.length > 0) {
              clips[key] = stripRootMotion(animGroup.animations[0], key)
            } else {
              clips[key] = clips.idle
            }
          } catch (err) {
            console.warn(`Animation ${title} failed to load, falling back to idle:`, err)
            clips[key] = clips.idle
          }
          bump(`Loaded Mixamo ${title}`)
        }),
      )

      preloaded.mixamo = { character: base, clips, scale, footOffset }
    } catch (err) {
      console.error('Failed to preload Mixamo FBX bundle:', err)
    }

    await Promise.all([physicsTask, mediaTask])
    onProgress(100, 'YB Labs facility ready')
  })()

  return bootPromise
}
