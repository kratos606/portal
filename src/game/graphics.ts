import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V } from './layout'

export type Parent = T.Object3D
export type Mat = T.Material
export const PI = Math.PI,
  TAU = Math.PI * 2
export const solid = (color: number) => new T.MeshBasicMaterial({ color })
export function paint(color: number, gloss = 50, sheen = 0x303030) {
  return new T.MeshPhongMaterial({ color, specular: sheen, shininess: gloss })
}
export function palette() {
  return {
    white: paint(0xe7eaeb, 76, 0x656b70),
    gray: paint(0x878f93),
    steel: paint(0x384046, 62, 0x6e7478),
    edge: paint(0x1c2329, 35),
    black: paint(0x080b10, 64, 0x16191b),
    rubber: paint(0x14191f, 25, 0x111111),
    orange: paint(0xfa7824),
    amber: solid(0xff9828),
    blue: solid(0x47d7ff),
    lamp: solid(0xf4fcff),
    red: paint(0xcd2823, 21),
    shade: solid(0x0a0e12),
  }
}
export type Paints = ReturnType<typeof palette>

export async function loadMaps(renderer: T.WebGLRenderer, lightweight: boolean) {
  const loader = new T.TextureLoader()
  const maxAniso = lightweight ? 1 : Math.min(16, renderer.capabilities.getMaxAnisotropy())
  const load = async (file: string, srgb: boolean) => {
    const tex = await loader.loadAsync(`./images/${file}.webp`)
    tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = maxAniso
    tex.userData.shared = true
    return tex
  }
  const [panel, steel, floor, panelNormal, steelNormal, floorNormal] = await Promise.all([
    load('panel', true),
    load('steel', true),
    load('floor', true),
    load('panel_normal', false),
    load('steel_normal', false),
    load('floor_normal', false),
  ])
  return { panel, steel, floor, panelNormal, steelNormal, floorNormal }
}
export type Maps = Awaited<ReturnType<typeof loadMaps>>

export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function mesh<M extends Mat>(parent: Parent, geometry: T.BufferGeometry, material: M, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material)
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function box(parent: Parent, mat: Mat, w: number, h: number, d: number, x = 0, y = 0, z = 0, radius = 0) {
  return mesh(
    parent,
    radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new T.BoxGeometry(w, h, d),
    mat,
    x,
    y,
    z,
  )
}
export function plate(parent: Parent, mat: Mat, w: number, h: number, x = 0, y = 0, z = 0) {
  return mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z)
}
export function orb(parent: Parent, mat: Mat, r: number, x = 0, y = 0, z = 0) {
  const count = r > 0.15 ? 20 : 12
  return mesh(parent, new T.SphereGeometry(r, count, count * 0.75), mat, x, y, z)
}
export function drum(
  parent: Parent,
  mat: Mat,
  r: number,
  length: number,
  x = 0,
  y = 0,
  z = 0,
  top = r,
  segments = r > 1 ? 56 : r < 0.04 ? 10 : 24,
) {
  return mesh(parent, new T.CylinderGeometry(top, r, length, segments), mat, x, y, z)
}
export function axle(parent: Parent, mat: Mat, r: number, length: number, x = 0, y = 0, z = 0, top = r) {
  const obj = drum(parent, mat, r, length, x, y, z, top)
  obj.rotation.x = PI / 2
  return obj
}
export function ring(parent: Parent, mat: Mat, r: number, thickness: number, x = 0, y = 0, z = 0, radians = TAU) {
  const count = r > 1 ? 72 : r > 0.18 ? 36 : 28
  return mesh(
    parent,
    new T.TorusGeometry(r, thickness, 5, Math.max(4, Math.ceil((count * radians) / TAU)), radians),
    mat,
    x,
    y,
    z,
  )
}
export function link(
  parent: Parent,
  mat: Mat,
  r: number,
  start: T.Vector3,
  end: T.Vector3,
  top = r,
  segments = 12,
) {
  const direction = end.clone().sub(start)
  const obj = drum(parent, mat, r, direction.length(), 0, 0, 0, top, segments)
  obj.position.lerpVectors(start, end, 0.5)
  obj.quaternion.setFromUnitVectors(V(0, 1), direction.normalize())
  return obj
}
export function wire(parent: Parent, mat: Mat, r: number, ...points: T.Vector3[]) {
  return mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points), 22, r, 7, false), mat)
}
export function draw(w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  fn(ctx)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
export function ink(w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) {
  return new T.MeshBasicMaterial({ map: draw(w, h, fn), transparent: true, depthWrite: false })
}
export function haze(color = 0x99dfff, opacity = 0.28, additive = true) {
  const obj = ink(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    glow.addColorStop(0, 'white')
    glow.addColorStop(0.38, '#ffffff8c')
    glow.addColorStop(1, '#ffffff00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 128, 128)
  })
  obj.color.setHex(color)
  obj.opacity = opacity
  if (additive) obj.blending = T.AdditiveBlending
  return obj
}
export function billboard(
  parent: Parent,
  glow: T.MeshBasicMaterial,
  size: number,
  x: number,
  y: number,
  z: number,
) {
  const obj = new T.Sprite(
    new T.SpriteMaterial({
      map: glow.map,
      color: glow.color,
      opacity: glow.opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  obj.scale.set(size, size, 1)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

// Collapse static assemblies into one draw per material, leaving articulated
// parts in separate parent groups. No per-frame merging or geometry allocation.
export function batch(root: T.Group) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const matrix = new T.Matrix4()
  const batches = new Map<Mat, T.BufferGeometry[]>()
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const source = obj.geometry as T.BufferGeometry
    const g = source.index ? source.toNonIndexed() : source.clone()
    g.applyMatrix4(matrix.multiplyMatrices(inv, obj.matrixWorld))
    if (!batches.has(obj.material)) batches.set(obj.material, [])
    batches.get(obj.material)!.push(g)
    source.dispose()
  })
  root.clear()
  for (const [mat, parts] of batches) {
    const geo = parts.length === 1 ? parts[0] : mergeGeometries(parts)!
    mesh(root, geo, mat)
    if (parts.length > 1) parts.forEach((p) => p.dispose())
  }
}

export function release(root: T.Object3D) {
  const used = new Set<Mat>()
  root.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite) {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (!(obj instanceof T.Sprite)) obj.geometry.dispose()
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of materials) used.add(m)
    }
  })
  for (const mat of used) {
    const tex = (mat as T.MeshBasicMaterial).map
    if (tex && !tex.userData.shared) tex.dispose()
    mat.dispose()
  }
  root.clear()
}
