import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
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
import { V } from './layout'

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
  private actions: Record<string, T.AnimationAction> = {}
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
  private idleWeight = 1
  private walkWeight = 0
  private runWeight = 0

  constructor(scene: T.Scene, private p: Paints) {
    this.root = group(scene)
    this.modelGroup = group(this.root)
    // Standard Mixamo rigs face +Z; rotate PI so character faces -Z (player forward)
    this.modelGroup.rotation.y = PI
    this.gunCoreMat = solid(0x28aeff)

    const loader = new GLTFLoader()
    loader.load(
      './models/xbot.glb',
      (gltf) => {
        const model = gltf.scene
        model.traverse((obj) => {
          if ((obj as T.Mesh).isMesh) {
            const m = obj as T.Mesh
            m.frustumCulled = false
            const mat = m.material as T.MeshStandardMaterial | undefined
            if (mat && mat.name) {
              if (mat.name.includes('Joints')) {
                mat.color.setHex(0x1e252c)
                mat.metalness = 0.55
                mat.roughness = 0.42
              } else {
                mat.color.setHex(0xeaf0f4)
                mat.metalness = 0.35
                mat.roughness = 0.28
              }
            }
          }
          if (obj.name) {
            // Three.js GLTFLoader strips colons from Mixamo bone names; index both normalized & raw
            this.bones[obj.name] = obj
            this.bones[obj.name.replace(/[:]/g, '')] = obj
          }
        })

        this.modelGroup.add(model)

        // Setup AnimationMixer with real Mixamo animations (idle, walk, run)
        this.mixer = new T.AnimationMixer(model)
        for (const clip of gltf.animations) {
          const action = this.mixer.clipAction(clip)
          action.enabled = true
          action.setEffectiveTimeScale(1)
          action.setEffectiveWeight(clip.name === 'idle' ? 1 : 0)
          action.play()
          this.actions[clip.name] = action
        }

        // Attach detailed 3D Aperture Portal Gun directly to Mixamo RightHand bone!
        const rightHand = this.bones['mixamorigRightHand']
        if (rightHand) {
          const mount = new T.Group()
          // Mixamo Armature is scaled 0.01 (cm -> m), so scale mount by 100 to author gun in meters
          mount.scale.setScalar(100)
          mount.position.set(0, 6, 2)
          rightHand.add(mount)
          this.buildPortalGun(mount)
        }

        this.loaded = true
        this.applyLayer()
      },
      undefined,
      (err) => {
        console.error('Failed to load Mixamo Xbot.glb:', err)
      },
    )
  }

  private buildPortalGun(parent: T.Group) {
    const p = this.p
    const darkCarbon = paint(0x1b2128, 48, 0x45505c)
    const gun = (this.gunGroup = group(parent, 0, 0, 0))
    gun.position.set(0, 0, 0)

    box(gun, darkCarbon, 0.08, 0.12, 0.16, 0, -0.02, -0.04, 0.018)
    axle(gun, p.white, 0.11, 0.38, 0, 0.055, -0.17, 0.092)
    ring(gun, this.gunCoreMat, 0.062, 0.016, 0, 0.158, -0.17).rotation.x = PI / 2
    axle(gun, this.gunCoreMat, 0.056, 0.12, 0, 0.055, -0.37)
    axle(gun, darkCarbon, 0.08, 0.26, 0, 0.055, -0.5, 0.066)
    ring(gun, this.gunCoreMat, 0.08, 0.013, 0, 0.055, -0.61)
    link(gun, darkCarbon, 0.014, V(0.058, 0.13, -0.06), V(0.046, 0.13, -0.37), 0.011)
    link(gun, darkCarbon, 0.014, V(-0.058, 0.13, -0.06), V(-0.046, 0.13, -0.37), 0.011)
    for (let j = 0; j < 3; j++) {
      const prong = group(gun, 0, 0.055, -0.59)
      prong.rotation.z = (j * TAU) / 3 + PI / 6
      link(prong, p.steel, 0.014, V(0, 0.075, 0), V(0, 0.138, -0.12), 0.01)
      link(prong, p.white, 0.012, V(0, 0.138, -0.12), V(0, 0.105, -0.23), 0.008)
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
    speed: number,
    ground: boolean,
    _time: number,
    dt: number,
    carrying = false,
  ) {
    if (ground && !this.wasGrounded && this.airTime > 0.14) {
      this.landDip = Math.min(0.16, this.airTime * 0.28)
    }
    this.wasGrounded = ground
    this.airTime = ground ? 0 : this.airTime + dt
    this.landDip = T.MathUtils.damp(this.landDip, 0, 10, dt)
    this.recoil = T.MathUtils.damp(this.recoil, 0, 14, dt)

    this.root.position.set(pos.x, pos.y - 0.9 - this.landDip * 0.4, pos.z)
    this.root.rotation.y = yaw

    if (!this.loaded || !this.mixer) return

    // Always keep total animation weight = 1.0 (never blend into bind-pose A-pose!)
    const horizSpeed = Math.hypot(velocity.x, velocity.z)
    const targetRun = ground && horizSpeed > 3.2 ? 1 : !ground ? 1 : 0
    const targetWalk = ground && horizSpeed > 0.25 && horizSpeed <= 3.2 ? 1 : 0
    const targetIdle = ground && horizSpeed <= 0.25 ? 1 : 0

    this.idleWeight = T.MathUtils.damp(this.idleWeight, targetIdle, 10, dt)
    this.walkWeight = T.MathUtils.damp(this.walkWeight, targetWalk, 10, dt)
    this.runWeight = T.MathUtils.damp(this.runWeight, targetRun, 10, dt)

    const sum = Math.max(0.001, this.idleWeight + this.walkWeight + this.runWeight)
    this.actions['idle']?.setEffectiveWeight(this.idleWeight / sum)
    this.actions['walk']?.setEffectiveWeight(this.walkWeight / sum)
    this.actions['run']?.setEffectiveWeight(this.runWeight / sum)

    if (this.actions['walk']) this.actions['walk'].setEffectiveTimeScale(Math.max(0.75, speed * 1.15))
    if (this.actions['run']) this.actions['run'].setEffectiveTimeScale(ground ? Math.max(0.85, speed * 1.05) : 0.2)

    this.mixer.update(dt)

    // Upper-body look & right-arm Portal Gun aiming on top of Mixamo skeleton
    const aimPitch = T.MathUtils.clamp(pitch, -1.0, 1.0)
    const head = this.bones['mixamorigHead']
    if (head) head.rotation.x -= aimPitch * 0.55

    const rightArm = this.bones['mixamorigRightArm']
    const rightForeArm = this.bones['mixamorigRightForeArm']
    const rightHand = this.bones['mixamorigRightHand']
    if (rightArm && rightForeArm) {
      // Natural right-side ready stance (arm forward-right at chest/hip height, never sideways or crossing chest)
      rightArm.rotation.set(0.88 - aimPitch * 0.45, -0.15, -0.45)
      rightForeArm.rotation.set(0.32, 0.28, -0.35)
    }
    if (rightHand && this.gunGroup) {
      // Update skeleton world matrices and lock Portal Gun orientation dead-straight along player (yaw, pitch)!
      this.root.updateMatrixWorld(true)
      rightHand.getWorldQuaternion(this.tmpQ1).invert()
      this.tmpE.set(aimPitch + this.recoil * 0.14, yaw, 0, 'YXZ')
      this.tmpQ2.setFromEuler(this.tmpE)
      this.gunGroup.quaternion.copy(this.tmpQ1).multiply(this.tmpQ2)
      this.gunGroup.position.set(0, 0, this.recoil * 0.05)
    }

    if (carrying) {
      const leftArm = this.bones['mixamorigLeftArm']
      const leftForeArm = this.bones['mixamorigLeftForeArm']
      if (leftArm && leftForeArm) {
        leftArm.rotation.set(1.05 - aimPitch * 0.5, -0.15, 1.2)
        leftForeArm.rotation.set(0.22, 0, 0.25)
      }
    }

    // Dynamic airborne jump / fall Mixamo leg pose (keep natural Mixamo run left arm — never T-pose!)
    if (!ground) {
      const rising = velocity.y > 0.4
      const lUp = this.bones['mixamorigLeftUpLeg']
      const lLeg = this.bones['mixamorigLeftLeg']
      const rUp = this.bones['mixamorigRightUpLeg']
      const rLeg = this.bones['mixamorigRightLeg']
      if (lUp) lUp.rotation.x = rising ? -0.75 : -0.45
      if (lLeg) lLeg.rotation.x = rising ? 1.15 : 0.7
      if (rUp) rUp.rotation.x = rising ? 0.32 : 0.16
      if (rLeg) rLeg.rotation.x = rising ? 0.52 : 0.38
    }
  }
}
