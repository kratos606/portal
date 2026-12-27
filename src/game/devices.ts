import * as T from 'three'
import {
  PI,
  axle,
  batch,
  box,
  drum,
  group,
  haze,
  ink,
  mesh,
  paint,
  plate,
  ring,
  solid,
  type Paints,
} from './graphics'
import { FRONT, LEFT, RIGHT, UP, V, Z, type Layout } from './layout'
import { tabs, chambers, number } from '../content'

function archive(scene: T.Scene, p: Paints, layout: Layout) {
  const { x, z } = layout.terminal
  const station = group(scene, x, 0, z)
  station.rotation.y = Math.atan2(-x, layout.spawn.z - z)
  box(station, p.edge, 1.39, 0.16, 0.89, 0, 0.08, 0, 0.064)
  box(station, p.gray, 0.81, 1.23, 0.49, 0, 0.7, 0, 0.04)
  box(station, p.rubber, 0.65, 0.54, 0.43, 0, 0.396, 0.086)
  box(station, p.white, 1.48, 1.83, 0.398, 0, 1.51, 0, 0.06)
  box(station, p.black, 1.35, 1.45, 0.171, 0, 1.585, 0.183, 0.04)
  box(station, p.amber, 0.67, 0.038, 0.04, 0, 0.749, 0.203)
  const display = ink(512, 530, (c) => {
    c.fillStyle = '#0e151b'
    c.fillRect(0, 0, 512, 530)
    c.lineWidth = 3
    c.strokeStyle = '#59626a'
    c.strokeRect(20, 20, 472, 490)
    c.fillStyle = '#c2cacf'
    c.font = '500 29px "IBM Plex Mono",monospace'
    c.fillText('YB LABS  /  FILE ' + number(layout.index + 1), 54, 78)
    c.fillStyle = '#ff982e'
    c.fillRect(193, 171, 112, 75)
    c.fillRect(193, 154, 54, 27)
    c.fillStyle = '#492e13'
    c.fillRect(193, 179, 112, 5)
    c.textAlign = 'center'
    c.fillStyle = '#f3f6f8'
    c.font = '700 72px "Barlow Condensed",sans-serif'
    c.fillText(tabs[chambers[layout.index].tab].toUpperCase(), 256, 356)
    c.fillStyle = '#ff982e'
    c.font = '600 33px Barlow,sans-serif'
    c.fillText('OPEN PORTFOLIO', 256, 445)
  })
  plate(station, display, 1.21, 1.254, 0, 1.58, 0.273)
  batch(station)
  plate(scene, haze(0x000000, 0.72, false), 2.31, 1.95, x, 0.01, z).rotation.x = -PI / 2
}

function cargo(scene: T.Scene, p: Paints) {
  const cube = group(scene)
  box(cube, p.edge, 0.883, 0.883, 0.883, 0, 0, 0, 0.067)
  for (const side of [FRONT, LEFT, RIGHT, UP, V(0, -1), V(0, 0, -1)]) {
    const face = group(cube, side.x * 0.431, side.y * 0.431, side.z * 0.431)
    face.quaternion.setFromUnitVectors(FRONT, side)
    box(face, p.gray, 0.762, 0.762, 0.046, 0, 0, 0, 0.02)
    for (let i = 0; i < 4; i++) {
      const arm = group(face)
      arm.rotation.z = (i * PI) / 2
      box(arm, p.rubber, 0.12, 0.18, 0.05, 0, 0.343, 0.017, 0.015)
      box(arm, p.blue, 0.036, 0.146, 0.01, 0, 0.34, 0.043)
    }
    axle(face, p.rubber, 0.271, 0.064)
    axle(face, p.steel, 0.214, 0.071)
    ring(face, p.white, 0.218, 0.019, 0, 0, 0.039)
    ring(face, p.blue, 0.156, 0.011, 0, 0, 0.04)
    axle(face, p.gray, 0.118, 0.042, 0, 0, 0.025)
    axle(face, p.blue, 0.055, 0.012, 0, 0, 0.045)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) axle(face, p.black, 0.015, 0.018, i * 0.318, j * 0.317, 0.056)
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      for (const k of [-1, 1]) {
        box(cube, p.white, 0.339, 0.339, 0.339, i * 0.323, j * 0.323, k * 0.323, 0.043)
      }
  batch(cube)
  return cube
}

