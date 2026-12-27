import * as T from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { preloaded, type MixamoClipKey } from './preloader'
import {
  PI,
  TAU,
  axle,
  batch,
  billboard,
  box,
  drum,
  group,
  haze,
  ink,
  link,
  mesh,
  orb,
  paint,
  palette,
  plate,
  release,
  ring,
  solid,
  wire,
  type Paints,
} from './graphics'
import { UP, V } from './layout'

// The projector is a view model with its own depth buffer, not a physics body.
// Its fixed focal length keeps the muzzle out of walls during a crossing.
export class Projector {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(54, 1, 0.01, 3)
  private rig = group(this.scene)
  private core = solid(0x20afff)
  private jaws: T.Group[] = []
  private light = new T.PointLight(0x278fff, 0, 0.72)
  private kick = 0
  private sway = 0
  private grab = 0

  constructor() {
    const p = palette()
    const housing = group(this.rig)
    const ceramic = paint(0xb1b9bd, 105, 0x9aa5ad)
    const graphite = paint(0x141920, 100, 0x494f57)
    const satin = paint(0x343e46, 74, 0x979da2)
    // Turn the shell profile, with a gasket just behind its front lip.
    const profile = [
      [0.013, -0.1],
      [0.1, -0.05],
      [0.135, 0.012],
      [0.153, 0.084],
      [0.155, 0.137],
      [0.15, 0.18],
      [0.136, 0.237],
      [0.127, 0.263],
      [0.114, 0.278],
      [0.098, 0.284],
    ]
    const shell = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      64,
    )
    shell.computeVertexNormals()
    mesh(housing, shell, ceramic).rotation.x = -PI / 2
    wire(
      housing,
      graphite,
      0.0024,
      V(0, 0.123, 0.012),
      V(0, 0.153, -0.085),
      V(0, 0.155, -0.138),
      V(0, 0.15, -0.18),
      V(0, 0.136, -0.236),
      V(0, 0.118, -0.272),
    )
    axle(housing, p.black, 0.097, 0.207, 0, 0, -0.302)
    axle(housing, graphite, 0.078, 0.37, 0, 0, -0.404)
    for (const [radius, z, wide] of [
      [0.102, -0.283, 0.028],
      [0.1, -0.302, 0.015],
      [0.081, -0.346, 0.021],
      [0.083, -0.373, 0.006],
      [0.083, -0.411, 0.014],
      [0.101, -0.49, 0.038],
      [0.115, -0.53, 0.055],
      [0.109, -0.569, 0.023],
    ]) {
      axle(housing, graphite, radius, wide, 0, 0, z)
      ring(housing, p.rubber, radius, 0.0027, 0, 0, z + wide * 0.49)
    }
    for (let j = 0; j < 13; j++) ring(housing, satin, 0.079, 0.002, 0, 0, -0.415 - j * 0.0047)
    for (let i = 0; i < 12; i++) {
      const around = group(housing)
      around.rotation.z = (TAU * i) / 12
      box(around, p.rubber, 0.034, 0.012, 0.036, 0, 0.111, -0.527, 0.003)
      box(around, satin, 0.009, 0.003, 0.018, 0, 0.119, -0.527)
    }
    ring(housing, this.core, 0.084, 0.004, 0, 0, -0.357)
    ring(housing, this.core, 0.1, 0.0035, 0, 0, -0.568)
    drum(housing, p.rubber, 0.037, 0.012, 0, 0.15, -0.151)
    drum(housing, satin, 0.031, 0.004, 0, 0.157, -0.151)
    drum(housing, this.core, 0.0225, 0.0048, 0, 0.159, -0.151)
    drum(housing, p.lamp, 0.013, 0.005, 0, 0.161, -0.151)
    const brand = ink(256, 96, (c) => {
      c.fillStyle = '#11161b'
      c.font = '700 58px Barlow, sans-serif'
      c.fillText('YB LABS', 10, 54)
      for (let i = 0; i < 29; i++) c.fillRect(10 + i * 8, 66, 2 + (i % 3), 16)
    })
    const logo = plate(housing, brand, 0.065, 0.025, -0.09, 0.136, -0.119)
    logo.rotation.order = 'ZXY'
    logo.rotation.z = 0.583
    logo.rotation.x = -PI / 2
    for (const side of [-1, 1]) {
      const wing = box(housing, ceramic, 0.042, 0.133, 0.239, 0.095 * side, -0.028, -0.351, 0.021)
      wing.rotation.y = 0.111 * side
      wing.rotation.z = 0.157 * side
      const panel = box(housing, p.white, 0.033, 0.05, 0.127, 0.113 * side, 0.024, -0.365, 0.015)
      panel.rotation.y = 0.15 * side
      for (let i = 0; i < 3; i++) {
        const cut = box(
          housing,
          p.rubber,
          0.005,
          0.004,
          0.037,
          side * (0.124 - i * 0.003),
          0.047,
          -0.353 - i * 0.015,
        )
        cut.rotation.y = 0.49 * side
      }
      drum(housing, graphite, 0.006, 0.01, 0.054 * side, 0.131, -0.225)
    }
    wire(
      housing,
      graphite,
      0.007,
      V(0.068, 0.088, -0.514),
      V(0.09, 0.16, -0.475),
      V(0.115, 0.191, -0.382),
      V(0.114, 0.171, -0.285),
      V(0.092, 0.106, -0.205),
    )
    wire(
      housing,
      satin,
      0.004,
      V(0.071, 0.078, -0.522),
      V(0.078, 0.14, -0.465),
      V(0.103, 0.159, -0.308),
      V(0.084, 0.109, -0.223),
    )
    box(housing, p.black, 0.025, 0.02, 0.035, 0.086, 0.113, -0.209, 0.006)
    batch(housing)

