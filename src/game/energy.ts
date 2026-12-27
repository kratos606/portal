import * as T from 'three'
import { BRIDGE_Z, GATE_H, H, LASER_H, LASER_X, V, X, Z, type Layout } from './layout'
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
  link,
  mesh,
  paint,
  plate,
  ring,
  solid,
  type Paints,
} from './graphics'
import type { Portals } from './portals'

export class Discharge {
  private group: T.Group
  private streak: T.Mesh
  private trail = solid(0xffffff)
  private bloom: T.Sprite
  private particles: T.Points<T.BufferGeometry, T.PointsMaterial>
  private directions: T.Vector3[] = []
  private born = -1

  constructor(scene: T.Scene) {
    this.group = group(scene)
    this.group.visible = false
    this.trail.transparent = true
    this.trail.depthWrite = false
    this.streak = link(this.group, this.trail, 0.012, V(), V(0, 1), 0.025)
    this.bloom = billboard(this.group, haze(), 1.8, 0, 0, 0)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(90), 3))
    this.particles = new T.Points(geo, new T.PointsMaterial({ size: 0.035, transparent: true, depthWrite: false }))
    this.particles.frustumCulled = false
    this.group.add(this.particles)
    for (let i = 0; i < 30; i++)
      this.directions.push(V(Math.random() - 0.5, Math.random() - 0.45, Math.random() - 0.5).multiplyScalar(5))
  }

  clear() {
    this.group.visible = false
  }

  fire(camera: T.PerspectiveCamera, point: T.Vector3, index: number, t: number) {
    this.group.visible = true
    this.born = t
    const muzzle = V(Math.min(0.42, camera.aspect * 0.165) - 0.06, -0.26, -0.92)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    const direction = point.clone().sub(muzzle)
    this.streak.scale.y = direction.length()
    this.streak.quaternion.setFromUnitVectors(V(0, 1), direction.normalize())
    this.streak.position.lerpVectors(muzzle, point, 0.5)
    this.particles.position.copy(point).addScaledVector(direction, -0.09)
    this.bloom.position.copy(this.particles.position)
    this.trail.color.setHex(index ? 0xff963a : 0x2bcaff)
    this.particles.material.color.copy(this.trail.color)
    this.bloom.material.color.copy(this.trail.color)
  }
  update(t: number) {
    if (!this.group.visible) return
    const age = t - this.born
    if (age > 0.43) {
      this.clear()
      return
    }
    this.trail.opacity = Math.max(0, 1 - age * 8)
    this.bloom.material.opacity = Math.max(0, 1 - age * 4)
    this.particles.material.opacity = 1 - age / 0.43
    const positions = this.particles.geometry.attributes.position as T.BufferAttribute
    this.directions.forEach((v, i) => positions.setXYZ(i, v.x * age, v.y * age - age * age * 2.5, v.z * age))
    positions.needsUpdate = true
  }
}

function laserHead(scene: T.Scene, p: Paints, x: number, h: number, z: number, light: T.MeshBasicMaterial) {
  const post = group(scene, x, h, z)
  box(post, p.edge, 1.17, 1.49, 0.91, 0, -0.64, 0, 0.12)
  box(post, p.gray, 1.39, 0.23, 1.32, 0, -1.3, 0, 0.061)
  for (const dir of [-1, 1]) box(post, p.white, 0.21, 1.32, 1.06, dir * 0.505, -0.619, 0, 0.059)
  box(post, light, 0.45, 0.047, 0.069, 0, -0.877, 0.45)
  axle(post, p.white, 0.71, 0.89)
  axle(post, p.edge, 0.61, 1.052)
  axle(post, p.black, 0.488, 1.163)
  for (const dir of [-1, 1]) {
    ring(post, p.steel, 0.52, 0.066, 0, 0, 0.543 * dir)
    ring(post, light, 0.357, 0.03, 0, 0, 0.593 * dir)
    ring(post, p.gray, 0.26, 0.014, 0, 0, 0.59 * dir)
    for (let j = 0; j < 4; j++) {
      ring(post, light, 0.593, 0.025, 0, 0, 0.556 * dir, 0.58).rotation.z = (j * PI) / 2 - 0.3
    }
  }
  axle(post, light, 0.126, 1.22)
  batch(post)
  plate(scene, haze(0x000000, 0.72, false), 3.12, 2.95, x, h - 1.396, z).rotation.x = -PI / 2
  const spill = haze(0xff3517, 0.34)
  if (x < 0) plate(scene, spill, 2.63, 9, x, h - 1.393, z - 3.94).rotation.x = -PI / 2
}

