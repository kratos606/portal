import * as T from 'three'
import {
  PI,
  TAU,
  batch,
  billboard,
  box,
  drum,
  group,
  haze,
  ink,
  orb,
  paint,
  plate,
  ring,
  solid,
  type Paints,
} from './graphics'

export class Dessert {
  private flames: T.Mesh[] = []
  private rain: T.InstancedMesh
  private flicker: T.PointLight
  private transform = new T.Object3D()

  constructor(scene: T.Scene, p: Paints) {
    const stand = group(scene)
    drum(stand, p.steel, 1.48, 0.17, 0, 0.078)
    drum(stand, p.white, 1.338, 1.08, 0, 0.64, 0, 0.82)
    drum(stand, p.edge, 1.01, 0.128, 0, 1.165, 0, 1.15)
    drum(stand, p.gray, 1.19, 0.08, 0, 1.255, 0, 1.25)
    ring(stand, p.blue, 1.06, 0.018, 0, 1.147, 0).rotation.x = PI / 2
    drum(stand, p.white, 1.02, 0.063, 0, 1.33, 0, 1.09, 60)
    const ganache = paint(0x471c0b, 34, 0x1e1210)
    const cake = paint(0x682e16, 10, 0x101010)
    const fruit = paint(0xac1019, 52, 0x4c3328)
    const cream = paint(0xffe6c7, 20, 0x101010)
    drum(stand, cake, 0.873, 0.729, 0, 1.722, 0, 0.863, 56)
    for (let j = 0; j < 2; j++) drum(stand, cream, 0.876, 0.072, 0, 1.56 + 0.27 * j, 0, 0.876, 56)
    drum(stand, ganache, 0.883, 0.131, 0, 2.086, 0, 0.871, 56)
    for (let i = 0; i < 34; i++) {
      const a = (i * TAU) / 34
      orb(stand, ganache, 0.087, Math.sin(a) * 0.813, 2.013, Math.cos(a) * 0.813).scale.y =
        1 + Math.sin(i * 1.21) * 0.67
      orb(stand, cream, 0.091, Math.sin(a) * 0.865, 1.386, Math.cos(a) * 0.865)
    }
    const candle = solid(0xffac35)
    const light = haze(0xff9118, 0.42)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        x = Math.sin(a),
        z = Math.cos(a)
      const swirl = group(stand, x * 0.7, 2.154, z * 0.7)
      drum(swirl, cream, 0.128, 0.13, 0, 0.065, 0, 0.055, 12)
      for (let j = 0; j < 5; j++)
        orb(swirl, cream, 0.063, Math.sin(j * 1.257) * 0.076, 0.049, Math.cos(j * 1.257) * 0.076).scale.y = 1.22
      orb(swirl, fruit, 0.073, 0, 0.149, 0)
      if (i % 2 === 0) continue
      const wax = group(stand, x * 0.436, 2.196, z * 0.436)
      drum(wax, p.white, 0.035, 0.32, 0, 0.124)
      for (let m = 0; m < 4; m++) drum(wax, i % 4 === 1 ? p.orange : p.blue, 0.036, 0.037, 0, m * 0.08)
      drum(wax, p.black, 0.008, 0.07, 0, 0.298)
      const fire = orb(scene, candle, 0.037, x * 0.436, 2.586, z * 0.436)
      this.flames.push(fire)
      billboard(scene, light, 0.42, x * 0.436, 2.586, z * 0.436)
    }
    this.flicker = new T.PointLight(0xff8038, 1.7, 4)
    this.flicker.position.set(0, 2.78, 0)
    scene.add(this.flicker)
    const words = ink(1360, 480, (c) => {
      c.fillStyle = '#13191f'
      c.fillRect(0, 0, 1360, 480)
      c.textAlign = 'center'
      c.fillStyle = '#ff922e'
      c.font = '600 46px Barlow, sans-serif'
      c.fillText('YB LABS    /    ALL TESTS PASSED', 680, 127)
      c.fillStyle = '#ecf2f4'
      c.font = '700 154px "Barlow Condensed", sans-serif'
      c.fillText('THE CAKE IS REAL', 680, 318)
      c.fillStyle = '#ff922e'
      c.fillRect(500, 382, 360, 9)
    })
    plate(stand, words, 13, 4.58, 0, 5.55, -10.34)
    for (const dir of [-1, 1]) {
      box(stand, p.white, 0.22, 4.58, 0.18, 6.6 * dir, 5.55, -10.35)
      box(stand, p.amber, 0.081, 4.25, 0.05, 6.6 * dir, 5.55, -10.221)
    }
    batch(stand)
    const g = new T.PlaneGeometry(0.053, 0.092)
    this.rain = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), 248)
    this.rain.frustumCulled = false
    for (let i = 0; i < this.rain.count; i++)
      this.rain.setColorAt(i, new T.Color([0x64c6ff, 0xff8531, 0xffffff, 0xff445c, 0xffce67][i % 5]))
    scene.add(this.rain)
  }

  update(t: number) {
    for (let i = 0; i < this.flames.length; i++) {
      this.flames[i].scale.y = 1.9 + 0.32 * Math.sin(i + t * 13)
      this.flames[i].rotation.z = 0.22 * Math.cos(t * 17 + i)
    }
    this.flicker.intensity = 1.8 + 0.23 * Math.sin(t * 24)
    const obj = this.transform
    for (let i = 0; i < this.rain.count; i++) {
      obj.position.set(
        Math.sin(i * 37) * 7 + Math.cos(t * 1.43 + i) * 0.7,
        9 - ((t * 1.27 + i * 36.72) % 9),
        Math.cos(i * 15) * 7 - 1,
      )
      obj.rotation.set(t * 2 + i, t * 1.3 + i * 3, i + t * 2.44)
      obj.updateMatrix()
      this.rain.setMatrixAt(i, obj.matrix)
    }
    this.rain.instanceMatrix.needsUpdate = true
  }
}