    for (let i = 0; i < 3; i++) {
      const axis = group(this.rig)
      axis.rotation.z = (TAU * i) / 3 + 0.11
      const jaw = group(axis, 0, 0.089, -0.53)
      this.jaws.push(jaw)
      const a = V(0, 0.013, 0),
        b = V(0, 0.086, -0.057),
        d = V(0, 0.068, -0.203),
        end = V(0, 0.027, -0.265)
      link(jaw, graphite, 0.017, a, b, 0.013)
      link(jaw, p.steel, 0.01, b, d, 0.009)
      link(jaw, p.black, 0.013, d, end, 0.003)
      link(jaw, p.white, 0.013, V(0, 0.091, -0.062), V(0, 0.08, -0.182), 0.01)
      link(jaw, graphite, 0.004, V(-0.014, 0.07, -0.062), V(-0.014, 0.061, -0.198))
      link(jaw, satin, 0.005, V(0.014, 0.066, -0.059), V(0.014, 0.051, -0.198))
      for (const j of [a, b, d]) {
        const joint = group(jaw, j.x, j.y, j.z)
        joint.rotation.z = PI / 2
        drum(joint, p.rubber, 0.017, 0.042)
        drum(joint, satin, 0.009, 0.044)
      }
      wire(
        jaw,
        p.black,
        0.004,
        V(0, -0.004, -0.012),
        V(0.01, 0.033, -0.102),
        V(0.013, 0.043, -0.183),
        V(0, 0.057, -0.206),
      )
      box(jaw, p.black, 0.029, 0.032, 0.037, 0, 0.078, -0.071, 0.008)
      box(jaw, this.core, 0.018, 0.018, 0.003, 0, 0.078, -0.052)
      batch(jaw)
    }
    const key = new T.DirectionalLight(0xf0f8ff, 2.15)
    key.position.set(-1.5, 2.5, 1.5)
    const rim = new T.DirectionalLight(0xcbe9ff, 2.85)
    rim.position.set(1.5, 1.7, -2.5)
    const strip = new T.PointLight(0xffffff, 0.55, 1.5)
    strip.position.set(0.08, 0.45, -0.41)
    this.scene.add(new T.HemisphereLight(0xe0eeff, 0x5b6571, 1.15), key, rim, strip)
    this.rig.add(this.light)
    this.light.position.set(0, 0.08, -0.63)
  }

  fire(index: number) {
    this.core.color.setHex(index ? 0xff770f : 0x20afff)
    this.light.color.copy(this.core.color)
    this.kick = 1
  }
  update(aspect: number, dt: number, phase: number, amount: number, held: boolean, time: number) {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
    const scale = Math.min(1, 0.41 + 0.41 * aspect)
    this.sway = T.MathUtils.damp(this.sway, amount, 9, dt)
    this.grab = T.MathUtils.damp(this.grab, Number(held), 10, dt)
    this.kick = Math.max(0, this.kick - dt * 4.1)
    const x = Math.min(0.435, 0.19 * aspect) + 0.006 * Math.sin(phase) * this.sway
    const y =
      -0.298 + 0.048 * (1 - scale) + 0.002 * Math.sin(time * 1.83) + this.sway * 0.006 * Math.cos(phase * 2)
    this.rig.position.set(x, y, -0.348 + 0.05 * this.kick)
    this.rig.scale.setScalar(scale)
    this.rig.rotation.set(
      0.015 + 0.05 * this.kick,
      Math.min(0.156, 0.068 * aspect) - 0.018 * this.sway,
      0.2 + 0.016 * Math.sin(phase) * this.sway,
    )
    this.light.intensity = 0.038 * this.kick + 0.012 * this.grab
    for (const jaw of this.jaws) jaw.rotation.x = 0.17 * this.grab + 0.24 * this.kick
  }
  dispose() {
    release(this.scene)
  }
}