function pressureSwitch(scene: T.Scene, p: Paints, pos: T.Vector3, lamp: T.MeshBasicMaterial) {
  const outer = group(scene)
  outer.position.copy(pos)
  drum(outer, p.black, 1.37, 0.071, 0, 0.023, 0, 1.3, 56)
  drum(outer, p.white, 1.282, 0.059, 0, 0.055, 0, 1.216, 56)
  drum(outer, p.steel, 1.051, 0.068, 0, 0.068, 0, 1.04, 56)
  for (let i = 0; i < 12; i++) {
    const rib = group(outer)
    rib.rotation.y = (i * PI) / 6
    box(rib, p.edge, 0.04, 0.035, 0.268, 0, 0.078, 1.155)
    box(rib, lamp, 0.224, 0.033, 0.051, 0.29, 0.084, 1.095).rotation.y = 0.258
  }
  batch(outer)
  const button = group(scene)
  const surface = paint(0xe53223, 50, 0x434343)
  drum(button, p.black, 0.94, 0.133, 0, 0, 0, 0.92, 56)
  drum(button, surface, 0.914, 0.079, 0, 0.082, 0, 0.874, 56)
  drum(button, surface, 0.841, 0.035, 0, 0.128, 0, 0.814, 56)
  ring(button, p.rubber, 0.68, 0.011, 0, 0.139, 0).rotation.x = PI / 2
  for (let i = 0; i < 4; i++) {
    const line = group(button)
    line.rotation.y = (i * PI) / 2
    box(line, p.white, 0.232, 0.008, 0.04, 0, 0.15, 0.527)
  }
  batch(button)
  button.position.copy(pos)
  return button
}

function exitSign() {
  return ink(384, 140, (ctx) => {
    ctx.fillStyle = '#e7efef'
    ctx.fillRect(0, 0, 384, 140)
    ctx.fillStyle = '#11181e'
    ctx.font = '700 82px Barlow, sans-serif'
    ctx.fillText('EXIT', 25, 98)
    ctx.lineWidth = 15
    ctx.strokeStyle = '#11181e'
    ctx.beginPath()
    ctx.moveTo(230, 67)
    ctx.lineTo(352, 67)
    ctx.moveTo(310, 24)
    ctx.lineTo(353, 67)
    ctx.lineTo(310, 110)
    ctx.stroke()
  })
}

function airlock(scene: T.Scene, p: Paints, pos: T.Vector3, signal: T.MeshBasicMaterial) {
  const frame = group(scene, pos.x, pos.y + 1.46, pos.z + 0.034)
  const portal = group(frame)
  axle(portal, p.black, 2.051, 0.14, 0, 0, 0.06)
  axle(portal, p.steel, 1.984, 0.17, 0, 0, 0.07)
  axle(portal, p.rubber, 1.856, 0.18, 0, 0, 0.085)
  const tunnel = ink(512, 512, (c) => {
    const g = c.createRadialGradient(250, 235, 10, 256, 256, 255)
    g.addColorStop(0, 'white')
    g.addColorStop(0.59, '#f7ffff')
    g.addColorStop(0.82, '#aec6d1')
    g.addColorStop(1, '#34434c')
    c.fillStyle = g
    c.beginPath()
    c.arc(256, 256, 255, 0, PI * 2)
    c.fill()
  })
  plate(portal, tunnel, 3.51, 3.51, 0, 0, 0.18)
  ring(portal, p.steel, 1.857, 0.072, 0, 0, 0.21)
  ring(portal, p.black, 1.756, 0.046, 0, 0, 0.226)
  for (let i = 0; i < 8; i++) {
    const slice = group(portal)
    slice.rotation.z = (i * PI) / 4
    ring(slice, signal, 1.957, 0.025, 0, 0, 0.167, 0.38).rotation.z = -0.19
    box(slice, p.rubber, 0.27, 0.074, 0.15, 1.86, 0.735, 0.172).rotation.z = 0.392
  }
  box(portal, p.black, 1.9, 0.78, 0.17, 0, 2.65, 0.064)
  plate(portal, exitSign(), 1.76, 0.646, 0, 2.65, 0.162)
  batch(portal)
  const doors = [-1, 1].map((dir) => {
    const part = group(frame)
    const start = dir > 0 ? -PI / 2 : PI / 2
    mesh(part, new T.CircleGeometry(1.721, 48, start, PI), p.white, 0, 0, 0.218)
    ring(part, p.edge, 1.69, 0.027, 0, 0, 0.237, PI).rotation.z = start
    box(part, p.edge, 0.041, 3.376, 0.03, dir * 0.02, 0, 0.238)
    for (const side of [-1, 1]) {
      const line = box(part, p.edge, 0.115, 1.06, 0.046, dir * 1.033, side * 1.03, 0.248)
      line.rotation.z = -dir * side * 0.616
    }
    ring(part, p.edge, 0.95, 0.068, 0, 0, 0.241, 1.34).rotation.z = (dir === 1 ? 0 : PI) - 0.67
    box(part, p.steel, 0.519, 0.108, 0.061, dir * 1.336, 0, 0.252)
    box(part, signal, 0.451, 0.058, 0.064, dir * 1.336, 0, 0.253)
    mesh(part, new T.CircleGeometry(0.307, 28, start, PI), p.black, 0, 0, 0.266)
    mesh(part, new T.CircleGeometry(0.193, 28, start, PI), signal, 0, 0, 0.275)
    batch(part)
    return part
  })
  return doors
}

