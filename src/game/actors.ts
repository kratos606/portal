import * as T from 'three'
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
  private pelvis: T.Group
  private torso: T.Group
  private head: T.Group
  private ponytail: T.Group
  private leftShoulder!: T.Group
  private rightShoulder!: T.Group
  private leftElbow!: T.Group
  private rightElbow!: T.Group
  private wrist!: T.Group
  private gunGroup!: T.Group
  private gunCoreMat: T.MeshBasicMaterial
  private hips: T.Group[] = []
  private knees: T.Group[] = []
  private ankles: T.Group[] = []
  private wasGrounded = true
  private landDip = 0
  private recoil = 0
  private airTime = 0

  constructor(scene: T.Scene, p: Paints) {
    this.root = group(scene)
    this.pelvis = group(this.root, 0, 0.94, 0)

    const skin = paint(0xdcb49a, 16, 0x3b2a20)
    const hair = paint(0x1f1a18, 22, 0x3a322e)
    const tankWhite = paint(0xf0f4f7, 28, 0x7a858d)
    const suitOrange = paint(0xe86b1a, 24, 0x6b3a16)
    const bootWhite = paint(0xe6ecf0, 62, 0x9aa4ac)
    const darkCarbon = paint(0x1b2128, 48, 0x45505c)
    this.gunCoreMat = solid(0x28aeff)

    // Pelvis & tied orange Aperture jumpsuit waist
    box(this.pelvis, suitOrange, 0.34, 0.16, 0.23, 0, 0, 0, 0.055)
    box(this.pelvis, darkCarbon, 0.36, 0.048, 0.25, 0, 0.055, 0, 0.018)
    // Tied jumpsuit sleeves around hips (classic Portal silhouette)
    box(this.pelvis, suitOrange, 0.38, 0.075, 0.26, 0, 0.02, 0.01, 0.025)

    // Upper Torso (articulated from pelvis)
    const trunk = (this.torso = group(this.pelvis, 0, 0.08, 0))
    // White Aperture athletic tank / vest
    box(trunk, tankWhite, 0.36, 0.44, 0.22, 0, 0.25, 0, 0.07)
    // Chest accent stripe & Aperture back module
    box(trunk, darkCarbon, 0.26, 0.035, 0.23, 0, 0.36, 0, 0.012)
    box(trunk, p.orange, 0.12, 0.025, 0.015, 0.06, 0.39, -0.112)
    // Sleek back harness / posture brace
    box(trunk, bootWhite, 0.22, 0.24, 0.065, 0, 0.28, 0.125, 0.024)
    box(trunk, darkCarbon, 0.14, 0.14, 0.03, 0, 0.28, 0.155, 0.01)
    box(trunk, this.gunCoreMat, 0.04, 0.08, 0.012, 0, 0.28, 0.172)

    // Neck & Head
    drum(trunk, skin, 0.054, 0.11, 0, 0.51, 0, 0.062)
    this.head = group(trunk, 0, 0.63, 0)
    // Sculpted head + hair cap
    orb(this.head, skin, 0.125, 0, 0, -0.01).scale.set(0.92, 1.08, 0.98)
    orb(this.head, hair, 0.132, 0, 0.028, 0.018).scale.set(0.96, 1.02, 1.02)
    // Sleek Aperture visor / eyes facing -Z (forward)
    box(this.head, darkCarbon, 0.19, 0.052, 0.04, 0, 0.012, -0.105, 0.018)
    box(this.head, this.gunCoreMat, 0.14, 0.014, 0.012, 0, 0.012, -0.126)
    // Ponytail (animates with running & jumping!)
    this.ponytail = group(this.head, 0, 0.04, 0.13)
    drum(this.ponytail, p.orange, 0.036, 0.026, 0, 0, 0)
    drum(this.ponytail, hair, 0.042, 0.24, 0, -0.11, 0.04, 0.022).rotation.x = 0.35

    // Articulated Legs with Long-Fall Boots
    for (const side of [-1, 1]) {
      const hip = group(this.pelvis, 0.105 * side, -0.05, 0)
      this.hips.push(hip)
      // Upper thigh (orange jumpsuit)
      drum(hip, suitOrange, 0.088, 0.41, 0, -0.2, 0, 0.072)
      // Knee joint
      const knee = group(hip, 0, -0.41, 0)
      this.knees.push(knee)
      orb(knee, darkCarbon, 0.072)
      // Lower leg + Long-Fall Boot shin guard
      drum(knee, suitOrange, 0.068, 0.22, 0, -0.11, 0, 0.06)
      drum(knee, bootWhite, 0.066, 0.24, 0, -0.28, 0, 0.056)
      box(knee, darkCarbon, 0.07, 0.24, 0.035, 0, -0.26, 0.062, 0.01)
      // Ankle & Long-Fall Boot foot + spring heel
      const ankle = group(knee, 0, -0.41, 0)
      this.ankles.push(ankle)
      box(ankle, bootWhite, 0.105, 0.08, 0.23, 0, -0.035, -0.04, 0.024)
      box(ankle, darkCarbon, 0.11, 0.025, 0.24, 0, -0.075, -0.04, 0.01)
      // Signature Portal heel spring blade
      link(ankle, p.steel, 0.016, V(0, 0.12, 0.072), V(0, -0.068, 0.085), 0.012)
    }

    // Articulated Left & Right Arms
    for (const side of [-1, 1]) {
      const shoulder = group(trunk, 0.225 * side, 0.41, 0)
      if (side === -1) this.leftShoulder = shoulder
      else this.rightShoulder = shoulder
      orb(shoulder, skin, 0.064)
      drum(shoulder, skin, 0.056, 0.27, 0, -0.135, 0, 0.048)

      const elbow = group(shoulder, 0, -0.27, 0)
      if (side === -1) this.leftElbow = elbow
      else this.rightElbow = elbow
      orb(elbow, skin, 0.05)
      drum(elbow, skin, 0.048, 0.25, 0, -0.125, 0, 0.04)
      // Aperture wrist cuff & glove
      drum(elbow, darkCarbon, 0.048, 0.07, 0, -0.22, 0, 0.045)
      orb(elbow, darkCarbon, 0.048, 0, -0.27, 0)

      if (side === 1) {
        // Right wrist + detailed attached 3D Aperture Portal Gun!
        const wrist = (this.wrist = group(elbow, 0, -0.27, -0.02))
        const gun = (this.gunGroup = group(wrist, 0, 0.02, -0.06))
        // Ergonomic white rear shell
        box(gun, darkCarbon, 0.072, 0.11, 0.14, 0, -0.02, -0.04, 0.018)
        axle(gun, p.white, 0.098, 0.34, 0, 0.055, -0.15, 0.084)
        // Glowing Portal Energy Core on top + glass chamber
        ring(gun, this.gunCoreMat, 0.054, 0.014, 0, 0.148, -0.15).rotation.x = PI / 2
        axle(gun, this.gunCoreMat, 0.048, 0.11, 0, 0.055, -0.34)
        // Black barrel & emitter ring
        axle(gun, darkCarbon, 0.072, 0.24, 0, 0.055, -0.45, 0.06)
        ring(gun, this.gunCoreMat, 0.072, 0.011, 0, 0.055, -0.55)
        // Top black hoses
        link(gun, darkCarbon, 0.012, V(0.05, 0.12, -0.06), V(0.04, 0.12, -0.34), 0.01)
        link(gun, darkCarbon, 0.012, V(-0.05, 0.12, -0.06), V(-0.04, 0.12, -0.34), 0.01)
        // 3 articulated Portal Gun emitter prongs
        for (let j = 0; j < 3; j++) {
          const prong = group(gun, 0, 0.055, -0.53)
          prong.rotation.z = (j * TAU) / 3 + PI / 6
          link(prong, p.steel, 0.012, V(0, 0.068, 0), V(0, 0.125, -0.11), 0.009)
          link(prong, p.white, 0.01, V(0, 0.125, -0.11), V(0, 0.095, -0.21), 0.007)
        }
      }
    }

    this.setThirdPerson(false)
  }

  setThirdPerson(enabled: boolean) {
    const layer = enabled ? 0 : 1
    this.root.traverse((o) => o.layers.set(layer))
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
    cycle: number,
    speed: number,
    ground: boolean,
    time: number,
    dt: number,
    carrying = false,
  ) {
    // Landing impact crouch impulse
    if (ground && !this.wasGrounded && this.airTime > 0.14) {
      this.landDip = Math.min(0.16, this.airTime * 0.28)
    }
    this.wasGrounded = ground
    this.airTime = ground ? 0 : this.airTime + dt
    this.landDip = T.MathUtils.damp(this.landDip, 0, 12, dt)
    this.recoil = T.MathUtils.damp(this.recoil, 0, 14, dt)

    this.root.position.set(pos.x, pos.y - 0.9, pos.z)
    this.root.rotation.y = yaw

    const horizSpeed = Math.hypot(velocity.x, velocity.z)
    const motion =
      horizSpeed > 0.08
        ? V(velocity.x, 0, velocity.z).divideScalar(horizSpeed).applyAxisAngle(UP, -yaw)
        : V(0, 0, -1)
    const breath = Math.sin(time * 2.6)
    const runBlend = Math.min(1, speed)

    // Pelvis vertical bounce + landing crouch + airborne tuck
    const walkBob = ground ? Math.abs(Math.sin(cycle)) * 0.045 * runBlend : 0.03
    this.pelvis.position.y = 0.94 + walkBob - this.landDip + 0.006 * breath
    this.pelvis.rotation.y = ground ? Math.sin(cycle) * 0.11 * runBlend : 0
    this.pelvis.rotation.z = ground ? -motion.x * 0.06 * runBlend : 0

    // Torso lean & counter-twist
    this.torso.rotation.x = ground ? -0.06 * runBlend - this.landDip * 0.9 : 0.14
    this.torso.rotation.y = ground ? -Math.sin(cycle) * 0.14 * runBlend : 0
    this.head.rotation.x = T.MathUtils.clamp(pitch * 0.72, -0.75, 0.75) + 0.015 * breath
    this.ponytail.rotation.x = 0.12 + (ground ? 0.28 * runBlend + Math.sin(cycle * 2) * 0.14 * runBlend : 0.52)

    // Legs: smooth walk/run/strafe vs dynamic jump/fall pose
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1
      const phase = cycle + i * PI
      const swing = Math.sin(phase) * runBlend
      const lift = Math.max(0, Math.cos(phase)) * runBlend

      if (ground) {
        const forwardSwing = -swing * motion.z * 0.68
        const sideSwing = swing * motion.x * 0.42
        this.hips[i].rotation.x = forwardSwing + this.landDip * 1.4
        this.hips[i].rotation.z = sideSwing
        this.knees[i].rotation.x = -Math.max(0, -forwardSwing * 0.95 + lift * 0.65) - this.landDip * 2.4
        this.ankles[i].rotation.x = Math.max(-0.35, -this.knees[i].rotation.x * 0.45)
      } else {
        // Dynamic airborne jump / fall pose
        const rising = velocity.y > 0.5
        this.hips[i].rotation.x = i === 0 ? (rising ? 0.68 : 0.42) : rising ? -0.34 : -0.18
        this.hips[i].rotation.z = side * 0.09
        this.knees[i].rotation.x = i === 0 ? -0.95 : -0.58
        this.ankles[i].rotation.x = 0.28
      }
    }

    // Left arm: counter-swing while walking, balance in air, or reach forward when carrying cube
    if (carrying) {
      this.leftShoulder.rotation.x = 0.85 + pitch * 0.45
      this.leftShoulder.rotation.z = -0.18
      this.leftElbow.rotation.x = 0.52
    } else if (ground) {
      const armSwing = Math.sin(cycle) * runBlend
      this.leftShoulder.rotation.x = 0.12 - armSwing * 0.48 * motion.z + 0.02 * breath
      this.leftShoulder.rotation.z = -0.08 - 0.03 * runBlend
      this.leftElbow.rotation.x = 0.28 + Math.max(0, -armSwing) * 0.35
    } else {
      this.leftShoulder.rotation.x = 0.52
      this.leftShoulder.rotation.z = -0.34
      this.leftElbow.rotation.x = 0.45
    }

    // Right arm: steadily aiming the attached Portal Gun dead-level with camera pitch + recoil kickback
    const aimPitch = T.MathUtils.clamp(pitch, -1.05, 1.05)
    const shoulderX = 0.54 + aimPitch * 0.55 + this.recoil * 0.16 + (ground ? Math.sin(cycle) * 0.05 * runBlend : 0.06)
    const elbowX = 0.68 + this.recoil * 0.12
    this.rightShoulder.rotation.x = shoulderX
    this.rightShoulder.rotation.z = carrying ? 0.16 : 0.08
    this.rightElbow.rotation.x = elbowX
    // Cancel parent shoulder+elbow pitch so the Portal Gun barrel aligns straight along aimPitch
    this.wrist.rotation.x = aimPitch - (shoulderX + elbowX) + this.recoil * 0.14
    this.gunGroup.position.z = -0.04 + this.recoil * 0.055
  }
}