export class Iris {
  private root: T.Group
  private fan: T.Group
  private iris: T.Group
  private wings: T.Group[] = []
  private readonly origin: T.Vector3

  constructor(parent: T.Scene, p: Paints, origin: T.Vector3) {
    this.origin = origin
    this.root = group(parent)
    const bot = group(this.root)
    orb(bot, p.steel, 0.39).scale.set(1.18, 0.89, 0.99)
    for (const side of [-1, 1]) {
      const fin = group(this.root, side * 0.41, 0, 0)
      this.wings.push(fin)
      box(fin, p.rubber, 0.195, 0.62, 0.37, side * 0.055, 0.01, -0.01, 0.092)
      box(fin, p.white, 0.18, 0.68, 0.39, side * 0.132, 0.026, 0.015, 0.082)
      box(fin, p.edge, 0.118, 0.17, 0.025, side * 0.132, 0.078, 0.21, 0.009)
      box(fin, p.blue, 0.062, 0.04, 0.028, side * 0.132, 0.11, 0.212)
      drum(fin, p.black, 0.09, 0.13, side * 0.1, -0.312, 0, 0.105)
      drum(fin, p.blue, 0.071, 0.02, side * 0.1, -0.382, 0)
      link(fin, p.steel, 0.013, V(side * 0.07, 0.29), V(side * 0.18, 0.51), 0.008)
      orb(fin, p.amber, 0.028, side * 0.18, 0.51, 0)
    }
    axle(bot, p.white, 0.397, 0.25, 0, 0, 0.127, 0.375)
    axle(bot, p.rubber, 0.333, 0.21, 0, 0, 0.207)
    ring(bot, p.steel, 0.306, 0.027, 0, 0, 0.309)
    this.fan = group(this.root, 0, 0, 0.315)
    for (let i = 0; i < 12; i++) {
      const tooth = group(this.fan)
      tooth.rotation.z = (i * PI) / 6
      box(tooth, i % 3 === 0 ? p.gray : p.edge, 0.033, 0.077, 0.036, 0, 0.265, 0)
    }
    batch(this.fan)
    this.iris = group(this.root, 0, 0, 0.314)
    axle(this.iris, p.black, 0.221, 0.106)
    ring(this.iris, p.amber, 0.163, 0.018, 0, 0, 0.055)
    orb(this.iris, p.amber, 0.132, 0, 0, 0.066).scale.z = 0.43
    orb(this.iris, p.lamp, 0.077, 0, 0, 0.113).scale.z = 0.38
    billboard(this.iris, haze(0xff892c, 0.6), 0.95, 0, 0, 0.18)
    batch(bot)
  }
  update(t: number, target: T.Vector3, speaking: boolean) {
    this.root.position
      .copy(this.origin)
      .add(V(0.5 * Math.sin(t * 0.46), 0.19 * Math.sin(t * 1.33), 0.31 * Math.cos(t * 0.41)))
    this.root.lookAt(target)
    this.root.rotateZ(0.07 * Math.sin(t * 0.95))
    this.fan.rotation.z = t * 0.48
    this.iris.scale.setScalar(speaking ? 0.88 + 0.12 * Math.sin(t * 18) : 0.91 + 0.04 * Math.sin(t * 3))
    this.wings.forEach((part, i) => {
      part.rotation.z = (i === 0 ? 1 : -1) * (0.18 + 0.12 * Math.sin(t * 2))
    })
  }
}

