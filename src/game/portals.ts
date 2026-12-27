import * as T from 'three'
import { frameCorners } from 'three/examples/jsm/utils/CameraUtils.js'
import { GATE_H, GATE_W, UP, V, global, local, type Layout, type Surface } from './layout'
import type { Body } from './physics'

const halfTurn = new T.Quaternion().setFromAxisAngle(UP, Math.PI)
const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = (uv - 0.5) * 1.54 + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`
const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D viewTex;
  uniform float clockTime;
  uniform vec3 tint;
  uniform bool linked;
  float hash(vec2 pt) { return fract(sin(dot(pt, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 pt) {
    vec2 i = floor(pt), f = fract(pt);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+1.), f.x), f.y);
  }
  void main() {
    vec2 p = vUv * 2. - 1.;
    float r = length(p);
    if (r > 1.48) discard;
    float a = atan(p.y, p.x), t = clockTime * 1.78;
    float wave = noise(vec2(a * 14. - t * 3., r * 35. - t)) * .75 + .25;
    float twirl = noise(vec2(a * 4. + t, r * 12. - t * 2.));
    float edge = abs(r - 1.0 + .015 * (wave - .5) + .006 * sin(21. * a + t * 5.));
    float core = 1.0 - smoothstep(.002, .028, edge);
    float field = exp(-edge * 12.) * (1.05 + wave + twirl * .55);
    float sparks = step(.988, hash(vec2(floor(a * 120.), floor(r*70.-t * 6.))))
      * smoothstep(1.02, 1.08, r) * exp(-edge * 10.) * 5.;
    vec3 inside = linked ? texture2D(viewTex, clamp(vUv,0.,1.)).rgb : tint * (.06 + .32 * twirl + .2 * wave + .1 * sin(r * 19. - t));
    vec3 aura = tint * (field + sparks) + vec3(core * .84);
    float alpha = r < 1. ? 1. : min(1.,field + sparks);
    vec3 col = r < 1. ? inside * (1. - core) + aura : aura / max(.05, alpha);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }`

export type Gate = { face: Surface; center: T.Vector3 }
type Shot = { point: T.Vector3; gate: Gate | null }

function display(scene: T.Scene, color: number) {
  const view = new T.WebGLRenderTarget(288, 416)
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      tint: { value: new T.Color(color) },
      viewTex: { value: view.texture },
      clockTime: { value: 0 },
      linked: { value: false },
    },
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(GATE_W * 3.08, GATE_H * 3.08), material)
  mesh.renderOrder = 3
  mesh.visible = false
  scene.add(mesh)
  return { view, mesh, uniforms: material.uniforms, opened: -1, refreshed: -1, eye: V() }
}

export class Portals {
  readonly gates: (Gate | null)[] = [null, null]
  private readonly displays: ReturnType<typeof display>[]
  private readonly lens = new T.PerspectiveCamera(70, 1, 0.1, 90)
  private readonly innerLens = new T.PerspectiveCamera(70, 1, 0.1, 135)
  private readonly innerView = new T.WebGLRenderTarget(176, 264)
  private readonly innerFrustum = new T.Frustum()
  private readonly frustum = new T.Frustum()
  private readonly matrix = new T.Matrix4()
  private readonly ball = new T.Sphere(V(), 2)
  private readonly ray = new T.Ray()
  private time = 0

  constructor(
    private layout: Layout,
    private scene: T.Scene,
  ) {
    this.displays = [display(scene, 0x058dff), display(scene, 0xff7705)]
    this.lens.layers.enable(1)
    this.innerLens.layers.enable(1)
  }

  get bits() {
    return Number(!!this.gates[0]) + 2 * Number(!!this.gates[1])
  }
  get linked() {
    return this.bits === 3
  }

  reset() {
    this.gates.fill(null)
    this.displays.forEach((d) => (d.mesh.visible = false))
    if (this.layout.index === 0 || this.layout.cake) {
      const initial = this.layout.cake ? ['side', 'side-b'] : ['pier', 'far']
      for (const [i, id] of initial.entries()) {
        const surface = this.layout.panels.find((s) => s.id === id)!
        this.set(i, this.place(surface, this.layout.cake ? surface.pos.clone().add(V(0, 0, -1.6)) : surface.pos))
      }
    }
  }

