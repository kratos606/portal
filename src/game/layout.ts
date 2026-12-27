import { Box3, Quaternion, Vector3 } from 'three'

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const FRONT = V(0, 0, 1),
  BACK = V(0, 0, -1),
  LEFT = V(-1),
  RIGHT = V(1),
  UP = V(0, 1),
  DOWN = V(0, -1)
export const X = 10,
  Z = 11,
  H = 10
export const GATE_W = 1.09,
  GATE_H = 1.59
export const LASER_X = 5.3,
  LASER_H = 1.41,
  BRIDGE_Z = 4.1

export type Solid = { center: Vector3; size: Vector3; bounds: Box3; kind: 'slab' | 'wall' | 'pier' | 'post' }
export type Surface = {
  id: string
  pos: Vector3
  normal: Vector3
  rotation: Quaternion
  inverse: Quaternion
  width: number
  height: number
  target: boolean
}

export function local(surface: Surface, point: Vector3) {
  return point.clone().sub(surface.pos).applyQuaternion(surface.inverse)
}
export function global(surface: Surface, point: Vector3) {
  return point.clone().applyQuaternion(surface.rotation).add(surface.pos)
}

export function makeLayout(index: number) {
  const solids: Solid[] = [],
    panels: Surface[] = []
  function block(kind: Solid['kind'], center: Vector3, size: Vector3) {
    const bounds = new Box3().setFromCenterAndSize(center, size)
    solids.push({ kind, center, size, bounds })
  }
  function panel(id: string, center: Vector3, normal: Vector3, width: number, height = 4.4, target = false) {
    const rotation = new Quaternion().setFromUnitVectors(FRONT, normal)
    if (normal === BACK) rotation.setFromAxisAngle(UP, Math.PI)
    const pos = center.clone().addScaledVector(normal, 0.018)
    const face = { id, pos, normal, rotation, inverse: rotation.clone().invert(), width, height, target }
    panels.push(face)
    return face
  }

  const gallery = [0, 0, 0, 3.8, 2.6, 0][index]
  const gap = [[-3.65, 1], null, [-4.5, 1.2], [-3.65, 0.5], [-2.5, 3], null][index]
  const entry = V([6.0, 6.5, 7.0, 0, 0, 0][index], 0, Z)
  const spawn = V(entry.x, 0.92, Z + 4.9)
  const exit = V([0, 0, -3, -2.5, 0, 0][index], gallery, -Z)
  const cube = [V(-0.85, 0.52, 4.8), null, V(-1.7, 0.52, 5.35), V(0.57, 0.52, 5.05), V(-1.4, 0.52, 5.9), null][
    index
  ]
  const pad = [V(7.55, 0, -8.08), null, V(1.6, 0, -7.35), V(4, 0, 3.35), V(0, gallery, -5.55), null][index]
  const lift = index === 3 ? V(-3.4, 0, 4.45) : null
  const beam = index === 1 || index === 4 ? { z: index === 1 ? 0.8 : -3.8, y: gallery + LASER_H } : null
  const cake = index === 5 ? V(0, 0, 0) : null
  const terminal = [
    V(5.56, 0, 1.97),
    V(8.3, 0, 3.2),
    V(-5.66, 0, 2.1),
    V(6.08, 0, 1.57),
    V(7.13, 0, 4),
    V(-5, 0, -1),
  ][index]
  block('post', terminal.clone().add(V(0, 1.18)), V(1.17, 2.36, 1.12))
  const field = (from: number, to: number, height: number) => {
    const bottom = gap ? -7 : -0.7
    block('slab', V(0, (bottom + height) / 2, (to + from) / 2), V(X * 2, height - bottom, to - from))
  }
  if (gap) {
    field(-Z, gap[0], gallery)
    field(gap[1], Z, 0)
  } else field(-Z, Z, 0)
  block('wall', V(-X - 0.25, 2, 0), V(0.5, 16, 2 * Z))
  block('wall', V(X + 0.25, 2, 0), V(0.5, 16, 2 * Z))

  // Helper to split a Z wall around a circular doorway and build a non-overlapping chamberlock enclosure
  const addChamberlock = (door: Vector3, zSign: -1 | 1) => {
    const wallZ = zSign * (Z + 0.25)
    const doorHalfW = 1.65
    const doorBot = door.y
    const doorTop = door.y + 3.15
    const leftW = door.x - doorHalfW - -X
    const rightW = X - (door.x + doorHalfW)
    if (leftW > 0.05) block('wall', V(-X + leftW / 2, H / 2, wallZ), V(leftW, H, 0.5))
    if (rightW > 0.05) block('wall', V(door.x + doorHalfW + rightW / 2, H / 2, wallZ), V(rightW, H, 0.5))
    if (H - doorTop > 0.05) block('wall', V(door.x, (doorTop + H) / 2, wallZ), V(doorHalfW * 2, H - doorTop, 0.5))
    if (doorBot > 0.05) block('wall', V(door.x, doorBot / 2, wallZ), V(doorHalfW * 2, doorBot, 0.5))

    // Chamberlock floor starts flush at zSign * Z with ZERO overlap against the chamber slab
    const depth = 7.2
    const midZ = zSign * (Z + depth / 2)
    block('wall', V(door.x, door.y - 0.25, midZ), V(5.2, 0.5, depth))
    block('wall', V(door.x - 2.35, door.y + 2.0, midZ), V(0.4, 4.2, depth))
    block('wall', V(door.x + 2.35, door.y + 2.0, midZ), V(0.4, 4.2, depth))
    block('wall', V(door.x, door.y + 2.0, zSign * (Z + 6.9)), V(5.0, 4.2, 0.5))
    block('wall', V(door.x, door.y + 4.1, midZ), V(5.2, 0.4, depth))
  }

  // Exit wall (-Z): chamberlock elevator on Chambers 0-4, solid wall on Chamber 5 (cake)
  if (cake) {
    block('wall', V(0, H / 2, -Z - 0.25), V(X * 2, H, 0.5))
  } else {
    addChamberlock(exit, -1)
  }

  // Entry wall (+Z): every chamber has a real walk-out entry elevator
  addChamberlock(entry, 1)

  block('wall', V(0, H + 0.25, 0), V(X * 2, 0.5, Z * 2))

  if (index === 0 || index === 4) {
    const z = index === 0 ? 2.15 : 4.15
    const x = index === 0 ? -4.7 : -5.1
    block('pier', V(x, 1.65, z - 1), V(5.5, 9.9, 2))
    panel('pier', V(x, 2.1, z), FRONT, 5.42, 4.2)
    panel('side', V(X, 2.2, 6.7), LEFT, 6.4)
    panel('floor', V(4.75, 0, 6.7), UP, 3.8, 4.25)
  }
  if (index === 0) {
    panel('far', V(6.55, 2.25, -Z), FRONT, 5.8, 4.5)
    panel('far-left', V(-6, 2.25, -Z), FRONT, 5.8, 4.5)
    panel('start', V(-1.6, 2.2, Z), BACK, 8)
    panel('side-far', V(-X, 2.2, -7.3), RIGHT, 5.25)
  }
  if (beam) {
    for (const dir of [-1, 1]) {
      const px = dir < 0 ? -LASER_X : 5.75
      const pw = dir < 0 ? 5 : 4.4
      panel(dir < 0 ? 'laser' : 'target', V(px, gallery + 2.2, -Z), FRONT, pw, 4.4, true)
      block('post', V(dir * LASER_X, gallery + 1, beam.z), V(1.4, 2, 1.2))
    }
    if (index === 1) {
      panel('side', V(-X, 2.2, -4.2), RIGHT, 6.4)
      panel('side-b', V(X, 2.2, -4.2), LEFT, 6.4)
      panel('start', V(0, 2.2, Z), BACK, 8)
    }
  }
  if (index === 2) {
    panel('bridge', V(X, 2, BRIDGE_Z), LEFT, 4.7, 4, true)
    panel('projector', V(0, 2, Z), BACK, 9.6, 4)
  }
  if (lift) {
    panel('cap', V(lift.x, H, lift.z), DOWN, 4.8, 4.8, true)
    panel('gallery', V(4.2, gallery + 2.2, -Z), FRONT, 5.6, 4.4)
  }
  if (cake) {
    block('post', V(0, 0.65, 0), V(1.95, 1.3, 1.95))
    panel('side', V(-X, 2.2, 0), RIGHT, 7.4)
    panel('side-b', V(X, 2.2, 0), LEFT, 7.4)
  }
  return { index, solids, panels, spawn, entry, exit, gap, gallery, pad, cube, beam, lift, cake, terminal }
}
export type Layout = ReturnType<typeof makeLayout>