export class Pilot {
  private root: T.Group
  private modelGroup: T.Group
  private mixer: T.AnimationMixer | null = null
  private actions: Partial<Record<MixamoClipKey, T.AnimationAction>> = {}
  private weights: Record<MixamoClipKey, number> = {
    idle: 1,
    run: 0,
    jump: 0,
    runBack: 0,
    runLeft: 0,
    walkBack: 0,
    walkLeft: 0,
  }
  private bones: Record<string, T.Object3D> = {}
  private gunGroup: T.Group | null = null
  private gunCoreMat: T.MeshBasicMaterial
  private tmpQ1 = new T.Quaternion()
  private tmpQ2 = new T.Quaternion()
  private tmpE = new T.Euler(0, 0, 0, 'YXZ')
  private thirdPerson = false
  private loaded = false
  private wasGrounded = true
  private airTime = 0
  private landDip = 0
  private recoil = 0
  private jumpTriggered = false

  constructor(scene: T.Scene, private p: Paints) {
    this.root = group(scene)
    this.modelGroup = group(this.root)
    // Mixamo FBX characters face +Z; rotate PI so character faces -Z (player forward)
    this.modelGroup.rotation.y = PI
    this.gunCoreMat = solid(0x28aeff)
    this.tryAttachPreloaded()
  }

  private tryAttachPreloaded() {
    if (this.loaded || !preloaded.mixamo) return
    const bundle = preloaded.mixamo
    const model = SkeletonUtils.clone(bundle.character) as T.Group
    model.scale.setScalar(bundle.scale)
    model.position.set(0, bundle.footOffset, 0)

    model.traverse((obj) => {
      if ((obj as T.Mesh).isMesh) {
        const m = obj as T.Mesh
        m.frustumCulled = false
      }
      if (obj.name) {
        this.bones[obj.name] = obj
        this.bones[obj.name.replace(/[:]/g, '')] = obj
      }
    })

    this.modelGroup.add(model)

    this.mixer = new T.AnimationMixer(model)
    for (const [key, clip] of Object.entries(bundle.clips) as [MixamoClipKey, T.AnimationClip][]) {
      const action = this.mixer.clipAction(clip)
      action.enabled = true
      action.setEffectiveTimeScale(1)
      action.setEffectiveWeight(key === 'idle' ? 1 : 0)
      if (key === 'jump') {
        action.setLoop(T.LoopOnce, 1)
        action.clampWhenFinished = true
      }
      action.play()
      this.actions[key] = action
    }

    // Attach detailed 3D Aperture Portal Gun directly to Mixamo RightHand bone
    const rightHand =
      this.bones['mixamorigRightHand'] ||
      Object.entries(this.bones).find(([k]) => /righthand$/i.test(k))?.[1]
    if (rightHand) {
      const mount = new T.Group()
      // Compensate for character's global scale so Portal Gun is authored in clean real-world meters
      const invScale = 1 / Math.max(0.0001, bundle.scale)
      mount.scale.setScalar(invScale)
      mount.position.set(0, 0.06 * invScale, 0.02 * invScale)
      rightHand.add(mount)
      this.buildPortalGun(mount)
    }

    this.loaded = true
    this.applyLayer()
  }

