import * as T from 'three'
import { chambers } from '../content'
import type { GameEvents, Action, Hud } from './contracts'
import { initialHud } from './contracts'
import type { Sound } from './audio'
import { Body, Physics, type Bullet } from './physics'
import { makeLayout, UP, V, Z, type Layout } from './layout'
import type { Input } from './input'
import { Portals } from './portals'
import { palette, release, type Maps } from './graphics'
import { Architecture } from './architecture'
import { Iris, Pilot, Projector, ReconstructionPod } from './actors'
import { Devices } from './devices'
import { Discharge, Energy } from './energy'
import { Dessert } from './cake'
import { Elevator } from './elevator'

const horizontal = (a: T.Vector3, b: T.Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
const gateColors = ['#1c9bff', '#ff9227']

export class Chamber {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(67, 1, 0.025, 80)
  readonly level: Layout
  readonly physics: Physics
  readonly player: Body
  readonly cube?: Body
  readonly portals: Portals
  readonly energy: Energy
  private readonly info: (typeof chambers)[number]
  private readonly architecture: Architecture
  private readonly devices: Devices
  private readonly entryElevator: Elevator
  private readonly exitElevator?: Elevator
  private readonly entryDoorBody: Body
  private readonly exitDoorBody?: Body
  private readonly iris: Iris
  private readonly pilot: Pilot
  private readonly pod: ReconstructionPod
  private readonly pulse: Discharge
  private readonly dessert?: Dessert
  private readonly bridge?: Body
  private bridgeX: number | null = null
  private time = 0
  private stepPhase = 0
  private walk = 0
  private foot = 0
  private lastGround = -1
  private jumpUntil = -1
  private cushion = 0
  private noticeUntil = -1
  private captionUntil = -1
  private introAt = -1
  private pressed = false
  private projected = false
  private finished = false
  private arriving = true
  private arriveTime = 0
  private arriveY = -3.4
  private entryOpen = false
  private entryClosed = false
  private inExitLock = false
  private riding = false
  private rideTime = 0
  private rideY = 0
  private rideStart = V()
  private fizzled = false
  private thirdPerson = false
  private health = 100
  private damage = 0
  private lastLaserAt = -10
  private lastZapAt = -10
  private lastLaserVoiceAt = -10
  private lastGapVoiceAt = -10
  private reconstructing = false
  private reconstructTime = 0
  private reconstructReason = ''
  private hud: Hud = { ...initialHud }
  private lastHud = ''

  constructor(
    index: number,
    api: Bullet,
    maps: Maps,
    private input: Input,
    private sound: Sound,
    private gun: Projector,
    private events: GameEvents,
  ) {
    this.level = makeLayout(index)
    this.info = chambers[index]
    this.physics = new Physics(api)
    const l = this.level
    for (const s of l.solids) this.physics.solid(s.center, s.size)
    if (l.pad) this.physics.solid(l.pad.clone().add(V(0, 0.024)), V(1.91, 0.055, 1.91))
    // Entry doorway blocker: solid while arriving and after player enters the chamber
    this.entryDoorBody = this.physics.solid(l.entry.clone().add(V(0, 1.6, -0.05)), V(3.4, 3.2, 0.4))
    if (!l.cake) {
      // Exit doorway blocker: solid while exit is locked, disabled when unlocked
      this.exitDoorBody = this.physics.solid(l.exit.clone().add(V(0, 1.6, 0.05)), V(3.4, 3.2, 0.4))
    }
    if (index === 2) {
      this.bridge = this.physics.solid(V(0, -0.12), V(2.6, 0.29, 2 * Z))
      this.bridge.enable(false)
    }
    this.player = this.physics.player(l.spawn)
    if (l.cube) this.cube = this.physics.cube(l.cube)
    const p = palette()
    this.architecture = new Architecture(this.scene, l, maps, p)
    this.portals = new Portals(l, this.scene)
    this.devices = new Devices(this.scene, p, l)
    this.entryElevator = new Elevator(this.scene, p, l.entry, 'entry')
    if (!l.cake) this.exitElevator = new Elevator(this.scene, p, l.exit, 'exit')
    this.energy = new Energy(this.scene, p, l)
    this.pulse = new Discharge(this.scene)
    this.iris = new Iris(
      this.scene,
      p,
      V(index === 5 ? 3.96 : -0.87, 3.8 + Math.min(l.gallery, 0.83), index === 5 ? -2.65 : 1.18),
    )
    this.pilot = new Pilot(this.scene, p)
    this.pod = new ReconstructionPod(this.scene, p)
    if (l.cake) this.dessert = new Dessert(this.scene, p)
    this.reset(true)
  }

  private reset(first = false) {
    this.hud = { ...initialHud }
    this.pressed = false
    this.projected = false
    this.pulse.clear()
    this.finished = false
    this.arriving = true
    this.arriveTime = 0
    this.arriveY = -3.4
    this.entryOpen = false
    this.entryClosed = false
    this.inExitLock = false
    this.riding = false
    this.rideTime = 0
    this.rideY = 0
    this.fizzled = false
    this.health = 100
    this.damage = 0
    this.lastLaserAt = -10
    this.lastZapAt = -10
    this.reconstructing = false
    this.reconstructTime = 0
    this.reconstructReason = ''
    this.pilot.setThirdPerson(this.thirdPerson)
    this.entryElevator.reset()
    this.exitElevator?.reset()
    this.entryDoorBody.enable(true)
    this.exitDoorBody?.enable(true)
    this.player.warp(this.level.spawn)
    this.player.cooldown = 0.2
    if (this.cube && this.level.cube) {
      this.cube.held(false)
      this.cube.warp(this.level.cube)
      this.cube.cooldown = 0.2
    }
    this.input.clear()
    this.input.yaw = 0
    this.input.pitch = this.level.index === 3 ? -0.038 : 0.011
    this.portals.reset()
    this.setBridge()
    this.gun.fire(0)
    this.captionUntil = 0
    this.jumpUntil = -1
    this.lastGround = -1
    this.stepPhase = this.walk = this.foot = 0
    this.cushion = 0.65
    this.introAt = first ? this.time + 0.9 : -1
    this.view()
    this.energy.update(this.time, this.portals, false)
    if (!first) {
      this.sound.quiet()
      this.sound.select()
      this.notify('Chamber reset')
      this.events.flash('#cedbe5')
    }
  }

  private setBridge() {
    if (!this.bridge) return
    const gate = this.portals.output('bridge')
    const x = gate?.face.id === 'projector' ? gate.center.x : null
    if (x === this.bridgeX) return
    this.bridge.enable(false)
    if (x !== null) {
      this.bridge.warp(V(x, -0.12))
      this.bridge.enable(true)
      this.sound.open()
    }
    this.bridgeX = x
  }

  private notify(text: string, duration = 1.65) {
    this.hud.notice = text
    this.noticeUntil = this.time + duration
  }
  private say(text: string) {
    this.hud.caption = text
    this.captionUntil = this.time + Math.max(4, text.length * 0.076 + 0.5)
    this.sound.speak(text)
  }
  private view() {
    const c = this.camera
    if (this.arriving) {
      const center = this.entryElevator.center
      const vib = this.arriveTime < 0.62 ? Math.sin(this.arriveTime * 34) * 0.0025 : 0
      c.position.set(center.x, center.y + 1.61 + this.arriveY + vib, center.z)
    } else if (this.riding && this.exitElevator) {
      const center = this.exitElevator.center
      const blend = Math.min(1, this.rideTime / 0.55)
      const px = T.MathUtils.lerp(this.rideStart.x, center.x, blend)
      const pz = T.MathUtils.lerp(this.rideStart.z, center.z, blend)
      const py = T.MathUtils.lerp(this.rideStart.y + 0.69, center.y + 1.61, blend)
      const vib = this.rideTime > 0.55 ? Math.sin(this.rideTime * 34) * 0.0035 : 0
      c.position.set(px, py + this.rideY + vib, pz)
    } else if (this.reconstructing) {
      const target = this.player.pos.clone().add(V(0, 0.25, 0))
      const zDir = target.z >= 0 ? -1 : 1
      const angle = -0.75 + Math.min(1, this.reconstructTime / 2.2) * 1.5
      const desired = target.clone().add(V(Math.sin(angle) * 3.25, 0.92, zDir * Math.cos(angle) * 3.25))
      const toCam = desired.clone().sub(target)
      let maxDist = toCam.length()
      const ray = new T.Ray(target, toCam.clone().normalize())
      const hit = V()
      for (const solidBox of this.level.solids) {
        if (ray.intersectBox(solidBox.bounds, hit)) {
          const d = hit.distanceTo(target) - 0.25
          if (d < maxDist) maxDist = Math.max(1.2, d)
        }
      }
      c.position.copy(target).addScaledVector(ray.direction, maxDist)
      c.lookAt(target)
      c.updateMatrixWorld()
      return
    } else if (this.thirdPerson) {
      const eye = this.player.pos.clone().add(V(0, 0.72, 0))
      const euler = new T.Euler(this.input.pitch, this.input.yaw, 0, 'YXZ')
      const forward = V(0, 0, -1).applyEuler(euler).normalize()
      const right = V(1, 0, 0).applyEuler(euler).normalize()
      const desired = eye
        .clone()
        .addScaledVector(forward, -2.55)
        .addScaledVector(right, 0.44)
        .add(V(0, 0.22, 0))
      const toCam = desired.clone().sub(eye)
      let maxDist = toCam.length()
      const ray = new T.Ray(eye, toCam.clone().normalize())
      const hit = V()
      for (const s of this.level.solids) {
        if (ray.intersectBox(s.bounds, hit)) {
          const d = hit.distanceTo(eye) - 0.24
          if (d < maxDist) maxDist = Math.max(0.45, d)
        }
      }
      c.position.copy(eye).addScaledVector(ray.direction, maxDist)
    } else {
      c.position.copy(this.player.pos)
      c.position.y += 0.69 + Math.sin(this.stepPhase * 2) * this.walk * 0.019
    }
    c.rotation.set(this.input.pitch, this.input.yaw, 0, 'YXZ')
    c.updateMatrixWorld()
  }
  private canPick() {
    if (!this.cube || this.cube.pos.distanceTo(this.player.pos) > 3.65) return false
    const dir = this.cube.pos.clone().sub(this.camera.position)
    const r = new T.Ray(this.camera.position, dir.clone().normalize())
    const hit = V()
    return (
      r.direction.dot(this.camera.getWorldDirection(V())) > -0.12 &&
      !this.level.solids.some(
        (s) => r.intersectBox(s.bounds, hit) && hit.distanceTo(this.camera.position) < dir.length() - 0.12,
      )
    )
  }
  private atTerminal() {
    if (this.hud.carrying || horizontal(this.level.terminal, this.player.pos) >= 3.65 || this.player.pos.y >= 3)
      return false
    const toScreen = this.level.terminal.clone().add(V(0, 1.61)).sub(this.camera.position).normalize()
    return this.camera.getWorldDirection(V()).dot(toScreen) > 0.45
  }
  private use() {
    this.view()
    if (this.atTerminal()) {
      this.sound.select()
      this.devices.terminal.toggle()
      return
    }
    if (this.level.cake) {
      if (horizontal(this.player.pos, this.level.cake) < 3.35) this.finish()
      else this.notify('Move closer to the cake')
      return
    }
    const cube = this.cube
    if (!cube) {
      this.notify('Use the two portal triggers')
      return
    }
    if (this.hud.carrying) {
      cube.held(false)
      this.projected = false
      this.hud.carrying = false
      cube.velocity(this.player.vel.clone().multiplyScalar(0.35))
      this.sound.pick(false)
    } else if (this.canPick()) {
      cube.held(true)
      this.hud.carrying = true
      this.pressed = false
      this.sound.pick(true)
    } else this.notify('Move closer to the cube')
  }
  command(key: Action) {
    if (this.finished || this.riding || this.arriving || this.reconstructing) return
    if (key === 'camera') {
      this.thirdPerson = !this.thirdPerson
      this.pilot.setThirdPerson(this.thirdPerson)
      this.sound.select()
      this.notify(this.thirdPerson ? 'Third-person view' : 'First-person view', 1.2)
      return
    }
    if (key === 'scrollUp' || key === 'scrollDown') {
      if (this.devices.terminal.isOpen() && horizontal(this.level.terminal, this.player.pos) < 4.5) {
        this.devices.terminal.scroll(key === 'scrollDown' ? 220 : -220)
        this.sound.hover()
      }
      return
    }
    if (key === 'use') this.use()
    if (key === 'jump') this.jumpUntil = this.time + 0.16
    if (key === 'reset') this.reset()
    if (key === 'hint') {
      this.introAt = -1
      this.hud.hint = !this.hud.hint
      if (this.hud.hint) this.say(this.info.hint)
      else {
        this.hud.caption = ''
        this.sound.quiet()
      }
    }
    if (key === 'blue' || key === 'orange') {
      const index = key === 'orange' ? 1 : 0
      this.view()
      const { gate, point } = this.portals.aim(this.camera.position, this.camera.getWorldDirection(V()))
      this.gun.fire(index)
      this.pilot.triggerFire(index)
      this.pulse.fire(this.camera, point, index, this.time)
      if (!gate || !this.portals.set(index, gate)) {
        this.sound.fail()
        this.notify(!gate ? 'Aim at a white panel' : 'Portals need separate openings')
      } else {
        this.hud.notice = ''
        this.sound.shot(index)
        this.setBridge()
        this.energy.update(this.time, this.portals, this.pressed)
      }
    }
  }

  private move(dt: number) {
    const player = this.player,
      input = this.input
    input.step(dt)
    const move = V(input.x, 0, input.z).clampLength(0, 1).applyAxisAngle(UP, input.yaw)
    const velocity = player.vel.clone()
    const acceleration = player.grounded ? 21 : player.cooldown > 0 ? 2 : 8
    velocity.x = T.MathUtils.damp(velocity.x, move.x * 5.15, acceleration, dt)
    velocity.z = T.MathUtils.damp(velocity.z, move.z * 5.15, acceleration, dt)
    const lift = this.level.lift
    if (player.grounded) this.lastGround = this.time
    if (lift && this.pressed && horizontal(player.pos, lift) < 1.33) {
      velocity.y = 4.65
      velocity.x += (lift.x - player.pos.x) * dt * 22
      velocity.z += (lift.z - player.pos.z) * dt * 22
    } else if (this.jumpUntil >= this.time && this.time - this.lastGround < 0.1 && velocity.y < 1.5) {
      velocity.y = 6.6
      this.lastGround = -1
      this.jumpUntil = -1
      this.sound.step()
    }
    player.velocity(velocity)
    if (this.cube && this.hud.carrying) {
      const aim = V(-0.29, 0, -2.16).applyAxisAngle(UP, input.yaw)
      aim.y = T.MathUtils.clamp(0.055 + 1.91 * Math.sin(input.pitch), -0.34, 1.42)
      aim.add(player.pos)
      const grip = this.portals.projectGrip(player.pos, aim)
      if (Boolean(grip) !== this.projected) {
        this.cube.warp(grip || player.pos)
        this.projected = Boolean(grip)
      }
      const want = (grip || aim).sub(this.cube.pos).multiplyScalar(15).clampLength(0, 19)
      want.y += 0.2
      this.cube.velocity(want)
    }
  }

  private transfer() {
    const pass = this.portals.cross(this.player)
    if (pass) {
      const heading = V(0, 0, -1).applyAxisAngle(UP, this.input.yaw).applyQuaternion(pass.rotation)
      if (pass.vertical) {
        if (!pass.out.y) heading.copy(pass.out)
        this.input.pitch = pass.out.y ? -0.22 : -0.06
      }
      if (Math.hypot(heading.x, heading.z) > 0.01) this.input.yaw = Math.atan2(-heading.x, -heading.z)
      if (this.cube && this.hud.carrying) {
        const carry = V(0, 0.27, -1.58).applyAxisAngle(UP, this.input.yaw).add(this.player.pos)
        this.cube.warp(carry, this.player.vel)
        this.projected = false
        this.cube.cooldown = 0.4
      }
      this.sound.transit()
      if (this.level.lift && !pass.out.y && this.hud.powered) {
        this.hud.hint = false
        this.say(this.info.solved)
      }
      this.events.flash(gateColors[pass.color])
    }
    if (this.cube && !this.hud.carrying && this.portals.cross(this.cube)) this.sound.transit()
  }

  private startReconstruction(reason: 'laser' | 'gap') {
    if (this.reconstructing) return
    this.reconstructing = true
    this.reconstructTime = 0
    this.reconstructReason = reason === 'laser' ? 'THERMAL BEAM FATALITY' : 'CHAMBER HAZARD RECOVERY'
    this.walk = 0
    const checkpoint = this.level.index === 4 && this.pressed
    this.player.warp(checkpoint ? V(0, 3.55, -7.3) : V(this.level.entry.x, 0.92, Z - 2.2))
    this.input.yaw = 0
    this.input.pitch = 0
    this.health = 100
    this.damage = 0
    this.projected = false
    this.cushion = 2.6
    if (this.hud.carrying && this.cube) this.cube.warp(this.player.pos.clone().add(V(0, 0.2, -1.68)))
    // Reveal Mixamo character inside the 3D holographic ReconstructionPod surrounding them!
    this.pilot.setThirdPerson(true)
    this.sound.reconstruct()
    this.events.flash(reason === 'laser' ? '#ec4525' : '#0b1824')
    if (reason === 'gap' && this.level.gap && this.time - this.lastGapVoiceAt > 7) {
      this.lastGapVoiceAt = this.time
      this.say('The gap is much too wide to clear by just jumping. Use the portal device.')
    } else if (reason === 'laser') {
      this.say('Reconstructing test subject. Try to stay intact this time.')
    }
  }

  private recover(dt: number) {
    if (this.riding || this.arriving || this.reconstructing) return
    this.cushion -= dt
    const pos = this.player.pos
    const inExitLock =
      !this.level.cake && pos.z < -Z + 0.2 && pos.z > -Z - 8.2 && Math.abs(pos.x - this.level.exit.x) < 3.2
    const inEntryLock = pos.z > Z - 0.2 && pos.z < Z + 8.2 && Math.abs(pos.x - this.level.entry.x) < 3.2
    const inLock = inExitLock || inEntryLock

    // Non-one-hit laser damage system with red damage vignette & GLaDOS warning
    const touchingLaser = this.cushion <= 0 && this.energy.touchesBeam(pos)
    if (touchingLaser) {
      this.lastLaserAt = this.time
      this.health = Math.max(0, this.health - 55 * dt)
      this.damage = Math.min(1, Math.max(this.damage + dt * 3.8, 1 - this.health / 100 + 0.28))
      if (this.time - this.lastZapAt > 0.26) {
        this.lastZapAt = this.time
        this.sound.zap()
      }
      if (this.time - this.lastLaserVoiceAt > 7.5 && this.health > 15) {
        this.lastLaserVoiceAt = this.time
        this.say('Avoid the laser. Thermal discouragement beams are calibrated to be mildly fatal.')
      }
      this.notify('Thermal beam hazard — avoid the laser!', 0.6)
      if (this.health <= 0) {
        this.startReconstruction('laser')
        return
      }
    } else {
      if (this.time - this.lastLaserAt > 2.0 && this.health < 100) {
        this.health = Math.min(100, this.health + 24 * dt)
      }
      const targetDmg = this.health < 100 ? (1 - this.health / 100) * 0.55 : 0
      this.damage = T.MathUtils.damp(this.damage, targetDmg, 6, dt)
    }

    // Falling into a gap or out of bounds triggers smooth reconstruction transition + gap voice line
    if (pos.y < -2.7 || (!inLock && (Math.abs(pos.x) > 11 || Math.abs(pos.z) > 12)) || pos.y > 11) {
      this.startReconstruction('gap')
      return
    }

    if (this.cube && this.level.cube) {
      const c = this.cube.pos
      if (c.y < -2.4 || Math.abs(c.x) > 10.2 || Math.abs(c.z) > 11.2 || c.y > 10.3) {
        this.cube.warp(this.level.cube)
        this.cube.held(false)
        this.hud.carrying = false
        this.notify('Cube returned to its starting point')
      }
    }
  }

  private circuit() {
    const { pad, beam, exit, cake, lift } = this.level
    const pos = this.player.pos
    const wasPressed = this.pressed

    // Once player walks into the chamber, shut the entry elevator & airlock behind them
    if (!this.entryClosed && pos.z < Z - 1.25) {
      this.entryClosed = true
      this.entryOpen = false
      this.entryDoorBody.enable(true)
      this.sound.open()
    }

    if (pad) {
      const cpos = this.cube?.pos
      const cubeOn =
        !!cpos &&
        !this.hud.carrying &&
        horizontal(pad, cpos) < 1.15 &&
        cpos.y > pad.y - 0.05 &&
        cpos.y < pad.y + 0.95
      const playerOn = horizontal(pad, pos) < 1.32 && pos.y > pad.y - 0.15 && pos.y < pad.y + 1.85
      this.pressed = cubeOn || playerOn
      if (this.pressed && !wasPressed) {
        this.sound.pick(true)
        if (lift) this.say('Funnel online. Now think vertically.')
        if (beam) this.say('Laser online. You can move both portals now.')
      } else if (!this.pressed && wasPressed) {
        this.sound.pick(false)
      }
    }

    const solved = (!pad || this.pressed) && (!beam || this.portals.output('laser')?.face.id === 'target')
    // Latch exit chamberlock once the player has crossed through the unlocked doorway
    if (!cake && (solved || this.hud.powered) && pos.z < exit.z - 0.45 && Math.abs(pos.x - exit.x) < 2.4) {
      this.inExitLock = true
    }

    const lit = solved || this.inExitLock
    if (!cake && this.hud.powered !== lit) {
      this.hud.powered = lit
      this.hud.hint = false
      this.exitDoorBody?.enable(!lit)
      this.sound.open()
      if (lit && !lift) {
        this.introAt = -1
        this.say(this.info.solved)
      }
    }

    if (!cake && this.exitElevator && !this.riding) {
      // Passing through the Emancipation Grill fizzles active portals without ever re-locking the elevator!
      if ((lit || this.inExitLock) && !this.fizzled && pos.z < exit.z - 1.15 && Math.abs(pos.x - exit.x) < 2.2) {
        this.fizzled = true
        this.inExitLock = true
        if (this.portals.bits) {
          this.portals.reset()
          this.setBridge()
          this.sound.fail()
          this.events.flash('#5ae4ff')
        }
      }
      // Stepping inside the circular exit elevator cab ALWAYS triggers the ride to the next chamber
      if (horizontal(pos, this.exitElevator.center) < 1.65 && Math.abs(pos.y - exit.y) < 2.2) {
        this.riding = true
        this.rideTime = 0
        this.rideStart.copy(pos)
        this.walk = 0
        this.hud.prompt = ''
        this.hud.objective = 'Ascending to next chamber...'
        this.sound.elevator()
      }
    }
  }

  private finish() {
    if (this.finished) return
    this.finished = true
    this.events.complete()
  }

  step(dt: number) {
    if (this.finished) return
    this.time += dt
    if (this.introAt >= 0 && this.time >= this.introAt) {
      this.say(this.info.intro)
      this.introAt = -1
    }
    if (this.arriving) {
      this.input.step(dt)
      this.arriveTime += dt
      if (!this.entryOpen && this.arriveTime >= 0.55) {
        this.entryOpen = true
        this.entryDoorBody.enable(false)
        this.sound.open()
      }
      if (this.arriveTime >= 0.85) {
        this.arriving = false
        this.player.warp(this.level.spawn)
      }
      return
    }
    if (this.reconstructing) {
      this.reconstructTime += dt
      if (this.reconstructTime >= 2.2) {
        this.reconstructing = false
        this.pilot.setThirdPerson(this.thirdPerson)
      }
      return
    }
    if (this.riding) {
      this.input.step(dt)
      this.rideTime += dt
      // Smoothly center view toward forward (0, 0) during ascent so arriving in the next elevator never snaps rotation
      if (this.rideTime > 0.45) {
        const wrappedYaw = Math.atan2(Math.sin(this.input.yaw), Math.cos(this.input.yaw))
        this.input.yaw = T.MathUtils.damp(wrappedYaw, 0, 3.2, dt)
        this.input.pitch = T.MathUtils.damp(this.input.pitch, 0.01, 3.2, dt)
      }
      if (this.rideTime >= 2.35) {
        this.finish()
      }
      return
    }
    this.move(dt)
    this.physics.step(dt)
    this.transfer()
    this.recover(dt)
    this.circuit()
    const vel = this.player.vel
    const speed = Math.min(1, Math.hypot(vel.x, vel.z) * 0.194)
    this.walk = T.MathUtils.damp(this.walk, this.player.grounded ? speed : 0, 11, dt)
    this.stepPhase += dt * 9.25 * this.walk
    if (this.stepPhase - this.foot > Math.PI) {
      this.foot = this.stepPhase
      this.sound.step()
    }
  }

  private status() {
    const h = this.hud,
      pos = this.player.pos
    const inLift = this.riding || this.arriving
    h.aim = !inLift && !!this.portals.aim(this.camera.position, this.camera.getWorldDirection(V())).gate
    h.portals = this.portals.bits
    h.prompt = ''
    if (!inLift) {
      if (this.atTerminal()) h.prompt = this.devices.terminal.prompt()
      else if (h.carrying) h.prompt = 'Drop cube'
      else if (this.canPick()) h.prompt = 'Pick up cube'
      else if (this.level.cake && horizontal(pos, this.level.cake) < 3.35) h.prompt = 'Take a slice'
    }
    if (this.time > this.noticeUntil) h.notice = ''
    if (this.time > this.captionUntil) h.caption = ''
    h.thirdPerson = this.thirdPerson
    h.health = Math.round(this.health)
    h.damage = Math.round(this.damage * 100) / 100
    h.reconstructing = this.reconstructing
    h.reconstructReason = this.reconstructReason
    const nearTerm = horizontal(this.level.terminal, pos) < 4.2 && this.devices.terminal.isOpen()
    h.terminalOpen = !inLift && !this.reconstructing && nearTerm
    h.terminalCanUp = h.terminalOpen && this.devices.terminal.canScrollUp()
    h.terminalCanDown = h.terminalOpen && this.devices.terminal.canScrollDown()
    h.objective = this.info.objective
    if (this.level.index === 0 && this.level.gap) {
      const farEdge = this.level.gap[0]
      const farGates = this.portals.gates.filter((gate) => gate && gate.center.z < farEdge)
      if (pos.z < farEdge && this.cube && this.cube.pos.z < farEdge) {
        h.objective = 'Drop the cube on the red switch.'
      } else if (!this.portals.linked || farGates.length !== 1) {
        h.objective = 'Link white panels on opposite sides of the gap.'
      }
    }
    if (this.level.index === 2 && this.bridgeX !== null)
      h.objective = 'Carry the cube across the light bridge to the switch.'
    if (this.level.index === 4 && this.pressed) h.objective = 'Relink the portals to route the laser.'
    if (this.arriving) {
      h.objective = 'Arriving at test chamber...'
    } else if (this.riding) {
      h.objective = 'Riding chamberlock elevator...'
    } else if (h.powered) {
      h.objective = 'Exit unlocked. Walk into the elevator.'
      if (this.level.lift && this.level.gap && pos.z > this.level.gap[0]) {
        h.objective =
          this.portals.output('cap')?.face.id === 'gallery'
            ? 'Step into the funnel and ride it up.'
            : 'Link the ceiling above the funnel to the high wall.'
      }
    }
    const key = JSON.stringify(h)
    if (key !== this.lastHud) {
      this.events.hud({ ...h })
      this.lastHud = key
    }
  }
  render(renderer: T.WebGLRenderer, aspect: number, dt: number, low: boolean) {
    const t = this.time
    this.arriveY = this.entryElevator.update(dt, t, this.arriving, this.arriveTime, this.entryClosed)
    if (this.exitElevator) {
      this.rideY = this.exitElevator.update(dt, t, this.riding, this.rideTime)
    }
    this.view()
    this.camera.aspect = aspect
    this.camera.fov = aspect < 1 ? Math.min(98, 67 + 60 * (1 - aspect)) : 67
    this.camera.updateProjectionMatrix()
    this.status()
    this.architecture.update(
      t,
      this.portals.gates[0]?.center,
      this.portals.gates[1]?.center,
      this.portals.gates[0]?.face.normal,
      this.portals.gates[1]?.face.normal,
    )
    this.iris.update(t, this.camera.position, !!this.hud.caption)
    this.devices.update(dt, this.pressed, this.hud.powered, this.entryOpen, this.cube?.pos)
    this.dessert?.update(t)
    this.pilot.update(
      this.player.pos,
      this.player.vel,
      this.input.yaw,
      this.input.pitch,
      this.stepPhase,
      this.walk,
      this.player.grounded,
      t,
      dt,
      this.hud.carrying,
    )
    this.pod.update(this.reconstructing, this.player.pos, this.reconstructTime, 2.2)
    this.energy.update(t, this.portals, this.pressed)
    this.pulse.update(t)
    this.portals.render(renderer, this.camera, t, low)
    renderer.clear()
    renderer.render(this.scene, this.camera)
    if (!this.thirdPerson && !this.reconstructing) {
      this.gun.update(aspect, dt, this.stepPhase, this.walk, this.hud.carrying, t)
      renderer.clearDepth()
      renderer.render(this.gun.scene, this.gun.camera)
    }
  }
  dispose() {
    this.physics.dispose()
    this.portals.dispose()
    release(this.scene)
  }
}