function lightRay(scene: T.Scene, lamp: T.MeshBasicMaterial) {
  const line = group(scene)
  const fog = haze(0xff2a07, 0.8)
  const hit = billboard(line, fog, 1, 0, 0, 0)
  const core = link(line, lamp, 0.023, V(), V(0, 0, 1))
  const coronas = [0.058, 0.126, 0.22].map((r, i) => {
    const col = new T.MeshBasicMaterial({
      color: 0xff1803,
      transparent: true,
      opacity: [0.56, 0.165, 0.066][i],
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    return link(line, col, r, V(), V(0, 0, 1))
  })
  const path = new T.Line3()
  function set(a?: T.Vector3, b?: T.Vector3) {
    line.visible = Boolean(a && b)
    if (!a || !b) return
    path.set(a, b)
    line.position.copy(a)
    line.lookAt(b)
    const len = a.distanceTo(b)
    for (const part of [core, ...coronas]) {
      part.scale.y = len
      part.position.z = len * 0.5
    }
    hit.position.z = len - 0.103
  }
  return { set, path, line }
}

const fieldVertex = `varying vec2 fieldUv;
void main() {
  fieldUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`
const spanFragment = `varying vec2 fieldUv;
uniform float time;
void main(){
  float x = fieldUv.x;
  float z = fieldUv.y - time * .21;
  float width = abs(x-.5) * 2.;
  float edge = smoothstep(.92,.997,width);
  float lines = pow(abs(sin(x * 57.)),28.);
  float wave = smoothstep(.81,.999,cos(z*18.+sin(x*10.)));
  vec3 color = mix(vec3(.016,.37,.69),vec3(.45,.91,1.),edge) + vec3(.08,.24,.27)*(lines+wave);
  gl_FragColor = vec4(color,.52 + edge*.4 + lines*.06 + wave*.04);
  #include <colorspace_fragment>
}`
const liftFragment = `varying vec2 fieldUv;
uniform float time;
void main(){
  float u = fieldUv.x*6.28319;
  float v = fieldUv.y - time * .16;
  float strand = pow(abs(cos(u * 2. + v * 15.)),48.);
  float fine = pow(abs(cos(6.*u + v * 19.)),83.);
  float pulse = pow(abs(sin(v*12.)),23.);
  gl_FragColor = vec4(.19+.44*strand,.63,.99,.08 + .28*strand+.17*fine+.10*pulse);
  #include <colorspace_fragment>
}`

export class Energy {
  private clock = { value: 0 }
  private bridge?: T.Mesh
  private rayA?: ReturnType<typeof lightRay>
  private rayB?: ReturnType<typeof lightRay>
  private spiral?: T.Mesh
  private liftLights = solid(0x3f5468)
  private receiver = solid(0xff8a28)
  private emitter = solid(0xff260b)

  constructor(
    private scene: T.Scene,
    private p: Paints,
    private level: Layout,
  ) {
    const { beam, lift, index } = level
    if (beam) {
      laserHead(scene, p, -LASER_X, beam.y, beam.z, this.emitter)
      laserHead(scene, p, LASER_X, beam.y, beam.z, this.receiver)
      const filament = solid(0xff5841)
      this.rayA = lightRay(scene, filament)
      this.rayB = lightRay(scene, filament)
    }
    if (index === 2) this.makeBridge()
    if (lift) this.makeLift(lift)
  }

  private makeBridge() {
    const base = group(this.scene, -X, 0, BRIDGE_Z)
    box(base, this.p.black, 0.54, 0.61, 3.07, 0, 0.21)
    box(base, this.p.gray, 0.63, 0.124, 3.21, 0, 0.52)
    box(base, this.p.blue, 0.6, 0.098, 2.6, 0, 0.129)
    const field = new T.ShaderMaterial({
      uniforms: { time: this.clock },
      vertexShader: fieldVertex,
      fragmentShader: spanFragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const start = plate(this.scene, field, 2.6, X * 2, 0, 0.099, BRIDGE_Z)
    start.rotation.set(-PI / 2, 0, -PI / 2)
    this.bridge = plate(this.scene, field, 2.6, 2 * Z, 0, 0.051, 0)
    this.bridge.rotation.x = -PI / 2
  }

  private makeLift(location: T.Vector3) {
    const emitter = group(this.scene)
    emitter.position.copy(location)
    drum(emitter, this.p.edge, 1.66, 0.112, 0, 0.018, 0, 1.57, 52)
    drum(emitter, this.p.gray, 1.25, 0.133, 0, 0.023)
    const mat = paint(0x212b32)
    drum(emitter, mat, 1.123, 0.128, 0, 0.042)
    for (let i = 0; i < 12; i++) {
      const pin = group(emitter)
      pin.rotation.y = (i * PI) / 6
      box(pin, this.p.white, 0.48, 0.043, 0.25, 0, 0.078, 1.391)
      box(pin, this.liftLights, 0.065, 0.018, 0.83, 0, 0.112, 0.598)
    }
    for (let j = 0; j < 3; j++)
      ring(emitter, this.liftLights, 0.56 + j * 0.36, 0.032, 0, 0.131, 0).rotation.x = PI / 2
    batch(emitter)
    const field = new T.ShaderMaterial({
      uniforms: { time: this.clock },
      vertexShader: fieldVertex,
      fragmentShader: liftFragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    })
    this.spiral = mesh(
      this.scene,
      new T.CylinderGeometry(1.27, 1.27, H, 48, 1, true, 0, TAU),
      field,
      location.x,
      H / 2,
      location.z,
    )
  }

  update(t: number, portals: Portals, pressed: boolean) {
    this.clock.value = t
    if (this.bridge) {
      const gate = portals.output('bridge')
      this.bridge.visible = gate?.face.id === 'projector'
      if (gate) this.bridge.position.x = gate.center.x
    }
    if (this.spiral) {
      this.spiral.visible = pressed
      this.liftLights.color.setHex(pressed ? 0x54d9ff : 0x305069)
    }
    if (this.rayA && this.rayB && this.level.beam) {
      const { y, z } = this.level.beam
      const on = this.level.index === 1 || pressed
      const gate = portals.output('laser')
      this.emitter.color.setHex(on ? 0xff350a : 0x743d36)
      if (on) this.rayA.set(V(-LASER_X, y, z - 0.622), V(-LASER_X, y, -Z + 0.065))
      else this.rayA.set()
      this.receiver.color.setHex(on && gate?.face.id === 'target' ? 0x48daff : 0xff8a28)
      if (on && gate) {
        const start = V(0, LASER_H - GATE_H - 0.015, 0)
          .applyQuaternion(gate.face.rotation)
          .add(gate.center)
        const end =
          gate.face.id === 'target' ? V(LASER_X, y, z - 0.622) : portals.aim(start, gate.face.normal).point
        this.rayB.set(start, end)
      } else this.rayB.set()
    }
  }

  touchesBeam(pos: T.Vector3) {
    if (!this.rayA || !this.rayB) return false
    for (const ray of [this.rayA, this.rayB]) {
      if (!ray.line.visible) continue
      const d = ray.path.closestPointToPoint(pos, true, V()).sub(pos)
      if (Math.abs(d.y) < 0.88 && Math.hypot(d.x, d.z) < 0.32) return true
    }
    return false
  }
}