  private buildPortalGun(parent: T.Group) {
    const p = this.p
    const darkCarbon = paint(0x1b2128, 48, 0x45505c)
    const gun = (this.gunGroup = group(parent, 0, 0, 0))
    gun.position.set(0, 0, 0)

    box(gun, darkCarbon, 0.075, 0.11, 0.15, 0, -0.02, -0.04, 0.018)
    axle(gun, p.white, 0.1, 0.36, 0, 0.052, -0.16, 0.085)
    ring(gun, this.gunCoreMat, 0.058, 0.015, 0, 0.15, -0.16).rotation.x = PI / 2
    axle(gun, this.gunCoreMat, 0.052, 0.11, 0, 0.052, -0.35)
    axle(gun, darkCarbon, 0.074, 0.25, 0, 0.052, -0.48, 0.062)
    ring(gun, this.gunCoreMat, 0.074, 0.012, 0, 0.052, -0.58)
    link(gun, darkCarbon, 0.013, V(0.054, 0.12, -0.06), V(0.042, 0.12, -0.35), 0.01)
    link(gun, darkCarbon, 0.013, V(-0.054, 0.12, -0.06), V(-0.042, 0.12, -0.35), 0.01)
    for (let j = 0; j < 3; j++) {
      const prong = group(gun, 0, 0.052, -0.56)
      prong.rotation.z = (j * TAU) / 3 + PI / 6
      link(prong, p.steel, 0.013, V(0, 0.07, 0), V(0, 0.13, -0.11), 0.009)
      link(prong, p.white, 0.011, V(0, 0.13, -0.11), V(0, 0.098, -0.21), 0.007)
    }
  }

  private applyLayer() {
    const layer = this.thirdPerson ? 0 : 1
    this.root.traverse((o) => o.layers.set(layer))
  }

  setThirdPerson(enabled: boolean) {
    this.thirdPerson = enabled
    this.applyLayer()
  }

  triggerFire(colorIndex: number) {
    this.gunCoreMat.color.setHex(colorIndex === 1 ? 0xff9227 : 0x28aeff)
    this.recoil = 1
  }

