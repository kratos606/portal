import * as T from 'three'
import {
  PI,
  batch,
  box,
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
    ctx.fillStyle = '#e4edf3'
    ctx.textAlign = 'center'
    ctx.font = '700 460px "Barlow Condensed",sans-serif'
    ctx.fillText(number(id + 1), 296, 400)
    ctx.fillStyle = '#ff982e'
    ctx.fillRect(122, 434, 348, 14)
    ctx.fillStyle = '#5ee6ff'
    ctx.fillRect(532, 75, 114, 10)
    ctx.fillStyle = '#d4e2ec'
    ctx.font = '600 34px "Barlow",sans-serif'
    ctx.fillText('YB LABS', 590, 128)
    ctx.font = '500 22px "IBM Plex Mono",monospace'
    ctx.fillStyle = '#8fa4b3'
    ctx.fillText('CHAMBER', 590, 160)
    ctx.strokeStyle = '#e4edf3'
    ctx.lineWidth = 24
    ctx.beginPath()
    ctx.moveTo(513, 348)
    ctx.lineTo(668, 348)
    ctx.moveTo(596, 268)
    ctx.lineTo(674, 348)
    ctx.lineTo(596, 428)
    ctx.stroke()
  })
}

// Bake cavity occlusion and pools of light into a subdivided surface, enhanced with
// tangent-space normal maps for crisp panel bevels, rivets, and brushed steel relief.
export class Architecture {
  readonly gatePositions = [V(0, -60), V(0, -60)]
  readonly gateNormals = [V(0, 1, 0), V(0, 1, 0)]
  private lamps: T.MeshBasicMaterial
  private machinery: Infrastructure

