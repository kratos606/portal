import * as T from 'three'
import {
  PI,
  TAU,
  batch,
  box,
  draw,
  drum,
  group,
  ink,
  mesh,
  paint,
  plate,
  ring,
  solid,
  type Paints,
} from './graphics'
import { V, type Layout } from './layout'

export const ELEVATOR_Z_OFFSET = -4.9 // Center of cylindrical cab behind exit (-Z - 4.9)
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

    // Crisp horizontal emancipation streaks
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

function hologramEmblem() {
  return ink(256, 256, (c) => {
    c.translate(128, 128)
    c.strokeStyle = '#5ee6ff'
    c.lineWidth = 6
    c.shadowBlur = 16
    c.shadowColor = '#3cd8ff'
    c.beginPath()
    c.arc(0, 0, 74, 0.25, TAU - 0.35)
    c.stroke()
    c.lineWidth = 4
    c.beginPath()
    c.arc(0, 0, 52, -0.5, PI * 1.15)
    c.stroke()
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      c.beginPath()
      c.moveTo(Math.cos(a) * 56, Math.sin(a) * 56)
      c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72)
      c.stroke()
    }
    c.fillStyle = '#9ef2ff'
    c.beginPath()
    c.arc(0, 0, 12, 0, TAU)
    c.fill()
  })
}

export class Elevator {
  readonly center: T.Vector3
  private readonly cab: T.Group
  private readonly leftDoor: T.Group
  private readonly rightDoor: T.Group
  private readonly fizzlerMat: T.MeshBasicMaterial
  private readonly fizzlerTex: T.CanvasTexture
  private readonly holo: T.Mesh
  private readonly cabLight: T.PointLight
  private doorClose = 0
  private offsetY = 0