  update(
    pos: T.Vector3,
    velocity: T.Vector3,
    yaw: number,
    pitch: number,
    _cycle: number,
    _speed: number,
    ground: boolean,
    _time: number,
    dt: number,
    _carrying = false,
  ) {
    if (!this.loaded) this.tryAttachPreloaded()

    if (ground && !this.wasGrounded && this.airTime > 0.14) {
      this.landDip = Math.min(0.14, this.airTime * 0.24)
    }
    if (!ground && !this.jumpTriggered) {
      this.jumpTriggered = true
      this.actions.jump?.reset().play()
    } else if (ground) {
      this.jumpTriggered = false
    }

    this.wasGrounded = ground
    this.airTime = ground ? 0 : this.airTime + dt
    this.landDip = T.MathUtils.damp(this.landDip, 0, 10, dt)
    this.recoil = T.MathUtils.damp(this.recoil, 0, 14, dt)

    this.root.position.set(pos.x, pos.y - 0.9 - this.landDip * 0.35, pos.z)
    this.root.rotation.y = yaw

    if (!this.loaded || !this.mixer) return

    // Compute local movement direction (forward = -Z, backward = +Z, left = -X, right = +X)
    const horizSpeed = Math.hypot(velocity.x, velocity.z)
    const localVel =
      horizSpeed > 0.08
        ? V(velocity.x, 0, velocity.z).applyAxisAngle(UP, -yaw)
        : V(0, 0, 0)
    const fast = horizSpeed > 2.8

    // Choose target animation from all 7 uploaded Mixamo FBX clips
    let target: MixamoClipKey = 'idle'
    if (!ground) {
      target = 'jump'
    } else if (horizSpeed > 0.25) {
      if (localVel.z > 0.45) {
        target = fast ? 'runBack' : 'walkBack'
      } else if (localVel.x < -0.55) {
        target = fast ? 'runLeft' : 'walkLeft'
      } else {
        target = 'run'
      }
    }

    let sum = 0
    for (const k of Object.keys(this.weights) as MixamoClipKey[]) {
      const want = k === target ? 1 : 0
      this.weights[k] = T.MathUtils.damp(this.weights[k], want, k === 'jump' ? 14 : 11, dt)
      sum += this.weights[k]
    }
    const norm = Math.max(0.001, sum)
    for (const k of Object.keys(this.weights) as MixamoClipKey[]) {
      this.actions[k]?.setEffectiveWeight(this.weights[k] / norm)
    }

    this.mixer.update(dt)

    // Subtle upper-body pitch tracking + world-locked Portal Gun aim on Mixamo RightHand
    const aimPitch = T.MathUtils.clamp(pitch, -1.0, 1.0)
    const spine = this.bones['mixamorigSpine2'] || this.bones['mixamorigSpine1']
    if (spine) spine.rotation.x -= aimPitch * 0.28
    const head = this.bones['mixamorigHead']
    if (head) head.rotation.x -= aimPitch * 0.35

    const rightHand =
      this.bones['mixamorigRightHand'] ||
      Object.entries(this.bones).find(([k]) => /righthand$/i.test(k))?.[1]
    if (rightHand && this.gunGroup) {
      this.root.updateMatrixWorld(true)
      rightHand.getWorldQuaternion(this.tmpQ1).invert()
      this.tmpE.set(aimPitch + this.recoil * 0.14, yaw, 0, 'YXZ')
      this.tmpQ2.setFromEuler(this.tmpE)
      this.gunGroup.quaternion.copy(this.tmpQ1).multiply(this.tmpQ2)
      this.gunGroup.position.set(0, 0, this.recoil * 0.05)
    }
  }
}

/**
 * In-world 3D Aperture Reassembly / Reconstruction Chamber surrounding the player on death.
 * Replaces any flat HTML popup with a real 3D holographic reconstruction area around the character.
 */
export class ReconstructionPod {
  private readonly root: T.Group
  private readonly fieldMesh: T.Mesh
  private readonly fieldMat: T.MeshBasicMaterial
  private readonly scanRing1: T.Mesh
  private readonly scanRing2: T.Mesh
  private readonly scanMat: T.MeshBasicMaterial
  private readonly pylons: T.Group
  private readonly particles: T.Group
  private readonly motes: { mesh: T.Mesh; angle: number; height: number; speed: number; radius: number }[] = []
  private readonly light: T.PointLight

  constructor(scene: T.Scene, p: Paints) {
    this.root = group(scene)
    this.root.visible = false

    const cyan = solid(0x5ae4ff)
    const amber = solid(0xff982e)
    const darkMetal = paint(0x1e262e, 45, 0x3b4652)

    // Circular reconstruction floor pad & glowing concentric rings
    drum(this.root, darkMetal, 1.62, 0.05, 0, 0.025, 0, 1.68, 48)
    const outerFloorRing = ring(this.root, cyan, 1.54, 0.028, 0, 0.06, 0)
    outerFloorRing.rotation.x = PI / 2
    const innerFloorRing = ring(this.root, amber, 0.92, 0.02, 0, 0.06, 0)
    innerFloorRing.rotation.x = PI / 2

    // 4 vertical Aperture emitter pylons surrounding the player
    this.pylons = group(this.root)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4
      const px = Math.cos(a) * 1.48
      const pz = Math.sin(a) * 1.48
      const pylon = group(this.pylons, px, 0, pz)
      pylon.rotation.y = -a + PI / 2
      box(pylon, darkMetal, 0.16, 2.35, 0.18, 0, 1.18, 0, 0.02)
      box(pylon, p.white, 0.1, 2.25, 0.05, 0, 1.18, 0.09, 0.01)
      box(pylon, cyan, 0.036, 2.1, 0.03, 0, 1.18, -0.095)
      box(pylon, amber, 0.12, 0.06, 0.12, 0, 2.38, 0)
    }
    const topRing = ring(this.pylons, darkMetal, 1.48, 0.055, 0, 2.34, 0)
    topRing.rotation.x = PI / 2
    const topGlow = ring(this.pylons, cyan, 1.42, 0.02, 0, 2.31, 0)
    topGlow.rotation.x = PI / 2

