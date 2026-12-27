import * as T from 'three'
import {
  PI,
  TAU,
  axle,
  batch,
  box,
  drum,
  group,
  ink,
  link,
  mesh,
  paint,
  plate,
  ring,
  wire,
  type Paints,
} from './graphics'
import { V, X, Z, type Layout } from './layout'

function fan(root: T.Group, p: Paints, dim: number, warning: boolean) {
  root.scale.setScalar(dim)
  const frame = group(root)
  axle(frame, p.black, 1, 0.085, 0, 0, 0, 1)
  ring(frame, p.steel, 0.977, 0.055, 0, 0, 0.09)
  ring(frame, p.rubber, 0.92, 0.031, 0, 0, 0.134)
  for (let j = 0; j < 4; j++) {
    ring(frame, warning ? p.amber : p.blue, 0.951, 0.009, 0, 0, 0.14, 0.61).rotation.z = (j * PI) / 2 + 0.18
  }
  const blades = group(root, 0, 0, 0.085)
  const shape = new T.Shape()
  shape.moveTo(0, 0.13)
  shape.lineTo(-0.17, 0.18)
  shape.lineTo(-0.31, 0.81)
  shape.quadraticCurveTo(-0.24, 0.9, 0.12, 0.87)
  shape.lineTo(0.13, 0.7)
  shape.lineTo(0, 0.13)
  for (let i = 0; i < 9; i++) {
    const blade = group(blades)
    blade.rotation.z = (i * TAU) / 9
    mesh(blade, new T.ShapeGeometry(shape), p.steel).rotation.y = 0.15
    box(blade, p.gray, 0.243, 0.027, 0.015, -0.069, 0.791, 0.048)
  }
  batch(blades)
  for (let j = 0; j < 12; j++) {
    const guard = group(frame)
    guard.rotation.z = (j * PI) / 6
    box(guard, p.rubber, 0.022, 0.94, 0.038, 0, 0.469, 0.17)
  }
  for (let j = 0; j < 4; j++) ring(frame, p.edge, 0.3 + 0.17 * j, 0.012, 0, 0, 0.171)
  axle(frame, p.edge, 0.227, 0.21, 0, 0, 0.15)
  axle(frame, p.gray, 0.173, 0.23, 0, 0, 0.16)
  ring(frame, p.black, 0.137, 0.018, 0, 0, 0.274)
  batch(frame)
  return blades
}

function warningSign() {
  return ink(340, 152, (c) => {
    c.fillStyle = '#ff9d35'
    c.fillRect(0, 0, 340, 152)
    c.strokeStyle = '#12171b'
    c.lineWidth = 6
    c.strokeRect(10, 10, 320, 132)
    c.beginPath()
    c.moveTo(80, 29)
    c.lineTo(30, 117)
    c.lineTo(129, 117)
    c.closePath()
    c.stroke()
    c.fillStyle = '#12171b'
    c.font = '700 58px Barlow,sans-serif'
    c.fillText('!', 71, 106)
    c.font = '700 47px "Barlow Condensed",sans-serif'
    c.fillText('LASER', 153, 74)
    c.font = '600 28px Barlow,sans-serif'
    c.fillText('KEEP CLEAR', 154, 110)
  })
}

// This pictogram and the switch are framed by the first live portal view.
function counterweightSign() {
  return ink(512, 512, (c) => {
    c.fillStyle = '#d6deda'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#15191e'
    c.lineJoin = 'round'
    c.lineWidth = 18
    c.strokeRect(17, 17, 478, 478)
    c.beginPath()
    c.moveTo(154, 96)
    c.lineTo(256, 56)
    c.lineTo(358, 96)
    c.lineTo(358, 214)
    c.lineTo(256, 260)
    c.lineTo(154, 214)
    c.closePath()
    c.moveTo(154, 96)
    c.lineTo(256, 140)
    c.lineTo(358, 96)
    c.moveTo(256, 140)
    c.lineTo(256, 260)
    c.stroke()
    c.fillStyle = '#191e23'
    c.fillRect(235, 290, 42, 42)
    c.beginPath()
    c.moveTo(192, 328)
    c.lineTo(256, 385)
    c.lineTo(320, 328)
    c.fill()
    c.fillStyle = '#b83128'
    c.fillRect(129, 404, 254, 24)
    c.fillStyle = '#15191e'
    c.fillRect(82, 429, 348, 24)
  })
}