export class Devices {
  readonly cube?: T.Group
  private shadow?: T.Mesh
  private button?: T.Group
  private doors?: T.Group[]
  private travel = 0
  private floorLamp = solid(0xff962c)
  private doorLamp = solid(0xff962c)
  private marks: T.Group[] = []

  constructor(
    scene: T.Scene,
    p: Paints,
    private layout: Layout,
  ) {
    const { pad, exit, cube, lift, cake, beam } = layout
    archive(scene, p, layout)
    if (cube) {
      this.cube = cargo(scene, p)
      this.shadow = plate(scene, haze(0x000000, 0.89, false), 2, 2)
      this.shadow.rotation.x = -PI / 2
    }
    if (pad) this.button = pressureSwitch(scene, p, pad, this.floorLamp)
    if (!cake) this.doors = airlock(scene, p, exit, this.doorLamp)
    const cables = group(scene)
    const lead = (a: T.Vector3, b: T.Vector3, mat: T.MeshBasicMaterial) => {
      const count = Math.ceil(a.distanceTo(b) / 0.38)
      for (let j = 0; j < count; j++) {
        const loc = a.clone().lerp(b, j / count)
        drum(cables, p.rubber, 0.107, 0.017, loc.x, loc.y + 0.012, loc.z, 0.107, 10)
        drum(cables, mat, 0.069, 0.015, loc.x, loc.y + 0.021, loc.z, 0.069, 10)
      }
    }
    if (pad && lift) lead(pad, lift, this.floorLamp)
    else if (pad && beam) lead(pad, V(-5.3, pad.y, beam.z), this.floorLamp)
    else if (pad) {
      const corner = V(pad.x, pad.y, -9.7)
      lead(pad, corner, this.floorLamp)
      lead(corner, V(exit.x, exit.y, -9.7), this.floorLamp)
    }
    if (beam) {
      const corner = V(3, exit.y, beam.z)
      lead(V(5.3, exit.y, beam.z), corner, this.doorLamp)
      lead(corner, V(3, exit.y, -10.35), this.doorLamp)
    }
    if (!cake) {
      const screen = group(cables, exit.x + 2.55, exit.y + 1.7, -Z + 0.067)
      box(screen, p.black, 0.77, 0.77, 0.132)
      box(screen, this.doorLamp, 0.65, 0.65, 0.14)
      for (let j = 0; j < 2; j++) {
        const mark = group(scene, screen.position.x, screen.position.y, screen.position.z + 0.09)
        box(
          mark,
          p.shade,
          0.077,
          j === 0 ? 0.55 : 0.28,
          0.024,
          j === 0 ? 0 : -0.13,
          j === 0 ? 0 : -0.07,
          0,
        ).rotation.z = 0.72
        box(mark, p.shade, 0.077, j === 0 ? 0.55 : 0.52, 0.024, j === 0 ? 0 : 0.083, 0, 0).rotation.z = -0.72
        this.marks.push(mark)
      }
    }
    batch(cables)
  }
  update(dt: number, pressed: boolean, open: boolean, pos?: T.Vector3) {
    if (this.cube && this.shadow && pos) {
      this.cube.position.copy(pos)
      const gap = this.layout.gap
      const y = gap && pos.z < gap[0] ? this.layout.gallery : 0
      this.shadow.visible = !(gap && pos.z > gap[0] && pos.z < gap[1])
      this.shadow.position.set(pos.x, y + 0.008, pos.z)
      ;(this.shadow.material as T.MeshBasicMaterial).opacity = Math.max(
        0.04,
        Math.min(0.96, 1.32 - (pos.y - y) * 0.83),
      )
    }
    this.floorLamp.color.setHex(pressed ? 0x66ddff : 0xff9029)
    this.doorLamp.color.setHex(open ? 0x6be8ff : 0xff9029)
    if (this.button)
      this.button.position.y = T.MathUtils.damp(this.button.position.y, pressed ? -0.041 : 0.037, 14, dt)
    this.travel = T.MathUtils.damp(this.travel, open ? 1 : 0, 6, dt)
    this.doors?.forEach((door, i) => {
      door.position.x = (i ? 1 : -1) * this.travel * 1.7
      door.scale.set(1 - 0.96 * this.travel, Math.sqrt(1 - 0.99 * this.travel * this.travel), 1)
    })
    this.marks.forEach((mark, i) => {
      mark.visible = Boolean(i) === open
    })
  }
}