  place(face: Surface, point: T.Vector3): Gate {
    const p = local(face, point)
    const limit = face.width / 2 - GATE_W - 0.06
    p.x = T.MathUtils.clamp(p.x, -limit, limit)
    const floor = -face.height / 2 + GATE_H + 0.015
    if (face.target || Math.abs(p.x) < 0.33) p.x = 0
    if (face.normal.y === 0) {
      p.y = p.y < 0.62 || face.target || face.id === 'projector' ? floor : Math.min(p.y, -floor)
    } else p.y = face.target ? 0 : T.MathUtils.clamp(p.y, floor, -floor)
    p.z = 0.022
    return { face, center: global(face, p) }
  }

  aim(from: T.Vector3, direction: T.Vector3): Shot {
    const ray = this.ray.set(from, direction)
    const tmp = V(),
      point = ray.at(60, V())
    let max = 60
    for (const block of this.layout.solids) {
      if (!ray.intersectBox(block.bounds, tmp)) continue
      const distance = tmp.distanceTo(from)
      if (distance < max) {
        max = distance
        point.copy(tmp)
      }
    }
    for (const face of this.layout.panels) {
      const dot = direction.dot(face.normal)
      if (dot >= -0.001) continue
      const d = tmp.subVectors(face.pos, from).dot(face.normal) / dot
      if (d < 0 || d > max + 0.002) continue
      ray.at(d, tmp)
      const p = local(face, tmp)
      if (Math.abs(p.x) > face.width * 0.5 || Math.abs(p.y) > face.height * 0.5) continue
      return { point: tmp, gate: this.place(face, tmp) }
    }
    return { point, gate: null }
  }

  set(i: number, gate: Gate) {
    const other = this.gates[1 - i]
    if (other?.face === gate.face && other.center.distanceTo(gate.center) < GATE_W * 2.1) return false
    this.gates[i] = gate
    const d = this.displays[i]
    d.mesh.quaternion.copy(gate.face.rotation)
    d.mesh.position.copy(gate.center)
    d.mesh.scale.setScalar(0.12)
    d.mesh.visible = true
    d.opened = this.time
    for (const display of this.displays) display.refreshed = -1
    return true
  }

  output(id: string) {
    const source = this.gates.findIndex((g) => g?.face.id === id)
    return source === -1 ? null : this.gates[1 - source]
  }

  // Project a held object's grip point through the opening before the player
  // arrives. Releasing it here drops the physical cube on the other side.
  projectGrip(origin: T.Vector3, grip: T.Vector3) {
    if (!this.linked) return null
    for (let i = 0; i < 2; i++) {
      const src = this.gates[i]!,
        dst = this.gates[1 - i]!
      const a = origin.clone().sub(src.center).applyQuaternion(src.face.inverse)
      const b = grip.clone().sub(src.center).applyQuaternion(src.face.inverse)
      if (a.z < 0 || b.z > 0.08) continue
      const hit = a.lerp(b, Math.min(1, a.z / Math.max(0.01, a.z - b.z)))
      if ((hit.x / 0.96) ** 2 + (hit.y / 1.51) ** 2 > 1) continue
      b.x = -b.x
      b.z = Math.max(0.55, -b.z)
      b.applyQuaternion(dst.face.rotation).add(dst.center)
      if (!dst.face.normal.y) b.y = Math.max(b.y, dst.face.pos.y - dst.face.height / 2 + 0.53)
      return b
    }
    return null
  }

