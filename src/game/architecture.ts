import * as T from 'three'
import {
  PI,
  batch,
  box,
  draw,
  drum,
  group,
  haze,
  ink,
  link,
  mesh,
  plate,
  solid,
  wire,
  type Maps,
  type Paints,
} from './graphics'
import { BACK, DOWN, FRONT, H, LEFT, RIGHT, UP, V, X, Z, type Layout } from './layout'
import { number } from '../content'
import { Infrastructure } from './infrastructure'

function signMaterial(id: number) {
  return ink(768, 512, (ctx) => {
    ctx.fillStyle = '#131a20'
    ctx.textAlign = 'center'
    ctx.font = '700 493px "Barlow Condensed",sans-serif'
    ctx.fillText(number(id + 1), 300, 415)
    ctx.fillRect(124, 447, 346, 12)
    ctx.fillRect(532, 75, 109, 12)
    ctx.font = '600 33px "Barlow",sans-serif'
    ctx.fillText('YB LABS', 592, 125)
    ctx.font = '500 22px "IBM Plex Mono",monospace'
    ctx.fillText('CHAMBER', 590, 157)
    ctx.strokeStyle = '#12161a'
    ctx.lineWidth = 26
    ctx.beginPath()
    ctx.moveTo(513, 353)
    ctx.lineTo(668, 353)
    ctx.moveTo(596, 273)
    ctx.lineTo(674, 353)
    ctx.lineTo(596, 433)
    ctx.stroke()
  })
}

export function targetMark(ctx: CanvasRenderingContext2D) {
  ctx.translate(128, 128)
  ctx.strokeStyle = '#182029'
  ctx.lineWidth = 9
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.arc(0, 0, 88, 0.12, PI / 2 - 0.12)
    ctx.stroke()
    ctx.fillStyle = '#12191e'
    ctx.fillRect(65, -4, 62, 8)
    ctx.rotate(PI / 2)
  }
  ctx.beginPath()
  ctx.arc(0, 0, 27, 0, PI * 2)
  ctx.stroke()
  ctx.fillRect(-6, -6, 12, 12)
}

function theGlass(
  parent: T.Group,
  p: Paints,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
) {
  const frame = group(parent, x, y, z)
  frame.rotation.y = angle
  box(frame, p.black, w + 0.6, h + 0.6, 0.24, 0, 0, 0.1)
  const pano = draw(1024, 256, (c) => {
    const wall = c.createLinearGradient(0, 0, 0, 256)
    wall.addColorStop(0, '#0c1116')
    wall.addColorStop(0.48, '#7592a1')
    wall.addColorStop(0.75, '#394651')
    wall.addColorStop(1, '#131c24')
    c.fillStyle = wall
    c.fillRect(0, 0, 1024, 256)
    c.strokeStyle = '#374853'
    c.lineWidth = 2
    for (let i = 0; i < 9; i++) {
      const x = 128 * i
      c.strokeRect(x, 57, 128, 136)
      c.beginPath()
      c.moveTo(x, 57)
      c.lineTo(x + (x - 512) * 0.36, -6)
      c.stroke()
      if (i % 2 === 1) {
        c.shadowBlur = 16
        c.shadowColor = '#c1f2ff'
        c.fillStyle = '#dffaff'
        c.fillRect(x - 64, 24, 161, 11)
        c.shadowBlur = 0
      }
      c.fillStyle = '#1c2930'
      c.fillRect(x + 18, 145, 82, 49)
      c.fillRect(x + 57, 193, 5, 14)
      c.fillStyle = '#0f1a21'
      c.fillRect(x + 23, 149, 72, 39)
      c.fillRect(x + 49, 204, 21, 5)
      c.fillStyle = '#4b92a9'
      for (let j = 0; j < 6; j++) c.fillRect(x + 27, 154 + j * 4, 16 + ((j * i * 17) % 37), 1.3)
    }
    c.fillStyle = '#0d131d'
    c.fillRect(0, 207, 1024, 6)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#17222c'
      c.fillRect(244 * i + 119, 182, 63, 74)
      c.fillStyle = '#a8d4f3'
      c.fillRect(i * 264 + 25, 70, 13, 133)
    }
    c.fillStyle = '#aec6d719'
    c.beginPath()
    c.moveTo(230, 0)
    c.lineTo(710, 0)
    c.lineTo(555, 256)
    c.lineTo(75, 256)
    c.fill()
    c.fillStyle = '#07171d77'
    for (let i = 3; i < 256; i += 6) c.fillRect(0, i, 1024, 2)
  })
  plate(frame, new T.MeshBasicMaterial({ map: pano }), w, h, 0, 0, 0.23)
  for (let i = 0; i <= 4; i++) box(frame, p.edge, 0.072, h, 0.16, w * (i / 4 - 0.5), 0, 0.29)
  for (const sign of [-1, 1]) {
    box(frame, p.gray, w + 0.48, 0.14, 0.53, 0, sign * (h / 2 + 0.09), 0.23)
    box(frame, p.gray, 0.13, h, 0.5, (w / 2 + 0.07) * sign, 0, 0.23)
  }
  box(frame, p.lamp, w * 0.86, 0.057, 0.12, 0, -h / 2 - 0.22, 0.28)
}

