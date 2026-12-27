import { WebGLRenderer } from 'three'
import { Projector } from './actors'
import type { Sound } from './audio'
import { Chamber } from './Chamber'
import type { Action, GameEvents, Session } from './contracts'
import { loadMaps, type Maps } from './graphics'
import { Input } from './input'
import { loadPhysics, type Bullet } from './physics'
import { preloaded } from './preloader'

const STEP = 1 / 90

export async function createLab(canvas: HTMLCanvasElement, sound: Sound, events: GameEvents): Promise<Session> {
  const probe = document.createElement('canvas').getContext('webgl2')
  const info = probe?.getExtension('WEBGL_debug_renderer_info')
  const software = !!(
    probe &&
    info &&
    /swiftshader|llvmpipe|software/i.test(probe.getParameter(info.UNMASKED_RENDERER_WEBGL))
  )
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  const lightweight = sound.settings.quality === 'Low' || (sound.settings.quality === 'Auto' && software)
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !lightweight,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.autoClear = false
  try {
    const [api, maps] = await Promise.all([preloaded.physics ? Promise.resolve(preloaded.physics) : loadPhysics(), loadMaps(renderer, lightweight), document.fonts.ready])
    return new Lab(renderer, api, maps, sound, events, software)
  } catch (e) {
    renderer.dispose()
    throw e
  }
}

class Lab implements Session {
  private chamber?: Chamber
  private readonly gun = new Projector()
  private readonly input: Input
  private frame = 0
  private last = 0
  private rendered = 0
  private lastMove = -1000
  private reduced = false
  private accumulator = 0
  private average = 0
  private frames = 0
  private budget = 4.2e6
  private aspect = 1
  private low = false
  private disposed = false
  private fence: WebGLSync | null = null
  private gl: WebGL2RenderingContext

  constructor(
    private renderer: WebGLRenderer,
    private api: Bullet,
    private maps: Maps,
    private sound: Sound,
    private events: GameEvents,
    private software: boolean,
  ) {
    this.gl = renderer.getContext() as WebGL2RenderingContext
    if (software) this.budget = 545000
    this.input = new Input(renderer.domElement, sound, (a) => this.command(a))
    renderer.domElement.addEventListener('webglcontextlost', this.lost)
    window.addEventListener('resize', this.resize)
    this.resize()
  }
  private lost = () => {
    this.events.error('Graphics context lost. Return to the menu and reload the chamber.')
  }
  private resize = () => {
    const canvas = this.renderer.domElement
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight
    this.aspect = w / h
    const setting = this.sound.settings.quality
    const pixels = setting === 'High' ? 6.4e6 : setting === 'Low' ? 600000 : this.reduced ? 320000 : this.budget
    this.low = pixels < 700000
    const maxRatio = Math.min(devicePixelRatio, 2)
    const ratio = Math.min(maxRatio, Math.sqrt(pixels / (w * h)))
    const dw = Math.max(1, Math.floor(w * ratio)),
      dh = Math.max(1, Math.floor(h * ratio))
    if (dw !== canvas.width || dh !== canvas.height) this.renderer.setSize(dw, dh, false)
    if (this.chamber && !this.input.enabled) this.chamber.render(this.renderer, this.aspect, 0, this.low)
  }
  begin(index: number) {
    cancelAnimationFrame(this.frame)
    this.chamber?.dispose()
    this.chamber = undefined
    this.chamber = new Chamber(index, this.api, this.maps, this.input, this.sound, this.gun, this.events)
    this.pause(false)
  }
  pause(value: boolean) {
    cancelAnimationFrame(this.frame)
    this.input.enabled = !value
    this.input.clear()
    if (!value) {
      this.resize()
      this.accumulator = 0
      this.rendered = this.last = 0
      this.lastMove = -1000
      this.frame = requestAnimationFrame(this.update)
    }
  }
  move(x: number, z: number) {
    this.input.stickX = x
    this.input.stickZ = z
  }
  command(a: Action) {
    if (this.input.enabled) this.chamber?.command(a)
  }

  private update = (now: number) => {
    if (this.disposed || !this.chamber || !this.input.enabled) return
    const active = this.chamber
    const seconds = this.last ? (now - this.last) * 0.001 : STEP
    this.last = now
    const dt = Math.max(0, Math.min(0.19, seconds))
    this.accumulator += dt
    try {
      while (this.accumulator >= STEP && this.input.enabled && this.chamber === active) {
        active.step(STEP)
        this.accumulator -= STEP
      }
      if (this.chamber !== active || !this.input.enabled) return
      // Do not let a slow software renderer queue many stale frames ahead of input.
      if (this.fence) {
        const status = this.gl.clientWaitSync(this.fence, 0, 0)
        if (status === this.gl.TIMEOUT_EXPIRED) {
          this.frame = requestAnimationFrame(this.update)
          return
        }
        this.gl.deleteSync(this.fence)
        this.fence = null
      }
      const frameTime = this.rendered ? Math.min(0.28, (now - this.rendered) * 0.001) : dt
      this.rendered = now
      if (this.software && this.sound.settings.quality === 'Auto') {
        const previous = active.camera.rotation
        const aiming = Math.abs(this.input.yaw - previous.y) + Math.abs(this.input.pitch - previous.x) > 0.001
        if (aiming || this.input.x || this.input.z || !active.player.grounded) this.lastMove = now
        const moving = now - this.lastMove < 520
        if (this.reduced !== moving) {
          this.reduced = moving
          this.resize()
        }
      }
      active.render(this.renderer, this.aspect, frameTime, this.low)
      if (this.software) {
        this.fence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        this.gl.flush()
      }
      if (!this.software && this.sound.settings.quality === 'Auto') {
        this.average += Math.min(frameTime, 0.25)
        this.frames++
        if (this.frames === 36) {
          const old = this.budget
          if (this.average > 1.35) this.budget = Math.max(1.8e6, old * 0.78)
          else if (this.average < 0.68) this.budget = Math.min(5.2e6, old * 1.15)
          if (this.budget !== old) this.resize()
          this.frames = this.average = 0
        }
      }
      this.frame = requestAnimationFrame(this.update)
    } catch (e) {
      console.error(e)
      this.events.error('Chamber stopped. Return to the main menu and try again.')
    }
  }
  dispose() {
    this.disposed = true
    if (this.fence) this.gl.deleteSync(this.fence)
    cancelAnimationFrame(this.frame)
    this.input.dispose()
    window.removeEventListener('resize', this.resize)
    this.renderer.domElement.removeEventListener('webglcontextlost', this.lost)
    this.chamber?.dispose()
    this.gun.dispose()
    Object.values(this.maps).forEach((map) => map.dispose())
    // The same canvas may be re-used when returning from the title screen.
    this.renderer.resetState()
    this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, false)
    this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    this.renderer.dispose()
  }
}
