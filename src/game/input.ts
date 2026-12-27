import type { Sound } from './audio'
import type { Action } from './contracts'

const actions: Record<string, Action> = {
  KeyE: 'use',
  KeyH: 'hint',
  KeyR: 'reset',
  KeyQ: 'blue',
  KeyF: 'orange',
  KeyV: 'camera',
  Space: 'jump',
  Digit1: 'blue',
  Digit2: 'orange',
  PageUp: 'scrollUp',
  PageDown: 'scrollDown',
  BracketLeft: 'scrollUp',
  BracketRight: 'scrollDown',
}

export class Input {
  enabled = false
  yaw = 0
  pitch = 0
  stickX = 0
  stickZ = 0
  readonly keys = new Set<string>()
  private events = new AbortController()
  private pointer: { id: number; x: number; y: number; distance: number } | null = null
  private lastWheel = 0

  constructor(
    private canvas: HTMLCanvasElement,
    private audio: Sound,
    command: (a: Action) => void,
  ) {
    const opts = { signal: this.events.signal }
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.enabled || e.metaKey || e.altKey || e.ctrlKey) return
        if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'PageUp' || e.code === 'PageDown')
          e.preventDefault()
        this.keys.add(e.code)
        if (!e.repeat && actions[e.code]) command(actions[e.code])
      },
      opts,
    )
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), opts)
    window.addEventListener('blur', () => this.clear(), opts)
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts)
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled) return
        const now = performance.now()
        if (now - this.lastWheel < 60) return
        this.lastWheel = now
        if (Math.abs(e.deltaY) > 4) command(e.deltaY > 0 ? 'scrollDown' : 'scrollUp')
      },
      { ...opts, passive: true },
    )
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled || (e.button !== 0 && e.button !== 2)) return
        e.preventDefault()
        if (document.pointerLockElement === canvas) {
          command(e.button === 0 ? 'blue' : 'orange')
        } else {
          // Seamlessly re-acquire pointer lock whenever the player clicks back into the game canvas
          if (e.pointerType === 'mouse' && canvas.requestPointerLock) {
            try {
              const req = canvas.requestPointerLock() as unknown as Promise<void> | undefined
              req?.catch?.(() => {})
            } catch {
              /* Drag-to-look fallback remains active if pointer lock is blocked. */
            }
          }
          if (!this.pointer) {
            this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0 }
            try {
              canvas.setPointerCapture(e.pointerId)
            } catch {
              /* Ignore capture errors when pointer lock takes over immediately. */
            }
          }
        }
      },
      opts,
    )
    document.addEventListener(
      'mousemove',
      (e) => {
        if (this.enabled && document.pointerLockElement === canvas) this.look(e.movementX, e.movementY, 0.00235)
      },
      opts,
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        const p = this.pointer
        if (!p || !this.enabled || p.id !== e.pointerId || document.pointerLockElement === canvas) return
        const dx = e.clientX - p.x,
          dy = e.clientY - p.y
        p.x = e.clientX
        p.y = e.clientY
        p.distance += Math.abs(dx) + Math.abs(dy)
        this.look(dx, dy, e.pointerType === 'touch' ? 0.0055 : 0.0044)
      },
      opts,
    )
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (this.pointer?.id !== e.pointerId) return
        if (this.enabled && this.pointer.distance < 6 && e.pointerType !== 'touch' && document.pointerLockElement !== canvas)
          command(e.button === 2 ? 'orange' : 'blue')
        this.pointer = null
      },
      opts,
    )
    canvas.addEventListener(
      'lostpointercapture',
      () => {
        this.pointer = null
      },
      opts,
    )
  }

  private look(dx: number, dy: number, factor: number) {
    const speed = factor * this.audio.settings.sensitivity
    this.yaw -= dx * speed
    this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * speed * (this.audio.settings.invert ? -1 : 1)))
  }

  get x() {
    return this.stickX + Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'))
  }
  get z() {
    return this.stickZ + Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW'))
  }

  step(dt: number) {
    const dx = Number(this.keys.has('ArrowRight')) - Number(this.keys.has('ArrowLeft'))
    const dy = Number(this.keys.has('ArrowDown')) - Number(this.keys.has('ArrowUp'))
    if (dx || dy) this.look(dx, dy, dt * (this.keys.has('ShiftLeft') ? 0.58 : 1.75))
  }
  clear() {
    this.keys.clear()
    this.pointer = null
    this.stickX = this.stickZ = 0
  }
  dispose() {
    this.events.abort()
    this.clear()
    this.canvas.style.cursor = ''
  }
}