    // Translucent holographic cylindrical containment field
    this.fieldMat = new T.MeshBasicMaterial({
      color: 0x3ee2ff,
      transparent: true,
      opacity: 0.14,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    })
    this.fieldMesh = mesh(
      this.root,
      new T.CylinderGeometry(1.38, 1.38, 2.28, 36, 1, true),
      this.fieldMat,
      0,
      1.18,
      0,
    )

    // 2 sweeping holographic reconstruction laser rings
    this.scanMat = new T.MeshBasicMaterial({
      color: 0x7ef2ff,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    this.scanRing1 = mesh(this.root, new T.TorusGeometry(1.34, 0.032, 12, 48), this.scanMat, 0, 0.2, 0)
    this.scanRing1.rotation.x = PI / 2
    this.scanRing2 = mesh(this.root, new T.TorusGeometry(1.18, 0.022, 10, 48), amber, 0, 1.8, 0)
    this.scanRing2.rotation.x = PI / 2

    // 28 spiraling reconstruction energy motes
    this.particles = group(this.root)
    const moteGeo = new T.BoxGeometry(0.045, 0.045, 0.045)
    for (let i = 0; i < 28; i++) {
      const m = new T.Mesh(moteGeo, i % 4 === 0 ? amber : cyan)
      this.particles.add(m)
      this.motes.push({
        mesh: m,
        angle: (i / 28) * TAU,
        height: (i % 14) * 0.16,
        speed: 1.8 + (i % 5) * 0.35,
        radius: 0.55 + (i % 7) * 0.12,
      })
    }

    this.light = new T.PointLight(0x5ae4ff, 3.2, 8.5, 1.4)
    this.light.position.set(0, 1.4, 0)
    this.root.add(this.light)
  }

  update(active: boolean, center: T.Vector3, elapsed: number, duration: number) {
    this.root.visible = active
    if (!active) return

    this.root.position.set(center.x, center.y - 0.9, center.z)
    const p = Math.min(1, elapsed / duration)
    // Smooth deploy in first 15%, hold during reconstruction, dissolve in last 20%
    const envelope = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1
    const scaleY = 0.2 + 0.8 * envelope
    this.pylons.scale.set(1, scaleY, 1)
    this.fieldMesh.scale.set(1, scaleY, 1)
    this.fieldMat.opacity = 0.16 * envelope * (0.85 + 0.15 * Math.sin(elapsed * 18))
    this.scanMat.opacity = 0.95 * envelope
    this.light.intensity = 3.6 * envelope

    // Sweep two laser rings up & down across the character's body
    const sweep1 = 0.15 + 1.95 * (0.5 + 0.5 * Math.sin(elapsed * 4.2 - PI / 2))
    const sweep2 = 0.15 + 1.95 * (0.5 + 0.5 * Math.cos(elapsed * 3.4))
    this.scanRing1.position.y = sweep1
    this.scanRing2.position.y = sweep2

    // Spiral reconstruction motes inward & upward around the character
    const pull = 1 - 0.45 * Math.sin(p * PI)
    for (const m of this.motes) {
      const a = m.angle + elapsed * m.speed
      const r = m.radius * pull
      const y = ((m.height + elapsed * 0.9) % 2.15) + 0.1
      m.mesh.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
      m.mesh.rotation.set(elapsed * 3, a, 0)
      m.mesh.scale.setScalar(envelope)
    }
  }
}
