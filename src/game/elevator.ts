import * as T from 'three'
import {
  PI,
  TAU,
  batch,
  box,
  draw,
  drum,
  group,
  mesh,
  paint,
  plate,
  ring,
  solid,
  type Paints,
} from './graphics'
import { V } from './layout'

export const ELEVATOR_Z_OFFSET = -4.9 // Center of cylindrical cab in local space (behind wall)
export const ELEVATOR_RADIUS = 1.92

function fizzlerTexture() {
  const tex = draw(256, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 256, 0)
    grad.addColorStop(0, '#5be7ff66')
    grad.addColorStop(0.18, '#38d3ff28')
    grad.addColorStop(0.5, '#7cf0ff1e')
    grad.addColorStop(0.82, '#38d3ff28')
    grad.addColorStop(1, '#5be7ff66')
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)

    for (let i = 0; i < 42; i++) {
      const x = (i * 53) % 240
      const y = (i * 29) % 256
      const w = 14 + (i % 5) * 9
      c.fillStyle = i % 3 === 0 ? '#d8fbffaa' : '#58e2ff77'
      c.fillRect(x, y, w, 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

export class Elevator {
  readonly center: T.Vector3
  private readonly cab: T.Group
  private readonly leftDoor: T.Group
  private readonly rightDoor: T.Group
  private readonly fizzlerMat?: T.MeshBasicMaterial
  private readonly fizzlerTex?: T.CanvasTexture
  private readonly cabLight: T.PointLight
  private doorClose = 0
  private offsetY = 0

  constructor(
    scene: T.Scene,
    p: Paints,
    anchor: T.Vector3,
    readonly role: 'exit' | 'entry',
  ) {
    const root = group(scene, anchor.x, anchor.y, anchor.z)
    const dir = role === 'exit' ? -1 : 1
    if (role === 'entry') root.rotation.y = PI
    this.center = V(anchor.x, anchor.y, anchor.z + dir * Math.abs(ELEVATOR_Z_OFFSET))

    const staticParts = group(root)
    const trimWhite = paint(0xe8eef1, 70, 0x707880)
    const midSteel = paint(0x4b555d, 55, 0x6a7278)
    const darkWall = paint(0x283038, 30, 0x353e46)
    const floorMat = paint(0x1e252c, 42, 0x45505a)
    const cyanGlow = solid(0x5ae4ff)

    // 1. Chamberlock Vestibule — strictly behind z = -0.05 so NOTHING clips into the chamber
    box(staticParts, floorMat, 4.9, 0.14, 3.8, 0, -0.072, -1.95)
    box(staticParts, p.edge, 3.45, 0.014, 0.16, 0, 0.007, -0.08)
    box(staticParts, darkWall, 4.9, 0.18, 3.7, 0, 3.88, -1.93)
    for (const side of [-1, 1]) {
      box(staticParts, darkWall, 0.2, 3.9, 3.7, side * 2.38, 1.92, -1.93)
      box(staticParts, midSteel, 0.08, 0.14, 3.6, side * 2.26, 0.45, -1.93)
      box(staticParts, midSteel, 0.08, 0.14, 3.6, side * 2.26, 3.35, -1.93)
      box(staticParts, p.edge, 0.12, 0.025, 3.5, side * 1.95, 0.013, -1.85)
    }
    box(staticParts, p.black, 2.2, 0.08, 1.1, 0, 3.76, -1.8)
    box(staticParts, p.lamp, 2.0, 0.04, 0.85, 0, 3.72, -1.8)

    // Solid Aperture bulkhead sealing the entire vestibule front around the circular doorway (r = 1.71, y = 1.46)
    // Eliminates all rectangular gaps & backface-culled wall bleed around the circular airlock frame!
    const bulkheadShape = new T.Shape()
    bulkheadShape.moveTo(-2.46, -0.06)
    bulkheadShape.lineTo(2.46, -0.06)
    bulkheadShape.lineTo(2.46, 3.96)
    bulkheadShape.lineTo(-2.46, 3.96)
    bulkheadShape.closePath()
    const doorHole = new T.Path()
    doorHole.absarc(0, 1.46, 1.71, 0, TAU, true)
    bulkheadShape.holes.push(doorHole)
    const bulkheadMat = new T.MeshPhongMaterial({
      color: 0x202830,
      specular: 0x353f49,
      shininess: 35,
      side: T.DoubleSide,
    })
    mesh(staticParts, new T.ShapeGeometry(bulkheadShape, 48), bulkheadMat, 0, 0, -0.14)

    // 2. Aperture Emancipation Grill pylons at z = -1.25 (on exit chamberlock only)
    if (role === 'exit') {
      for (const side of [-1, 1]) {
        const pylon = group(staticParts, side * 1.66, 1.62, -1.25)
        const shell = mesh(pylon, new T.CylinderGeometry(0.16, 0.2, 3.22, 20), trimWhite)
        shell.scale.set(0.82, 1, 1.75)
        box(pylon, p.black, 0.09, 3.12, 0.14, -side * 0.11, 0, 0)
        box(pylon, p.steel, 0.06, 3.04, 0.06, -side * 0.14, 0, 0)
        for (const yBar of [-0.55, 0.55]) {
          box(pylon, cyanGlow, 0.24, 0.09, 0.46, 0, yBar, 0)
          box(pylon, cyanGlow, 0.24, 0.05, 0.46, 0, yBar + 0.14, 0)
        }
        box(pylon, p.edge, 0.36, 0.12, 0.68, 0, -1.56, 0)
        box(pylon, p.edge, 0.36, 0.12, 0.68, 0, 1.56, 0)
      }
    }

    // 3. Curved Entry Steps leading cleanly to the cylindrical elevator
    mesh(
      staticParts,
      new T.CylinderGeometry(2.68, 2.74, 0.09, 40, 1, false, -0.82, 1.64),
      trimWhite,
      0,
      0.045,
      ELEVATOR_Z_OFFSET,
    )
    mesh(
      staticParts,
      new T.CylinderGeometry(2.36, 2.4, 0.15, 40, 1, false, -0.78, 1.56),
      trimWhite,
      0,
      0.075,
      ELEVATOR_Z_OFFSET,
    )
    box(staticParts, p.black, 0.04, 0.17, 0.78, 0, 0.085, ELEVATOR_Z_OFFSET + 2.38)

    // 4. Vertical Elevator Shaft (rings placed ONLY above/below doorway height so nothing blocks the entrance!)
    const shaftMat = new T.MeshPhongMaterial({
      color: 0x161c22,
      specular: 0x26323d,
      shininess: 35,
      side: T.BackSide,
    })
    // Split shaft cylinder vertically so doorway height (y = 0..3.9) has a wide open front arc (+Z)
    // while upper and lower shaft sections remain full 360-degree cylinders.
    mesh(staticParts, new T.CylinderGeometry(2.68, 2.68, 10, 36, 1, true), shaftMat, 0, -5, ELEVATOR_Z_OFFSET)
    mesh(
      staticParts,
      new T.CylinderGeometry(2.68, 2.68, 3.9, 36, 1, true, 0.9, TAU - 1.8),
      shaftMat,
      0,
      1.95,
      ELEVATOR_Z_OFFSET,
    )
    mesh(staticParts, new T.CylinderGeometry(2.68, 2.68, 16.6, 36, 1, true), shaftMat, 0, 12.2, ELEVATOR_Z_OFFSET)
    for (let y = -4; y <= 18; y += 2.2) {
      if (y > -0.6 && y < 4.2) continue // Keep doorway level 100% unobstructed
      const r = ring(staticParts, y % 4.4 === 0 ? cyanGlow : midSteel, 2.58, 0.045, 0, y, ELEVATOR_Z_OFFSET)
      r.rotation.x = PI / 2
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + PI / 6
      if (Math.cos(a) > 0.7) continue
      box(
        staticParts,
        p.edge,
        0.18,
        30,
        0.18,
        Math.sin(a) * 2.55,
        5.5,
        ELEVATOR_Z_OFFSET + Math.cos(a) * 2.55,
      )
    }

    batch(staticParts)

    // Animated Fizzler Field (exit chamberlock only)
    if (role === 'exit') {
      this.fizzlerTex = fizzlerTexture()
      this.fizzlerMat = new T.MeshBasicMaterial({
        map: this.fizzlerTex,
        transparent: true,
        opacity: 0.5,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      })
      plate(root, this.fizzlerMat, 3.16, 3.18, 0, 1.62, -1.25)
    }

    // 5. Moving Cylindrical Elevator Cab
    this.cab = group(root, 0, 0, ELEVATOR_Z_OFFSET)
    const cabStatic = group(this.cab)

    drum(cabStatic, p.black, ELEVATOR_RADIUS + 0.12, 0.22, 0, 0.03, 0, ELEVATOR_RADIUS + 0.12, 48)
    drum(cabStatic, floorMat, ELEVATOR_RADIUS, 0.06, 0, 0.14, 0, ELEVATOR_RADIUS, 48)
    const floorRing = ring(cabStatic, cyanGlow, ELEVATOR_RADIUS - 0.1, 0.025, 0, 0.175, 0)
    floorRing.rotation.x = PI / 2

    drum(cabStatic, midSteel, ELEVATOR_RADIUS + 0.16, 0.28, 0, 3.38, 0, ELEVATOR_RADIUS + 0.16, 48)
    drum(cabStatic, trimWhite, ELEVATOR_RADIUS + 0.2, 0.16, 0, 3.18, 0, ELEVATOR_RADIUS + 0.2, 48)
    drum(cabStatic, p.lamp, 1.15, 0.04, 0, 3.22, 0, 1.15, 36)
    const ceilRing = ring(cabStatic, cyanGlow, ELEVATOR_RADIUS - 0.06, 0.028, 0, 3.1, 0)
    ceilRing.rotation.x = PI / 2

    mesh(
      cabStatic,
      new T.CylinderGeometry(ELEVATOR_RADIUS + 0.16, ELEVATOR_RADIUS + 0.16, 0.42, 40, 1, true, 0.62, TAU - 1.24),
      trimWhite,
      0,
      2.95,
      0,
    )
    mesh(
      cabStatic,
      new T.CylinderGeometry(ELEVATOR_RADIUS + 0.14, ELEVATOR_RADIUS + 0.14, 0.34, 40, 1, true, 0.62, TAU - 1.24),
      midSteel,
      0,
      0.32,
      0,
    )

    const pillarAngles = [0.62, 1.48, 2.42, -2.42, -1.48, -0.62]
    for (const a of pillarAngles) {
      const px = Math.sin(a) * (ELEVATOR_RADIUS + 0.04)
      const pz = Math.cos(a) * (ELEVATOR_RADIUS + 0.04)
      const col = group(cabStatic, px, 1.72, pz)
      col.rotation.y = a
      box(col, p.steel, 0.18, 3.15, 0.16)
      box(col, cyanGlow, 0.035, 2.75, 0.03, 0, 0, -0.09)
    }

    const backFrame = group(cabStatic, 0, 1.72, -(ELEVATOR_RADIUS - 0.06))
    box(backFrame, p.edge, 1.56, 2.68, 0.08)
    for (const side of [-1, 1]) {
      box(backFrame, trimWhite, 0.66, 2.38, 0.05, side * 0.38, 0, 0.04)
      box(backFrame, midSteel, 0.56, 2.18, 0.02, side * 0.38, 0, 0.07)
    }
    box(backFrame, cyanGlow, 0.04, 2.48, 0.04, 0, 0, 0.08)
    box(backFrame, p.black, 1.65, 0.055, 0.055, 0, -0.62, 0.18)

    batch(cabStatic)

    const glassMat = new T.MeshPhongMaterial({
      color: 0x9fdfff,
      specular: 0xffffff,
      shininess: 110,
      transparent: true,
      opacity: 0.24,
      side: T.DoubleSide,
      depthWrite: false,
    })
    for (const [start, len] of [
      [0.66, 1.72],
      [-2.38, 1.72],
    ]) {
      mesh(
        this.cab,
        new T.CylinderGeometry(ELEVATOR_RADIUS + 0.02, ELEVATOR_RADIUS + 0.02, 2.55, 24, 1, true, start, len),
        glassMat,
        0,
        1.7,
        0,
      )
    }

    this.cabLight = new T.PointLight(0xdaf6ff, 2.4, 9, 1.5)
    this.cabLight.position.set(0, 2.85, 0)
    this.cab.add(this.cabLight)

    // 6. Two Curved Sliding Elevator Doors (sleek curved glass panels tucked cleanly inside cab radius)
    const doorMat = new T.MeshPhongMaterial({
      color: 0xc8dce6,
      specular: 0xffffff,
      shininess: 95,
      transparent: true,
      opacity: 0.48,
      side: T.DoubleSide,
    })
    const makeDoor = (side: -1 | 1) => {
      const pivot = group(this.cab)
      const arcStart = side < 0 ? -0.62 : 0
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS - 0.02, ELEVATOR_RADIUS - 0.02, 2.84, 16, 1, true, arcStart, 0.62),
        doorMat,
        0,
        1.64,
        0,
      )
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS - 0.01, ELEVATOR_RADIUS - 0.01, 0.1, 14, 1, true, arcStart, 0.62),
        p.steel,
        0,
        3.02,
        0,
      )
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS - 0.01, ELEVATOR_RADIUS - 0.01, 0.1, 14, 1, true, arcStart, 0.62),
        p.steel,
        0,
        0.24,
        0,
      )
      const edgeA = side < 0 ? -0.01 : 0.01
      box(
        pivot,
        p.edge,
        0.06,
        2.84,
        0.06,
        Math.sin(edgeA) * (ELEVATOR_RADIUS - 0.02),
        1.64,
        Math.cos(edgeA) * (ELEVATOR_RADIUS - 0.02),
      )
      box(
        pivot,
        cyanGlow,
        0.02,
        2.56,
        0.02,
        Math.sin(edgeA) * (ELEVATOR_RADIUS - 0.03),
        1.64,
        Math.cos(edgeA) * (ELEVATOR_RADIUS - 0.03),
      )
      return pivot
    }
    this.leftDoor = makeDoor(-1)
    this.rightDoor = makeDoor(1)
    this.reset()
  }

  reset() {
    this.doorClose = this.role === 'entry' ? 1 : 0
    this.offsetY = this.role === 'entry' ? -3.4 : 0
    this.cab.position.y = this.offsetY
    const openAngle = 0.64 * (1 - this.doorClose)
    this.leftDoor.rotation.y = -openAngle
    this.rightDoor.rotation.y = openAngle
  }

  update(dt: number, time: number, active: boolean, elapsed: number, shut = false): number {
    if (this.fizzlerTex && this.fizzlerMat) {
      this.fizzlerTex.offset.y = -time * 0.42
      this.fizzlerTex.offset.x = Math.sin(time * 0.7) * 0.06
      this.fizzlerMat.opacity = 0.44 + 0.1 * Math.sin(time * 3.8)
    }

    if (this.role === 'exit') {
      const targetClose = active ? 1 : 0
      this.doorClose = T.MathUtils.damp(this.doorClose, targetClose, 7, dt)
      if (active && elapsed > 0.55) {
        const t = Math.min(1, (elapsed - 0.55) / 1.75)
        this.offsetY = 11.5 * t * t * (3 - 2 * t)
      } else if (!active) {
        this.offsetY = 0
      }
    } else {
      // Entry elevator: rises smoothly from -3.4m to 0 during [0..0.65s], opens doors at 0.55s, and shuts once player enters chamber
      if (active) {
        const t = Math.min(1, elapsed / 0.65)
        const ease = 1 - (1 - t) * (1 - t) * (1 - t)
        this.offsetY = -3.4 * (1 - ease)
        const targetClose = elapsed < 0.55 ? 1 : 0
        this.doorClose = T.MathUtils.damp(this.doorClose, targetClose, 9, dt)
      } else {
        this.offsetY = 0
        this.doorClose = T.MathUtils.damp(this.doorClose, shut ? 1 : 0, 8, dt)
      }
    }

    const openAngle = 0.64 * (1 - this.doorClose)
    this.leftDoor.rotation.y = -openAngle
    this.rightDoor.rotation.y = openAngle
    this.cab.position.y = this.offsetY
    return this.offsetY
  }
}