  constructor(scene: T.Scene, p: Paints, layout: Layout) {
    const { exit } = layout
    const root = group(scene, exit.x, exit.y, exit.z)
    this.center = V(exit.x, exit.y, exit.z + ELEVATOR_Z_OFFSET)

    const staticParts = group(root)
    const trimWhite = paint(0xe8eef1, 70, 0x707880)
    const midSteel = paint(0x4b555d, 55, 0x6a7278)
    const darkWall = paint(0x283038, 30, 0x353e46)
    const floorMat = paint(0x1e252c, 42, 0x45505a)
    const cyanGlow = solid(0x5ae4ff)

    // 1. Chamberlock Vestibule (z = 0 to -3.6)
    box(staticParts, floorMat, 5.0, 0.14, 4.4, 0, -0.07, -1.8)
    box(staticParts, darkWall, 5.0, 0.18, 4.4, 0, 3.88, -1.8)
    for (const side of [-1, 1]) {
      box(staticParts, darkWall, 0.2, 3.9, 4.2, side * 2.38, 1.92, -1.75)
      // Horizontal architectural trim bands
      box(staticParts, midSteel, 0.08, 0.14, 4.1, side * 2.26, 0.45, -1.75)
      box(staticParts, midSteel, 0.08, 0.14, 4.1, side * 2.26, 3.35, -1.75)
      // Subtle floor edge strip
      box(staticParts, p.edge, 0.12, 0.03, 3.6, side * 1.95, 0.015, -1.6)
    }
    // Vestibule overhead cool-white light strip
    box(staticParts, p.black, 2.2, 0.08, 1.1, 0, 3.76, -1.65)
    box(staticParts, p.lamp, 2.0, 0.04, 0.85, 0, 3.72, -1.65)

    // 2. Aperture Emancipation Grill (Fizzler) pylons at z = -1.15
    for (const side of [-1, 1]) {
      const pylon = group(staticParts, side * 1.66, 1.62, -1.15)
      // Sculpted tall curved white shell (matches Portal's iconic oval pylons)
      const shell = mesh(pylon, new T.CylinderGeometry(0.16, 0.2, 3.22, 20), trimWhite)
      shell.scale.set(0.82, 1, 1.75)
      // Dark inner seam & emitter track
      box(pylon, p.black, 0.09, 3.12, 0.14, -side * 0.11, 0, 0)
      box(pylon, p.steel, 0.06, 3.04, 0.06, -side * 0.14, 0, 0)
      // Twin glowing cyan bars on each pylon
      for (const yBar of [-0.55, 0.55]) {
        box(pylon, cyanGlow, 0.24, 0.09, 0.46, 0, yBar, 0)
        box(pylon, cyanGlow, 0.24, 0.05, 0.46, 0, yBar + 0.14, 0)
      }
      // Base mount
      box(pylon, p.edge, 0.36, 0.12, 0.68, 0, -1.56, 0)
      box(pylon, p.edge, 0.36, 0.12, 0.68, 0, 1.56, 0)
    }

    // 3. Curved Entry Steps leading to the cylindrical elevator
    const step1 = mesh(
      staticParts,
      new T.CylinderGeometry(2.68, 2.74, 0.11, 40, 1, false, -0.82, 1.64),
      trimWhite,
      0,
      0.055,
      ELEVATOR_Z_OFFSET,
    )
    step1.scale.set(1, 1, 1)
    mesh(
      staticParts,
      new T.CylinderGeometry(2.36, 2.4, 0.18, 40, 1, false, -0.78, 1.56),
      trimWhite,
      0,
      0.09,
      ELEVATOR_Z_OFFSET,
    )
    // Dark center seam divider on steps (like maxresdefault.jpg)
    box(staticParts, p.black, 0.04, 0.2, 0.78, 0, 0.1, ELEVATOR_Z_OFFSET + 2.38)

    // 4. Vertical Elevator Shaft (stays fixed while cab rises!)
    const shaftMat = new T.MeshPhongMaterial({
      color: 0x161c22,
      specular: 0x26323d,
      shininess: 35,
      side: T.BackSide,
    })
    mesh(
      staticParts,
      new T.CylinderGeometry(2.68, 2.68, 30, 36, 1, true),
      shaftMat,
      0,
      5.5,
      ELEVATOR_Z_OFFSET,
    )
    // Repeating horizontal glowing shaft rings + vertical steel rails
    for (let y = -4; y <= 18; y += 2.2) {
      const r = ring(staticParts, y % 4.4 === 0 ? cyanGlow : midSteel, 2.58, 0.045, 0, y, ELEVATOR_Z_OFFSET)
      r.rotation.x = PI / 2
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + PI / 6
      const rx = Math.sin(a) * 2.55
      const rz = ELEVATOR_Z_OFFSET + Math.cos(a) * 2.55
      // Keep the front doorway clearance open near y = 0..3.6
      if (Math.cos(a) > 0.7) continue
      box(staticParts, p.edge, 0.18, 30, 0.18, rx, 5.5, rz)
    }

    batch(staticParts)

    // Animated Fizzler Field
    this.fizzlerTex = fizzlerTexture()
    this.fizzlerMat = new T.MeshBasicMaterial({
      map: this.fizzlerTex,
      transparent: true,
      opacity: 0.52,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    })
    plate(root, this.fizzlerMat, 3.16, 3.18, 0, 1.62, -1.15)

    // 5. Moving Cylindrical Elevator Cab
    this.cab = group(root, 0, 0, ELEVATOR_Z_OFFSET)
    const cabStatic = group(this.cab)

    // Cab floor + glowing cyan perimeter ring
    drum(cabStatic, p.black, ELEVATOR_RADIUS + 0.12, 0.24, 0, 0.04, 0, ELEVATOR_RADIUS + 0.12, 48)
    drum(cabStatic, floorMat, ELEVATOR_RADIUS, 0.06, 0, 0.16, 0, ELEVATOR_RADIUS, 48)
    const floorRing = ring(cabStatic, cyanGlow, ELEVATOR_RADIUS - 0.1, 0.025, 0, 0.195, 0)
    floorRing.rotation.x = PI / 2

    // Cab roof / canopy + circular overhead light
    drum(cabStatic, midSteel, ELEVATOR_RADIUS + 0.16, 0.28, 0, 3.38, 0, ELEVATOR_RADIUS + 0.16, 48)
    drum(cabStatic, trimWhite, ELEVATOR_RADIUS + 0.2, 0.16, 0, 3.18, 0, ELEVATOR_RADIUS + 0.2, 48)
    drum(cabStatic, p.lamp, 1.15, 0.04, 0, 3.22, 0, 1.15, 36)
    const ceilRing = ring(cabStatic, cyanGlow, ELEVATOR_RADIUS - 0.06, 0.028, 0, 3.1, 0)
    ceilRing.rotation.x = PI / 2

    // Upper & lower curved exterior collar bands (Portal chamberlock silhouette)
    const collarArc = new T.CylinderGeometry(ELEVATOR_RADIUS + 0.16, ELEVATOR_RADIUS + 0.16, 0.42, 40, 1, true, 0.62, TAU - 1.24)
    mesh(cabStatic, collarArc, trimWhite, 0, 2.95, 0)
    const baseArc = new T.CylinderGeometry(ELEVATOR_RADIUS + 0.14, ELEVATOR_RADIUS + 0.14, 0.34, 40, 1, true, 0.62, TAU - 1.24)
    mesh(cabStatic, baseArc, midSteel, 0, 0.32, 0)

    // 6 Structural Vertical Columns around cab perimeter
    const pillarAngles = [0.62, 1.48, 2.42, -2.42, -1.48, -0.62]
    for (const a of pillarAngles) {
      const px = Math.sin(a) * (ELEVATOR_RADIUS + 0.04)
      const pz = Math.cos(a) * (ELEVATOR_RADIUS + 0.04)
      const col = group(cabStatic, px, 1.72, pz)
      col.rotation.y = a
      box(col, p.steel, 0.18, 3.15, 0.16)
      box(col, cyanGlow, 0.035, 2.75, 0.03, 0, 0, -0.09)
    }

    // Back structural panel frame with industrial recessed twin plates (matching maxresdefault.jpg)
    const backFrame = group(cabStatic, 0, 1.72, -(ELEVATOR_RADIUS - 0.06))
    box(backFrame, p.edge, 1.56, 2.68, 0.08)
    for (const side of [-1, 1]) {
      box(backFrame, trimWhite, 0.66, 2.38, 0.05, side * 0.38, 0, 0.04)
      box(backFrame, midSteel, 0.56, 2.18, 0.02, side * 0.38, 0, 0.07)
    }
    box(backFrame, cyanGlow, 0.04, 2.48, 0.04, 0, 0, 0.08)
    // Handrail bar
    box(backFrame, p.black, 1.65, 0.055, 0.055, 0, -0.62, 0.18)

    batch(cabStatic)

    // Curved translucent glass walls around sides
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

    // Floating holographic Aperture / YB Labs emblem inside cab
    const holoMat = hologramEmblem()
    holoMat.blending = T.AdditiveBlending
    holoMat.side = T.DoubleSide
    this.holo = plate(this.cab, holoMat, 0.78, 0.78, 0, 1.48, -0.75)

    // Cab interior point light
    this.cabLight = new T.PointLight(0xdaf6ff, 2.4, 9, 1.5)
    this.cabLight.position.set(0, 2.85, 0)
    this.cab.add(this.cabLight)

    // 6. Two Curved Sliding Elevator Doors (pivoted around cab center y-axis)
    const doorMat = new T.MeshPhongMaterial({
      color: 0xc8dce6,
      specular: 0xffffff,
      shininess: 95,
      transparent: true,
      opacity: 0.52,
      side: T.DoubleSide,
    })
    const makeDoor = (dir: -1 | 1) => {
      const pivot = group(this.cab)
      // Each door covers 0.62 rad (~35.5 deg) of the front arc
      const arcStart = dir < 0 ? -0.62 : 0
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS + 0.06, ELEVATOR_RADIUS + 0.06, 2.88, 16, 1, true, arcStart, 0.62),
        doorMat,
        0,
        1.64,
        0,
      )
      // Top & bottom door frame bars + vertical leading edge with cyan trim
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS + 0.08, ELEVATOR_RADIUS + 0.08, 0.14, 14, 1, true, arcStart, 0.62),
        p.steel,
        0,
        3.02,
        0,
      )
      mesh(
        pivot,
        new T.CylinderGeometry(ELEVATOR_RADIUS + 0.08, ELEVATOR_RADIUS + 0.08, 0.14, 14, 1, true, arcStart, 0.62),
        p.steel,
        0,
        0.26,
        0,
      )
      const edgeA = dir < 0 ? -0.01 : 0.01
      box(
        pivot,
        p.edge,
        0.07,
        2.88,
        0.07,
        Math.sin(edgeA) * (ELEVATOR_RADIUS + 0.06),
        1.64,
        Math.cos(edgeA) * (ELEVATOR_RADIUS + 0.06),
      )
      box(
        pivot,
        cyanGlow,
        0.025,
        2.6,
        0.025,
        Math.sin(edgeA) * (ELEVATOR_RADIUS + 0.04),
        1.64,
        Math.cos(edgeA) * (ELEVATOR_RADIUS + 0.04),
      )
      return pivot
    }
    this.leftDoor = makeDoor(-1)
    this.rightDoor = makeDoor(1)
    // Start doors wide open
    this.leftDoor.rotation.y = -0.66
    this.rightDoor.rotation.y = 0.66
  }

  reset() {
    this.doorClose = 0
    this.offsetY = 0
    this.cab.position.y = 0
    this.leftDoor.rotation.y = -0.66
    this.rightDoor.rotation.y = 0.66
  }

  update(dt: number, time: number, riding: boolean, rideTime: number): number {
    this.fizzlerTex.offset.y = -time * 0.42
    this.fizzlerTex.offset.x = Math.sin(time * 0.7) * 0.06
    this.fizzlerMat.opacity = 0.44 + 0.1 * Math.sin(time * 3.8)
    this.holo.position.y = 1.48 + Math.sin(time * 1.9) * 0.05
    this.holo.rotation.z = time * 0.35

    const targetClose = riding ? 1 : 0
    this.doorClose = T.MathUtils.damp(this.doorClose, targetClose, 7, dt)
    const openAngle = 0.66 * (1 - this.doorClose)
    this.leftDoor.rotation.y = -openAngle
    this.rightDoor.rotation.y = openAngle

    if (riding && rideTime > 0.55) {
      const t = Math.min(1, (rideTime - 0.55) / 1.85)
      // Smooth ease-in-out acceleration upward through the shaft
      this.offsetY = 11.5 * t * t * (3 - 2 * t)
    } else if (!riding) {
      this.offsetY = 0
    }
    this.cab.position.y = this.offsetY
    return this.offsetY
  }
}