// Bake cavity occlusion and pools of light into a subdivided surface. The cost
// stays independent of the number of ceiling fixtures and virtual cameras.
export class Architecture {
  readonly gatePositions = [V(0, -60), V(0, -60)]
  private dust: T.Points
  private lamps: T.MeshBasicMaterial
  private machinery: Infrastructure

  constructor(scene: T.Scene, layout: Layout, maps: Maps, p: Paints) {
    scene.background = new T.Color(0x627581)
    scene.fog = new T.FogExp2(0x94aaba, 0.013)
    const root = group(scene)
    const trim = group(root)
    const { index, gallery, gap, panels, solids } = layout
    const dustColor = new T.Color(0xe2f1ff)
    const materials = new Map<T.Texture, T.ShaderMaterial>()
    function architecture(tex: T.Texture, gates: T.Vector3[]) {
      const mat = new T.ShaderMaterial({
        uniforms: { tiles: { value: tex }, aperture: { value: gates }, floorPlane: { value: tex === maps.floor } },
        vertexShader: `attribute vec3 color;
          uniform vec3 aperture[2]; uniform bool floorPlane;
          varying vec2 st; varying vec3 light; varying vec3 glow;
          void main() {
            vec3 point = (modelMatrix * vec4(position,1.)).xyz;
            st = uv; light = color; glow=vec3(0.);
            gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
            vec3 eye = normalize(point - cameraPosition);
            vec3 refl = reflect(eye, vec3(0.,1.,0.));
            if (floorPlane) {
              vec2 spot = (point + refl * ((10. - point.y)/max(refl.y, .08))).xz;
              float sheen = pow(1. - abs(eye.y), 2.);
              vec2 off = abs(spot-vec2(2.2, -2.4));
              float sky = exp(-0.23 * length(max(vec2(0.),off - vec2(2.,2.))));
              light += vec3(.75,.91,1.) * (sky * .45 + .27 * sheen);
            }
            for(int i = 0; i < 2; i++) {
              vec3 ray = aperture[i] - point;
              vec3 tint = i == 0 ? vec3(.0,.34,1.) : vec3(1.,.25,.005);
              float spill = exp(-.47*dot(ray,ray));
              if (floorPlane && point.y < aperture[i].y + 0.2) {
                float power = max(dot(normalize(ray),refl),0.0);
                spill += pow(power,24.) * min(1.,5.0/(length(ray)+.1)) * .43;
              }
              glow += tint * spill * .96;
            }
            glow += vec3(.29,.36,.49) * min(.14,length(point-cameraPosition)*.002);
          }`,
        fragmentShader: `uniform sampler2D tiles;
          varying vec2 st; varying vec3 light; varying vec3 glow;
          void main() {
            vec3 tile = texture2D(tiles, st).rgb;
            gl_FragColor = vec4(light * tile + glow,1.);
            #include <colorspace_fragment>
          }`,
      })
      materials.set(tex, mat)
      return mat
    }
    const occluders = solids.filter((s) => s.kind === 'post' || s.kind === 'pier')
    const surface = (
      tex: T.Texture,
      width: number,
      height: number,
      pos: T.Vector3,
      normal: T.Vector3,
      scale: number,
      gain = 1,
    ) => {
      const density = tex === maps.steel ? 0.96 : tex === maps.floor ? 2.22 : 1.78
      const geo = new T.PlaneGeometry(
        width,
        height,
        Math.ceil(width * density) + 1,
        Math.ceil(height * density) + 1,
      )
      const rot = new T.Quaternion().setFromUnitVectors(FRONT, normal)
      if (normal === BACK) rot.setFromAxisAngle(UP, PI)
      geo.applyQuaternion(rot)
      geo.translate(pos.x, pos.y, pos.z)
      const { position, uv } = geo.attributes
      const nx = Math.max(1, Math.round(width / scale)),
        ny = Math.max(1, Math.round(height / scale))
      const colors = new Float32Array(position.count * 3)
      const v = V()
      for (let j = 0; j < position.count; j++) {
        const a = uv.getX(j),
          b = uv.getY(j)
        uv.setXY(j, a * nx, b * ny)
        v.fromBufferAttribute(position, j)
        const { x, y, z } = v
        const corner = Math.min(Math.min(a, 1 - a) * width, Math.min(b, 1 - b) * height)
        const ao = 0.62 + 0.38 * (1 - Math.exp(-corner * 4.7))
        const lightwell = Math.exp(-0.021 * ((x - 2 - (10 - y) * -0.4) ** 2 + (z + 2.35) ** 2))
        const bars = Math.exp(-0.57 * (Math.abs(x) - 7.35) ** 2)
        const pools = 0.61 + 0.13 * Math.cos(z * 1.2) + 0.25 * bars + 0.35 * lightwell
        let light =
          gain *
          ao *
          (normal.y === 1 ? pools + 0.17 : 0.88 + 0.07 * Math.cos(x * 1.2) + 0.19 * bars + 0.1 * Math.sin(y * 1.9))
        if (normal.y === 1) {
          for (const obj of occluders) {
            const distance = obj.bounds.distanceToPoint(v)
            light *= 1 - 0.53 * Math.exp(-1.73 * distance)
            const off = obj.bounds.distanceToPoint(v.set(x + 0.67, y, z - 0.4))
            light *= 1 - 0.31 * Math.exp(-off)
            v.set(x, y, z)
          }
        } else if (normal.y === 0) {
          const ground = gap && z <= gap[0] + 0.04 ? gallery : 0
          light *=
            y < ground ? Math.max(0.028, 0.63 - (ground - y) * 0.13) : 1 - 0.5 * Math.exp(-3.25 * (y - ground))
        }
        if (normal.y === 1 && z < 0 && x < 3 && x > -6) {
          const stripe = Math.min(1, (x + 6) * 3, (3 - x) * 3, -z * 3)
          light += (0.15 + 0.08 * Math.tanh(3 * Math.sin(3.15 * x + z * 0.55))) * stripe
        }
        colors[j * 3] = light * 0.87
        colors[j * 3 + 1] = light * 0.98
        colors[j * 3 + 2] = light * 1.085
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      mesh(root, geo, materials.get(tex) || architecture(tex, this.gatePositions))
    }

    for (const s of solids) {
      const { x, y, z } = s.center
      const { x: w, y: h, z: d } = s.size
      if (s.kind === 'slab') {
        const top = y + h / 2
        surface(maps.floor, w, d, V(x, top, z), UP, 1.42)
        if (gap) {
          const sign = z < 0 ? 1 : -1
          const edge = z + (sign * d) / 2
          surface(maps.steel, w, h, V(0, y, edge), sign === 1 ? FRONT : BACK, 1.4)
          box(trim, p.edge, w, 0.2, 0.19, 0, top - 0.094, edge)
          box(trim, p.black, w, 0.01, 0.215, 0, top + 0.006, edge - sign * 0.26)
          for (let i = 0; i < 50; i++) {
            const xx = -9.8 + i * 0.4
            box(trim, p.orange, 0.16, 0.01, 0.21, xx, top + 0.014, edge - sign * 0.26).rotation.y = -0.44
            if (i % 5 === 0) box(trim, p.amber, 0.41, 0.057, 0.032, xx, top - 0.37, edge + 0.022 * sign)
          }
          for (let i = -9; i <= 9; i += 2) box(trim, p.edge, 0.22, h - 0.5, 0.19, i, y - 0.25, edge)
        }
      } else if (s.kind === 'pier') {
        const top = y + h / 2
        surface(maps.steel, w, h, V(x, y, z + d / 2), FRONT, 1.35)
        surface(maps.steel, w, h, V(x, y, z - d / 2), BACK, 1.35)
        surface(maps.steel, d, h, V(x + w / 2, y, z), RIGHT, 1.35)
        surface(maps.steel, d, h, V(x - w / 2, y, z), LEFT, 1.35)
        surface(maps.steel, w, d, V(x, top, z), UP, 1.35)
        for (const dir of [-1, 1]) {
          box(trim, p.steel, 0.11, top, d + 0.08, x + dir * (w / 2 - 0.03), top / 2, z)
          box(trim, p.lamp, 0.06, 3.85, 0.08, x + dir * (w / 2 - 0.03), 2.12, z + d / 2 + 0.028)
          box(trim, p.edge, 0.27, H - top, 0.44, x + dir * (w / 2 - 0.5), (top + H) / 2, z)
        }
        box(trim, p.gray, w, 0.11, d + 0.12, x, 4.27, z)
        for (let i = 0; i < 12; i++) box(trim, p.black, w - 0.56, 0.041, 0.05, x, 4.51 + 0.158 * i, z + d / 2)
      }
    }
    if (gap) {
      plate(trim, p.shade, 22, 24, 0, -6.5, 0).rotation.x = -PI / 2
      for (const side of [-1, 1]) {
        link(trim, p.steel, 0.25, V(-10, -3.4, gap[0] + 2 * side), V(10, -3.4, gap[0] + 2 * side))
      }
    }
    for (const dir of [-1, 1]) {
      surface(
        maps.steel,
        2 * Z,
        H + (gap ? 6 : 0),
        V(X * dir, gap ? 2 : H / 2, 0),
        dir < 0 ? RIGHT : LEFT,
        1.32,
        0.75,
      )
      surface(maps.steel, 2 * X, H, V(0, 5, Z * dir), dir < 0 ? FRONT : BACK, 1.33, 0.66)
      for (const end of [-1, 1]) {
        const x = dir * (X - 0.39),
          z = end * (Z - 0.39)
        box(trim, p.edge, 0.67, H, 0.71, x, H / 2, z)
        box(trim, p.gray, 0.16, H, 0.16, x - dir * 0.326, H / 2, z - end * 0.33)
        box(trim, p.lamp, 0.074, 5.2, 0.042, x - dir * 0.14, 4.1, z - end * 0.36)
      }
      for (const z of [-9.7, 9.7]) {
        box(trim, p.black, 0.28, H, 0.42, dir * 9.89, 5, z)
        drum(trim, p.steel, 0.14, H, dir * 9.69, 5, z + 0.29)
      }
      const x = dir * (X - 0.015)
      surface(maps.panel, 20, 3.6, V(x, 6.4, 0), dir < 0 ? RIGHT : LEFT, 1.82, 0.53)
      box(trim, p.edge, 0.3, 0.2, 21, x - dir * 0.09, 4.5, 0)
      box(trim, p.gray, 0.12, 0.096, 21, x - dir * 0.24, 4.48, 0)
      box(trim, p.steel, 0.25, 0.22, 20, dir * 9.72, 8.17, 0)
      for (let k = -2; k <= 2; k++) {
        box(trim, p.lamp, 0.03, 0.052, 2.45, x - dir * 0.31, 4.48, k * 4.18)
      }
    }

    surface(maps.steel, 20, 22, V(0, H, 0), DOWN, 1.34)
    if (!layout.cake) {
      const top = 4.55 + gallery
      const size = Math.min(4.45, H - top)
      surface(maps.panel, 9.8, size, V(4.5, top + size / 2, -Z + 0.014), FRONT, 2.2, 0.91)
      if (index === 3 && gap) {
        const signBack = solid(0xdce1df)
        plate(trim, signBack, 4.87, 2.8, 0, 1.79, gap[0] + 0.132)
        plate(trim, signMaterial(index), 4.2, 2.79, 0, 1.79, gap[0] + 0.137)
      } else {
        const signH = Math.min(3.08, size * 0.92)
        plate(trim, signMaterial(index), signH * 1.5, signH, 4.55, top + size / 2, -Z + 0.049)
      }
      theGlass(trim, p, -5.08, Math.min(6.57 + gallery, 8.4), -Z, 8.2, 2.05, 0)
    }
    theGlass(trim, p, 6.05, 6.4, Z, 5.95, 2.27, PI)
    theGlass(trim, p, -X, 6.43, 1.5, 9.2, 2.65, PI / 2)
    theGlass(trim, p, X, 6.43, -4.05, 8.8, 2.5, -PI / 2)

    const marker = ink(256, 256, targetMark)
    for (const face of panels) {
      const { width, height, pos, normal, rotation } = face
      surface(maps.panel, width, height, pos, normal, 1.96, 1.11)
      const frame = group(trim)
      frame.quaternion.copy(rotation)
      frame.position.copy(pos)
      if (face.target) plate(frame, marker, 1.34, 1.34, 0, normal.y ? 0 : 1.52 - height / 2, 0.009)
      for (const dir of [-1, 1]) {
        box(frame, p.gray, 0.048, height, 0.05, (dir * width) / 2)
        box(frame, p.steel, width, 0.05, 0.05, 0, (dir * height) / 2)
        for (const side of [-1, 1]) {
          box(frame, p.edge, 0.32, 0.052, 0.02, dir * (width / 2 - 0.23), side * (height / 2 - 0.11), 0.004)
          box(frame, p.edge, 0.052, 0.3, 0.02, dir * (width / 2 - 0.1), side * (height / 2 - 0.24), 0.004)
        }
      }
    }
    const whiteLight = solid(0xe8f8ff)
    const skylight = ink(256, 256, (c) => {
      const grad = c.createLinearGradient(0, 0, 150, 250)
      grad.addColorStop(0, '#bdccd9')
      grad.addColorStop(0.65, '#ffffff')
      grad.addColorStop(1, '#e2edff')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = '#869baa40'
      for (let i = 0; i < 160; i++) c.fillRect(Math.random() * 255, Math.random() * 255, 1, 2)
    })
    plate(trim, skylight, 7.2, 6.2, 1.55, 9.978, -2.4).rotation.x = PI / 2
    for (let j = 0; j < 5; j++) {
      box(trim, p.edge, 0.082, 0.24, 6.35, -2.05 + 1.8 * j, 9.77, -2.4)
      box(trim, p.steel, 7.36, 0.28, 0.105, 1.55, 9.77, -5.5 + j * 1.55)
    }
    for (let i = -2; i <= 2; i++) {
      const z = i * 4.65 + 1.2
      box(trim, p.edge, 20, 0.32, 0.34, 0, 9.49, z)
      box(trim, p.steel, 20, 0.07, 0.43, 0, 9.31, z)
      for (const sign of [-1, 1]) {
        box(trim, p.black, 1.13, 0.23, 4.12, sign * 7.45, 9.21, z)
        for (let n = -1; n <= 1; n++) box(trim, whiteLight, 0.29, 0.15, 3.94, sign * 7.45 + n * 0.334, 9.11, z)
        if (i === 2) continue
        wire(
          trim,
          p.rubber,
          0.035,
          V(sign * 8.9, 9.55, z),
          V(sign * 8.72, 8.4 - i * 0.22, z + 1.2),
          V(sign * 8.93, 8.16 - i * 0.29, z + 2.8),
          V(sign * 8.9, 9.55, z + 4.65),
        )
      }
    }
    for (let i = 0; i < 5; i++)
      wire(
        trim,
        p.black,
        0.026,
        V(-9.8, 9.3, -9.9),
        V(-7, 7.85 - 0.21 * i, -9.24),
        V(-4, 8.55 - 0.1 * i, -9.52),
        V(-3, 9.64, -10.5),
      )

    const soft = haze(0xc4e4ff, 0.35)
    for (let j = -1; j <= 1; j++) {
      for (const dir of [-1, 1]) plate(trim, soft, 3.7, 8.4, dir * 7.45, 8.98, 1.15 + j * 4.65).rotation.x = PI / 2
    }
    const shaft = ink(256, 128, (c) => {
      const gradient = c.createLinearGradient(0, 0, 256, 0)
      gradient.addColorStop(0, '#ebf8ff00')
      gradient.addColorStop(0.28, '#ebf8ffb0')
      gradient.addColorStop(0.81, '#ebf8ff61')
      gradient.addColorStop(1, '#ebf8ff00')
      c.fillStyle = gradient
      c.fillRect(0, 0, 256, 128)
    })
    shaft.blending = T.AdditiveBlending
    shaft.opacity = 0.05
    shaft.side = T.DoubleSide
    for (let i = 0; i < 4; i++)
      plate(trim, shaft, 1.8 + i * 0.35, 12, -2.5 + i * 1.38, 5, -1.1 - i).rotation.z = -0.47
    this.lamps = whiteLight
    batch(trim)
    this.machinery = new Infrastructure(scene, layout, p)
    const positions = new Float32Array(300 * 3)
    for (let i = 0; i < 300; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18
      positions[i * 3 + 1] = Math.random() * 8.5
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20
    }
    const dust = new T.BufferGeometry()
    dust.setAttribute('position', new T.BufferAttribute(positions, 3))
    this.dust = new T.Points(
      dust,
      new T.PointsMaterial({ color: dustColor, size: 0.019, opacity: 0.45, transparent: true, depthWrite: false }),
    )
    root.add(this.dust)
    const hemi = new T.HemisphereLight(0xebf6ff, 0x827a72, 1.68)
    const sun = new T.DirectionalLight(0xf1f9ff, 2.14)
    sun.position.set(5, 10, 3)
    const rim = new T.DirectionalLight(0xbcdcff, 1.45)
    rim.position.set(-7, 4, -7)
    scene.add(hemi, sun, rim)
  }

  update(t: number, a?: T.Vector3, b?: T.Vector3) {
    this.machinery.update(t)
    this.dust.position.set(Math.sin(t * 0.19) * 0.4, Math.sin(t * 0.28) * 0.45, Math.cos(t * 0.12) * 0.55)
    this.lamps.color.setScalar(0.92 + 0.06 * Math.sin(t * 6))
    if (a) this.gatePositions[0].copy(a)
    else this.gatePositions[0].y = -60
    if (b) this.gatePositions[1].copy(b)
    else this.gatePositions[1].y = -60
  }
}