export class Infrastructure {
  private rotors: T.Group[] = []
  constructor(scene: T.Scene, layout: Layout, p: Paints) {
    const { index, beam, gallery, gap } = layout
    const detail = group(scene)
    const rust = paint(0xa34721, 36)
    if (index === 0) {
      const board = group(detail, X - 0.08, 2.12, -5.4)
      board.rotation.y = -PI / 2
      box(board, p.black, 2.65, 2.65, 0.14)
      plate(board, counterweightSign(), 2.46, 2.46, 0, 0, 0.078)
      box(board, p.lamp, 2.01, 0.048, 0.13, 0, 1.32, 0.071)
    }
    if (beam) {
      const sign = warningSign()
      for (const s of [-1, 1]) {
        const x = 5.3 * s
        plate(detail, sign, 0.89, 0.399, x, beam.y - 0.843, beam.z + 0.574)
        for (const offset of [-1, 1]) {
          box(detail, p.edge, 0.061, 0.01, Z + beam.z, x + offset * 0.89, gallery + 0.009, (beam.z - Z) / 2)
          for (let j = 0; j < 10; j++)
            box(
              detail,
              rust,
              0.043,
              0.02,
              0.49,
              x + offset * 0.89,
              gallery + 0.014,
              beam.z - 0.85 - (j * (beam.z + Z - 0.8)) / 10,
            )
        }
        box(detail, p.edge, 0.87, 4.6, 0.27, s * 8.63, gallery + 2.28, -Z + 0.128)
        for (let j = 0; j < 6; j++)
          box(detail, p.red, 0.28, 0.54, 0.07, s * 8.63, gallery + 0.47 + j * 0.72, -Z + 0.296)
        box(detail, p.lamp, 0.042, 4.05, 0.035, s * 8.63, gallery + 2.26, -Z + 0.331)
      }
    }
    if (index === 2) {
      for (const [x, d] of [
        [-7.5, 1.51],
        [5.54, 1.97],
      ]) {
        const housing = group(scene, x, 2.31, -Z + 0.086)
        this.rotors.push(fan(housing, p, d, false))
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const height = 1.8 + i * 0.53
          link(detail, p.steel, 0.201, V(s * 9.6, height, -Z), V(s * 9.6, height, -1.5))
          for (let j = 0; j < 5; j++)
            link(detail, p.gray, 0.24, V(s * 9.6, height, -Z + j * 2), V(s * 9.6, height, -Z + j * 2 + 0.125))
        }
      }
    }
    if (index === 3 && gap) {
      for (const s of [-1, 1]) {
        for (const x of [3.1, 6.9, 8.1]) {
          box(detail, p.black, 0.62, 8.6, 0.32, x * s, -0.77, gap[0] + 0.13)
          drum(detail, p.steel, 0.24, 8.6, x * s, -0.78, gap[0] + 0.31)
          for (let i = 0; i < 5; i++)
            drum(detail, i % 2 === 0 ? rust : p.edge, 0.267, 0.36, x * s, 3.22 - 1.74 * i, gap[0] + 0.31)
        }
        const rotor = group(scene, 5 * s, 1.83, gap[0] + 0.091)
        this.rotors.push(fan(rotor, p, 1.2, true))
      }
    }
    if (index === 4 || index === 1) {
      for (const s of [-1, 1]) {
        const z = index === 4 ? -0.42 : 5.2
        const vent = group(scene, s * (X - 0.117), 2.43, z)
        vent.rotation.y = (-s * PI) / 2
        this.rotors.push(fan(vent, p, 1.67, index === 4))
      }
    }
    if (index === 4) {
      for (let i = 0; i < 6; i++) {
        wire(
          detail,
          p.black,
          0.054,
          V(8.95, 9.74, 4.7 - i * 0.25),
          V(7.7, 6.89 - i * 0.21, 2.4),
          V(5.93, 6.84 - i * 0.32, -1.7),
          V(4.7, 9.73, -6.6),
        )
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = (6.5 + 0.56 * j) * s
          drum(detail, j === 1 ? rust : p.steel, 0.226, 8.2, x, -1.77, -2.42)
          for (let i = 0; i < 4; i++) drum(detail, p.black, 0.256, 0.12, x, 2.08 - i * 1.4, -2.42)
        }
    }
    if (index === 5) {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const [x, y, z] = [s * (8.34 + j * 0.09), 8.71 - 1.28 * j, 2.6]
          box(detail, p.edge, 0.481, 0.74, 0.98, x, y, z)
          box(detail, j % 2 === 0 ? p.amber : p.blue, 0.52, 0.47, 0.73, x, y, z)
        }
      }
    }
    batch(detail)
  }
  update(time: number) {
    this.rotors.forEach((rotor, i) => (rotor.rotation.z = time * (i % 2 === 0 ? 1.34 : -1.87)))
  }
}