  constructor(scene: T.Scene, layout: Layout, maps: Maps, p: Paints) {
    scene.background = new T.Color(0x627581)
    scene.fog = new T.FogExp2(0x94aaba, 0.013)
    const root = group(scene)
    const trim = group(root)
    const { index, gallery, gap, panels, solids, entry, exit, cake } = layout
    const materials = new Map<T.Texture, T.ShaderMaterial>()
    const normalFor = (tex: T.Texture) =>
      tex === maps.panel ? maps.panelNormal : tex === maps.steel ? maps.steelNormal : maps.floorNormal
    const gatePositions = this.gatePositions
    const gateNormals = this.gateNormals
    function architecture(tex: T.Texture) {
      const mat = new T.ShaderMaterial({
        uniforms: {
          tiles: { value: tex },
          normalMap: { value: normalFor(tex) },
          aperture: { value: gatePositions },
          apertureNormal: { value: gateNormals },
          floorPlane: { value: tex === maps.floor },
          steelSurface: { value: tex === maps.steel },
        },
        vertexShader: `attribute vec3 color;
          uniform vec3 aperture[2];
          uniform vec3 apertureNormal[2];
          uniform bool floorPlane;
          varying vec2 st; varying vec3 light; varying vec3 glow;
          void main() {
            vec3 point = (modelMatrix * vec4(position,1.)).xyz;
            vec3 worldNorm = normalize((modelMatrix * vec4(normal,0.)).xyz);
            st = uv; light = color; glow=vec3(0.);
            gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
            vec3 eye = normalize(point - cameraPosition);
            vec3 refl = reflect(eye, vec3(0.,1.,0.));
            if (floorPlane) {
              vec2 spot = (point + refl * ((10. - point.y)/max(refl.y, .08))).xz;
              float sheen = pow(1. - abs(eye.y), 2.);
              vec2 off = abs(spot);
              float sky = exp(-0.23 * length(max(vec2(0.),off - vec2(2.,2.))));
              light += vec3(.75,.91,1.) * (sky * .42 + .24 * sheen);
            }
            for(int i = 0; i < 2; i++) {
              vec3 ray = aperture[i] - point;
              float dist2 = dot(ray, ray);
              // Only spill portal glow onto surfaces IN FRONT of the portal plane and facing it (no bleed through piers/walls!)
              float inFront = smoothstep(-0.02, 0.25, dot(point - aperture[i], apertureNormal[i]));
              float facing = smoothstep(0.0, 0.25, dot(worldNorm, normalize(ray + vec3(1e-5))));
              float coplanar = 1.0 - smoothstep(0.05, 0.35, abs(dot(point - aperture[i], apertureNormal[i])));
              float sameSide = step(0.5, dot(worldNorm, apertureNormal[i]));
              float visible = max(inFront * facing, coplanar * sameSide);
              vec3 tint = i == 0 ? vec3(.0,.34,1.) : vec3(1.,.25,.005);
              float spill = exp(-.47 * dist2) * visible;
              if (floorPlane && point.y < aperture[i].y + 0.2 && inFront > 0.01) {
                float power = max(dot(normalize(ray),refl),0.0);
                spill += pow(power,24.) * min(1.,5.0/(length(ray)+.1)) * .43 * inFront;
              }
              glow += tint * spill * .96;
            }
            glow += vec3(.29,.36,.49) * min(.14,length(point-cameraPosition)*.002);
          }`,
        fragmentShader: `uniform sampler2D tiles;
          uniform sampler2D normalMap;
          uniform bool steelSurface;
          varying vec2 st; varying vec3 light; varying vec3 glow;
          void main() {
            vec3 tile = texture2D(tiles, st).rgb;
            vec3 n = normalize(texture2D(normalMap, st).xyz * 2.0 - 1.0);
            vec3 keyDir = normalize(vec3(0.28, 0.48, 0.83));
            float ndl = clamp(dot(n, keyDir), 0.0, 1.0);
            float relief = mix(0.86, 1.14, ndl);
            vec3 halfVec = normalize(keyDir + vec3(0.0, 0.0, 1.0));
            float spec = pow(max(dot(n, halfVec), 0.0), steelSurface ? 28.0 : 18.0) * (steelSurface ? 0.14 : 0.05);
            gl_FragColor = vec4(light * tile * relief + vec3(spec) * light + glow, 1.);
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
      if (width <= 0.01 || height <= 0.01) return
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
      const nx = Math.max(1, Math.round(width / (scale * 1.9))),
        ny = Math.max(1, Math.round(height / (scale * 1.9)))
      const colors = new Float32Array(position.count * 3)
      const v = V()
      for (let j = 0; j < position.count; j++) {
        const a = uv.getX(j),
          b = uv.getY(j)
        uv.setXY(j, a * nx, b * ny)
        v.fromBufferAttribute(position, j)
        const { x, y, z } = v
        const corner = Math.min(Math.min(a, 1 - a) * width, Math.min(b, 1 - b) * height)
        const ao = 0.68 + 0.32 * (1 - Math.exp(-corner * 4.7))
        const lightwell = Math.exp(-0.021 * ((x - (10 - y) * -0.25) ** 2 + z ** 2))
        const bars = Math.exp(-0.57 * (Math.abs(x) - 7.35) ** 2)
        const pools = 0.64 + 0.12 * Math.cos(z * 1.2) + 0.24 * bars + 0.34 * lightwell
        let light =
          gain *
          ao *
          (normal.y === 1 ? pools + 0.16 : 0.9 + 0.06 * Math.cos(x * 1.2) + 0.18 * bars + 0.09 * Math.sin(y * 1.9))
        if (normal.y === 1) {
          for (const obj of occluders) {
            const distance = obj.bounds.distanceToPoint(v)
            light *= 1 - 0.5 * Math.exp(-1.73 * distance)
            const off = obj.bounds.distanceToPoint(v.set(x + 0.67, y, z - 0.4))
            light *= 1 - 0.28 * Math.exp(-off)
            v.set(x, y, z)
          }
        } else if (normal.y === 0) {
          const ground = gap && z <= gap[0] + 0.04 ? gallery : 0
          light *=
            y < ground ? Math.max(0.04, 0.65 - (ground - y) * 0.13) : 1 - 0.42 * Math.exp(-3.25 * (y - ground))
        }
        if (normal.y === 1 && z < 0 && x < 3 && x > -6) {
          const stripe = Math.min(1, (x + 6) * 3, (3 - x) * 3, -z * 3)
          light += (0.14 + 0.07 * Math.tanh(3 * Math.sin(3.15 * x + z * 0.55))) * stripe
        }
        colors[j * 3] = light * 0.89
        colors[j * 3 + 1] = light * 0.98
        colors[j * 3 + 2] = light * 1.07
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      mesh(root, geo, materials.get(tex) || architecture(tex))
    }

    const splitZWall = (door: T.Vector3, wallZ: number, normal: T.Vector3) => {
      const doorHalfW = 1.65
      const doorBot = door.y
      const doorTop = door.y + 3.15
      const leftW = door.x - doorHalfW - -X
      const rightW = X - (door.x + doorHalfW)
      surface(maps.steel, leftW, H, V(-X + leftW / 2, H / 2, wallZ), normal, 1.33, 0.72)
      surface(maps.steel, rightW, H, V(door.x + doorHalfW + rightW / 2, H / 2, wallZ), normal, 1.33, 0.72)
      surface(maps.steel, doorHalfW * 2, H - doorTop, V(door.x, (doorTop + H) / 2, wallZ), normal, 1.33, 0.72)
      if (doorBot > 0) {
        surface(maps.steel, doorHalfW * 2, doorBot, V(door.x, doorBot / 2, wallZ), normal, 1.33, 0.72)
      }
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
          surface(maps.steel, w, h, V(0, y, edge), sign === 1 ? FRONT : BACK, 1.4, 0.75)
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
        surface(maps.steel, w, h, V(x, y, z + d / 2), FRONT, 1.35, 0.75)
        surface(maps.steel, w, h, V(x, y, z - d / 2), BACK, 1.35, 0.75)
        surface(maps.steel, d, h, V(x + w / 2, y, z), RIGHT, 1.35, 0.75)
        surface(maps.steel, d, h, V(x - w / 2, y, z), LEFT, 1.35, 0.75)
        surface(maps.steel, w, d, V(x, top, z), UP, 1.35, 0.75)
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
        0.78,
      )
      if (dir < 0) {
        if (!cake) splitZWall(exit, -Z, FRONT)
        else surface(maps.steel, 2 * X, H, V(0, 5, -Z), FRONT, 1.33, 0.72)
      } else {
        splitZWall(entry, Z, BACK)
      }
    }

    surface(maps.steel, 20, 22, V(0, H, 0), DOWN, 1.34, 0.75)
    if (!cake) {
      const top = 4.55 + gallery
      const size = Math.min(4.45, H - top)
      if (index === 3 && gap) {
        const signBack = solid(0x1b2228)
        plate(trim, signBack, 4.87, 2.8, 0, 1.79, gap[0] + 0.132)
        plate(trim, signMaterial(index), 4.2, 2.79, 0, 1.79, gap[0] + 0.137)
      } else {
        // Mount chamber number directly on the dark non-portalable steel wall (no white panel backing)
        const signH = Math.min(3.08, size * 0.92)
        plate(trim, signMaterial(index), signH * 1.5, signH, 4.55, top + size / 2, -Z + 0.049)
      }
    }

    // Portalable white panels — clean architectural concrete with zero target/hint crosshairs
    for (const face of panels) {
      const { width, height, pos, normal, rotation } = face
      surface(maps.panel, width, height, pos, normal, 1.96, 1.06)
      const frame = group(trim)
      frame.quaternion.copy(rotation)
      frame.position.copy(pos)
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
    // Centered ceiling skylight (x = 0, z = 0) with zero beams/poles underneath it
    const skyW = 6.0
    const skyD = 3.8
    plate(trim, skylight, skyW, skyD, 0, 9.978, 0).rotation.x = PI / 2
    for (let j = 0; j < 5; j++) {
      box(trim, p.edge, 0.082, 0.22, skyD + 0.15, -skyW / 2 + (skyW / 4) * j, 9.8, 0)
      box(trim, p.steel, skyW + 0.16, 0.24, 0.1, 0, 9.8, -skyD / 2 + (skyD / 4) * j)
    }

    // Collect ceiling portalable panels so no beam/pole ever crosses under a portalable area or the skylight
    const ceilPanels = panels.filter((face) => face.normal.y < -0.5)
    const beamBlocked = (bz: number) => {
      if (Math.abs(bz) < skyD / 2 + 0.45) return true
      for (const face of ceilPanels) {
        if (Math.abs(bz - face.pos.z) < face.height / 2 + 0.45) return true
      }
      return false
    }

    // Compute ceiling light count & size strictly from room interior length (2 * Z) so NONE penetrate walls
    const wallMargin = 1.2
    const usableSpan = 2 * Z - 2 * wallMargin
    const lightCount = 4
    const lightStep = usableSpan / lightCount
    const fixtureLen = Math.min(3.56, lightStep - 1.2)
    const lampLen = fixtureLen - 0.18
    const lightZs: number[] = []
    for (let i = 0; i < lightCount; i++) {
      lightZs.push(-Z + wallMargin + lightStep * (i + 0.5))
    }

    // Place outer structural ceiling beams only where clear of skylight & ceiling portalable panels
    for (const bz of [lightZs[0], lightZs[lightZs.length - 1]]) {
      if (!beamBlocked(bz)) {
        box(trim, p.edge, 2 * X - 0.1, 0.32, 0.34, 0, 9.49, bz)
        box(trim, p.steel, 2 * X - 0.1, 0.07, 0.43, 0, 9.31, bz)
      }
    }

    for (let i = 0; i < lightZs.length; i++) {
      const z = lightZs[i]
      for (const sign of [-1, 1]) {
        box(trim, p.black, 1.13, 0.23, fixtureLen, sign * 7.45, 9.21, z)
        box(trim, whiteLight, 0.96, 0.12, lampLen, sign * 7.45, 9.12, z)
        if (i === lightZs.length - 1) continue
        const nextZ = lightZs[i + 1]
        wire(
          trim,
          p.rubber,
          0.035,
          V(sign * 8.9, 9.55, z),
          V(sign * 8.72, 8.4 - i * 0.18, z + lightStep * 0.28),
          V(sign * 8.93, 8.16 - i * 0.22, z + lightStep * 0.65),
          V(sign * 8.9, 9.55, nextZ),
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
    for (const z of lightZs) {
      for (const dir of [-1, 1]) plate(trim, soft, 3.4, fixtureLen + 1.4, dir * 7.45, 8.98, z).rotation.x = PI / 2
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
    const hemi = new T.HemisphereLight(0xebf6ff, 0x827a72, 1.68)
    const sun = new T.DirectionalLight(0xf1f9ff, 2.14)
    sun.position.set(5, 10, 3)
    const rim = new T.DirectionalLight(0xbcdcff, 1.45)
    rim.position.set(-7, 4, -7)
    scene.add(hemi, sun, rim)
  }

  update(t: number, a?: T.Vector3, b?: T.Vector3, aNorm?: T.Vector3, bNorm?: T.Vector3) {
    this.machinery.update(t)
    this.lamps.color.setScalar(0.92 + 0.06 * Math.sin(t * 6))
    if (a) {
      this.gatePositions[0].copy(a)
      if (aNorm) this.gateNormals[0].copy(aNorm)
    } else {
      this.gatePositions[0].y = -60
    }
    if (b) {
      this.gatePositions[1].copy(b)
      if (bNorm) this.gateNormals[1].copy(bNorm)
    } else {
      this.gatePositions[1].y = -60
    }
  }
}