  // Transfer on contact with the leading edge of the capsule/box. Keeping the
  // solid intact prevents leaking through a different part of the same wall.
  cross(body: Body) {
    if (!this.linked || body.cooldown > 0) return null
    for (let i = 0; i < 2; i++) {
      const src = this.gates[i]!,
        dst = this.gates[1 - i]!
      const n = src.face.normal
      const delta = body.pos.clone().sub(src.center).applyQuaternion(src.face.inverse)
      if (delta.z > (n.y ? body.half : body.radius) + 0.065 || delta.z < -0.04) continue
      const speed = -body.incoming.dot(n)
      if (speed < 0.04 && !(n.y > 0 && body.vel.y <= 0)) continue
      const y = Math.abs(delta.y)
      if (y > 1.44 || (delta.x / 0.95) ** 2 + (Math.max(0, y - 0.68) / 1.2) ** 2 > 1) continue
      const out = dst.face.normal
      const rotation = dst.face.rotation.clone().multiply(halfTurn).multiply(src.face.inverse)
      const velocity = body.incoming.clone().applyQuaternion(rotation)
      velocity.addScaledVector(out, Math.max(0, (out.y > 0 ? 7 : 2.5) - velocity.dot(out)))
      const p = V(-delta.x, n.y ? 0 : delta.y, (out.y ? body.half : body.radius) + 0.105)
      p.applyQuaternion(dst.face.rotation).add(dst.center)
      if (out.y === 0) p.y = Math.max(p.y, dst.face.pos.y - dst.face.height / 2 + body.half + 0.012)
      body.warp(p, velocity)
      body.cooldown = 0.32
      return { rotation, out, vertical: Boolean(out.y || n.y), color: 1 - i }
    }
    return null
  }

  private frame(lens: T.PerspectiveCamera, eye: T.Vector3, dst: Gate) {
    lens.near = eye.z + 0.025
    lens.position.copy(eye).applyQuaternion(halfTurn).applyQuaternion(dst.face.rotation).add(dst.center)
    const corner = (x: number, y: number) => V(x, y).applyQuaternion(dst.face.rotation).add(dst.center)
    frameCorners(lens, corner(GATE_W, -GATE_H), corner(-GATE_W, -GATE_H), corner(GATE_W, GATE_H))
    lens.updateMatrixWorld()
  }

  render(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, time: number, low: boolean) {
    this.time = time
    if (!this.bits) return
    for (const d of this.displays) {
      d.uniforms.clockTime.value = time
      d.uniforms.linked.value = this.linked
      const expansion = Math.min(1, Math.max(0, time - d.opened) * 6.5)
      d.mesh.scale.setScalar(1 - 0.94 * (1 - expansion) ** 3)
    }
    if (!this.linked) return
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const d of this.displays) d.mesh.visible = false
    // A cropped off-axis frustum uses the exit plane itself as the near clip.
    // Never borrow the main camera's matrices or render into the active texture.
    for (let i = 0; i < 2; i++) {
      const src = this.gates[i]!,
        dst = this.gates[1 - i]!
      this.ball.center.copy(src.center)
      if (!this.frustum.intersectsSphere(this.ball)) continue
      const eye = camera.position.clone().sub(src.center).applyQuaternion(src.face.inverse)
      if (eye.z < 0.01) continue
      const d = this.displays[i]
      const wait = low ? 0.36 : 0.045
      if (time - d.refreshed < wait && eye.distanceToSquared(d.eye) < (low ? 0.012 : 0.00001)) continue
      d.refreshed = time
      d.eye.copy(eye)
      const lens = this.lens
      this.frame(lens, eye, dst)
      // If the opening can see itself, draw the deeper view first. The scratch
      // texture is never bound while being written, even with opposing gates.
      if (!low && src.face.normal.dot(dst.face.normal) < 0.99) {
        this.innerFrustum.setFromProjectionMatrix(
          this.matrix.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse),
        )
        const inner = lens.position.clone().sub(src.center).applyQuaternion(src.face.inverse)
        if (inner.z > 0.01 && this.innerFrustum.intersectsSphere(this.ball)) {
          this.frame(this.innerLens, inner, dst)
          renderer.setRenderTarget(this.innerView)
          renderer.clear()
          renderer.render(this.scene, this.innerLens)
          d.uniforms.viewTex.value = this.innerView.texture
          d.mesh.visible = true
        }
      }
      const view = this.displays[i].view
      const w = low ? (eye.z < 4 ? 224 : 128) : eye.z < 4 ? 512 : 320
      view.setSize(w, w * 1.5)
      renderer.setRenderTarget(view)
      renderer.clear()
      renderer.render(this.scene, lens)
      d.mesh.visible = false
      d.uniforms.viewTex.value = view.texture
    }
    renderer.setRenderTarget(null)
    for (const d of this.displays) d.mesh.visible = true
  }

  dispose() {
    this.innerView.dispose()
    this.displays.forEach((d) => d.view.dispose())
  }
}
