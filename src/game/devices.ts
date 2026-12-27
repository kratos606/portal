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
import { tabs, chambers, number, contact, projects, experience, skills } from '../content'

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(' ')
  let line = ''
  let cy = y
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy)
      line = word
      cy += lineH
    } else {
      line = test
    }
  }
  if (line) {
    ctx.fillText(line, x, cy)
    cy += lineH
  }
  return cy
}

interface DocBlock {
  kind: 'h1' | 'h2' | 'section' | 'body' | 'kv' | 'card' | 'divider'
  title?: string
  right?: string
  body?: string
  bullets?: string[]
  key?: string
  value?: string
}

function measureWrapped(ctx: CanvasRenderingContext2D, text: string, maxW: number, lineH: number): number {
  const words = text.split(' ')
  let line = ''
  let lines = 0
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxW && line) {
      lines++
      line = word
    } else {
      line = test
    }
  }
  if (line) lines++
  return lines * lineH
}

class TerminalScreen {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly tex: T.CanvasTexture
  private open = false
  private scrollY = 0
  private maxScroll = 0
  private readonly blocks: DocBlock[]

  constructor(
    scene: T.Scene,
    p: Paints,
    private readonly layout: Layout,
  ) {
    this.blocks = this.buildDocument(layout.index)

    const { x, z } = layout.terminal
    const station = group(scene, x, 0, z)
    station.rotation.y = Math.atan2(-x, layout.spawn.z - z)

    const body = group(station)
    box(body, p.edge, 1.48, 0.16, 0.89, 0, 0.08, 0, 0.064)
    box(body, p.gray, 0.84, 1.23, 0.49, 0, 0.7, 0, 0.04)
    box(body, p.rubber, 0.65, 0.54, 0.43, 0, 0.396, 0.086)
    box(body, p.white, 1.62, 1.96, 0.398, 0, 1.54, 0, 0.06)
    box(body, p.black, 1.48, 1.58, 0.171, 0, 1.615, 0.183, 0.04)
    box(body, p.amber, 0.74, 0.038, 0.04, 0, 0.749, 0.203)
    batch(body)

    this.canvas = document.createElement('canvas')
    this.canvas.width = 1024
    this.canvas.height = 1088
    this.ctx = this.canvas.getContext('2d')!
    this.tex = new T.CanvasTexture(this.canvas)
    this.tex.colorSpace = T.SRGBColorSpace
    this.tex.anisotropy = 8

    const mat = new T.MeshBasicMaterial({ map: this.tex, toneMapped: false })
    plate(station, mat, 1.36, 1.44, 0, 1.615, 0.274)
    plate(scene, haze(0x000000, 0.72, false), 2.31, 1.95, x, 0.01, z).rotation.x = -PI / 2

    this.render()
  }

  private buildDocument(index: number): DocBlock[] {
    const info = chambers[index]
    const out: DocBlock[] = [
      { kind: 'h1', title: info.file.toUpperCase() },
      { kind: 'body', body: info.note },
      { kind: 'divider' },
    ]

    if (info.tab === 0) {
      out.push(
        { kind: 'section', title: 'ENGINEER PROFILE' },
        { kind: 'kv', key: 'NAME', value: 'Yassir Benmoussa' },
        { kind: 'kv', key: 'ROLE', value: 'Full-Stack, AI & 3D Web Engineer' },
        { kind: 'kv', key: 'LOCATION', value: 'Temara, Morocco (Remote / Global)' },
        { kind: 'kv', key: 'CURRENT', value: 'Full-Stack Developer @ ARDisplay' },
        { kind: 'kv', key: 'SPECIALTY', value: 'Three.js / WebGL, Next.js, RAG & AI Agents' },
        { kind: 'divider' },
        { kind: 'section', title: 'ENGINEERING PHILOSOPHY' },
        {
          kind: 'body',
          body: 'I build interactive 3D web experiences, production full-stack applications, and autonomous AI workflows. Every system is engineered for real-time responsiveness, clean architecture, and tangible user impact.',
        },
        { kind: 'divider' },
        { kind: 'section', title: 'CORE HIGHLIGHTS' },
        {
          kind: 'card',
          title: '3D & SPATIAL WEB',
          right: 'Three.js / WebXR',
          body: 'Custom GLSL shaders, stencil portal rendering, PBR material pipelines, physics engines (Ammo.js / Bullet), and browser-based 3D editors.',
        },
        {
          kind: 'card',
          title: 'APPLIED AI & AUTOMATION',
          right: 'LLMs / RAG / TTS',
          body: 'Multi-agent orchestration, document OCR & structured extraction, retrieval-augmented generation, and local neural TTS pipelines.',
        },
        {
          kind: 'card',
          title: 'EDUCATION & LANGUAGES',
          right: 'EN / FR / AR',
          body: 'Computer Science & Software Engineering background. Fluent in English, French, and Arabic — collaborating seamlessly with international teams.',
        },
      )
    } else if (info.tab === 1) {
      out.push({ kind: 'section', title: 'FEATURED ENGINEERING PROJECTS' })
      for (const proj of projects) {
        out.push({
          kind: 'card',
          title: proj.name.toUpperCase(),
          right: proj.tools,
          body: proj.description,
        })
      }
      out.push(
        { kind: 'divider' },
        { kind: 'section', title: 'PORTAL PORTFOLIO ARCHITECTURE' },
        {
          kind: 'card',
          title: 'YB LABS 3D ENGINE',
          right: 'Three.js / Ammo.js / React',
          body: 'Custom stencil-buffer recursive portal renderer, real-time rigid-body physics, PBR normal-mapped test chambers, articulated 3D character controller, and local Style-Bert-VITS2 voice synthesis.',
        },
      )
    } else if (info.tab === 2) {
      out.push({ kind: 'section', title: 'PROFESSIONAL EXPERIENCE TIMELINE' })
      for (const exp of experience) {
        out.push({
          kind: 'card',
          title: `${exp.company.toUpperCase()} — ${exp.title}`,
          right: exp.dates,
          bullets: exp.details,
        })
      }
    } else if (info.tab === 3) {
      out.push({ kind: 'section', title: 'TECHNICAL CAPABILITIES MATRIX' })
      for (const [groupName, list] of skills) {
        out.push({
          kind: 'card',
          title: groupName.toUpperCase(),
          body: list,
        })
      }
      out.push(
        { kind: 'divider' },
        { kind: 'section', title: 'PRODUCTION WORKFLOWS' },
        {
          kind: 'body',
          body: 'CI/CD pipelines (GitHub Actions), Dockerized microservices, automated Playwright visual QA, TypeScript strict-mode codebases, and performance profiling for 60 FPS WebGL.',
        },
      )
    } else {
      out.push(
        { kind: 'section', title: 'DIRECT COMMUNICATION CHANNELS' },
        { kind: 'kv', key: 'EMAIL', value: contact.email },
        { kind: 'kv', key: 'PHONE', value: contact.phone },
        { kind: 'kv', key: 'GITHUB', value: 'github.com/kratos606' },
        { kind: 'kv', key: 'LINKEDIN', value: 'linkedin.com/in/yassir-benmoussa' },
        { kind: 'kv', key: 'LOCATION', value: 'Temara, Morocco (UTC+1)' },
        { kind: 'divider' },
        { kind: 'section', title: 'COLLABORATION & AVAILABILITY' },
        {
          kind: 'card',
          title: 'OPEN FOR SELECT ROLES & PROJECTS',
          right: 'ACTIVE',
          body: 'Available for full-stack engineering roles, interactive 3D / WebGL product builds, AI agent platforms, and technical architecture consulting.',
        },
        {
          kind: 'card',
          title: 'DOWNLOADABLE RESUME',
          right: 'PDF',
          body: 'Press [P] at any time to open the full interactive Portfolio panel and download Yassir Benmoussa\'s complete CV.',
        },
      )
    }

    return out
  }

  toggle() {
    this.open = !this.open
    if (this.open) this.scrollY = 0
    this.render()
  }

  scroll(delta: number) {
    if (!this.open || this.maxScroll <= 0) return
    const next = Math.max(0, Math.min(this.maxScroll, this.scrollY + delta))
    if (next !== this.scrollY) {
      this.scrollY = next
      this.render()
    }
  }

  isOpen() {
    return this.open
  }

  canScrollUp() {
    return this.open && this.scrollY > 2
  }

  canScrollDown() {
    return this.open && this.scrollY < this.maxScroll - 2
  }

  prompt() {
    return this.open ? 'Close file' : 'Open file on screen'
  }

  private render() {
    const c = this.ctx
    const W = this.canvas.width
    const H = this.canvas.height
    const info = chambers[this.layout.index]
    const tabName = tabs[info.tab].toUpperCase()

    c.fillStyle = '#0b1218'
    c.fillRect(0, 0, W, H)
    c.lineWidth = 5
    c.strokeStyle = this.open ? '#3ec7e8' : '#59626a'
    c.strokeRect(24, 24, W - 48, H - 48)

    if (!this.open) {
      c.textAlign = 'left'
      c.fillStyle = '#c2cacf'
      c.font = '500 44px "IBM Plex Mono",monospace'
      c.fillText('YB LABS  /  FILE ' + number(this.layout.index + 1), 76, 120)

      c.fillStyle = '#ff982e'
      c.fillRect(390, 326, 224, 150)
      c.fillRect(390, 292, 108, 54)
      c.fillStyle = '#492e13'
      c.fillRect(390, 342, 224, 10)

      c.textAlign = 'center'
      c.fillStyle = '#f3f6f8'
      c.font = '700 128px "Barlow Condensed",sans-serif'
      c.fillText(tabName, W / 2, 680)

      c.fillStyle = '#ff982e'
      c.font = '600 50px Barlow,sans-serif'
      c.fillText('PRESS [E] TO OPEN', W / 2, 830)

      c.fillStyle = '#7e93a1'
      c.font = '500 32px "IBM Plex Mono",monospace'
      c.fillText(info.file.toUpperCase(), W / 2, 920)
      this.tex.needsUpdate = true
      return
    }

    // Header Bar
    c.fillStyle = '#13202a'
    c.fillRect(28, 28, W - 56, 98)
    c.textAlign = 'left'
    c.fillStyle = '#5ee6ff'
    c.font = '600 32px "IBM Plex Mono",monospace'
    c.fillText(`YB LABS // FILE ${number(this.layout.index + 1)}`, 56, 88)

    c.textAlign = 'right'
    c.fillStyle = '#ff982e'
    c.font = '700 38px "Barlow Condensed",sans-serif'
    c.fillText(tabName, W - 56, 88)

    c.fillStyle = '#ff982e'
    c.fillRect(56, 126, 160, 5)
    c.fillStyle = '#253847'
    c.fillRect(216, 126, W - 272, 5)

    // Scrollable Viewport Geometry (leaving room on right for visible Aperture scrollbar!)
    const viewTop = 148
    const viewBottom = H - 108
    const viewH = viewBottom - viewTop
    const padL = 56
    const trackX = W - 64
    const trackW = 20
    const contentW = trackX - padL - 26

    // Measure total content height first
    const measureTotal = () => {
      let y = 18
      for (const b of this.blocks) {
        if (b.kind === 'h1') {
          y += 62
        } else if (b.kind === 'section') {
          y += 42
        } else if (b.kind === 'divider') {
          y += 28
        } else if (b.kind === 'body' && b.body) {
          c.font = '400 26px Barlow,sans-serif'
          y += measureWrapped(c, b.body, contentW, 35) + 14
        } else if (b.kind === 'kv') {
          y += 50
        } else if (b.kind === 'card') {
          let ch = 56
          if (b.body) {
            c.font = '400 24px Barlow,sans-serif'
            ch += measureWrapped(c, b.body, contentW - 36, 33) + 12
          }
          if (b.bullets) {
            c.font = '400 23px Barlow,sans-serif'
            for (const line of b.bullets) {
              ch += measureWrapped(c, '• ' + line, contentW - 36, 31) + 8
            }
            ch += 6
          }
          y += ch + 18
        }
      }
      return y + 24
    }

    const totalH = measureTotal()
    this.maxScroll = Math.max(0, totalH - viewH)
    this.scrollY = Math.max(0, Math.min(this.maxScroll, this.scrollY))

    // Clip to scrollable viewport
    c.save()
    c.beginPath()
    c.rect(32, viewTop, trackX - 42, viewH)
    c.clip()

    c.textAlign = 'left'
    let y = viewTop + 34 - this.scrollY

    for (const b of this.blocks) {
      if (b.kind === 'h1' && b.title) {
        c.fillStyle = '#f4f8fa'
        c.font = '700 50px "Barlow Condensed",sans-serif'
        c.fillText(b.title, padL, y + 14)
        y += 62
      } else if (b.kind === 'section' && b.title) {
        c.fillStyle = '#ff982e'
        c.font = '600 26px "IBM Plex Mono",monospace'
        c.fillText(b.title, padL, y + 8)
        y += 42
      } else if (b.kind === 'divider') {
        c.fillStyle = '#1d303f'
        c.fillRect(padL, y + 2, contentW, 3)
        y += 28
      } else if (b.kind === 'body' && b.body) {
        c.fillStyle = '#bfd2de'
        c.font = '400 26px Barlow,sans-serif'
        y = wrapText(c, b.body, padL, y, contentW, 35) + 14
      } else if (b.kind === 'kv' && b.key && b.value) {
        c.fillStyle = '#111c25'
        c.fillRect(padL, y - 26, contentW, 42)
        c.fillStyle = '#5ee6ff'
        c.font = '600 23px "IBM Plex Mono",monospace'
        c.fillText(b.key, padL + 14, y + 2)
        c.fillStyle = '#f2f7fa'
        c.font = '500 26px Barlow,sans-serif'
        c.fillText(b.value, padL + 205, y + 2)
        y += 50
      } else if (b.kind === 'card' && b.title) {
        // Compute card height
        let ch = 56
        if (b.body) {
          c.font = '400 24px Barlow,sans-serif'
          ch += measureWrapped(c, b.body, contentW - 36, 33) + 12
        }
        if (b.bullets) {
          c.font = '400 23px Barlow,sans-serif'
          for (const line of b.bullets) {
            ch += measureWrapped(c, '• ' + line, contentW - 36, 31) + 8
          }
          ch += 6
        }

        // Card background + cyan left accent bar
        c.fillStyle = '#101b24'
        c.fillRect(padL, y - 26, contentW, ch)
        c.fillStyle = '#3ec7e8'
        c.fillRect(padL, y - 26, 6, ch)

        c.fillStyle = '#6ce8ff'
        c.font = '700 31px "Barlow Condensed",sans-serif'
        c.fillText(b.title, padL + 20, y + 8)

        if (b.right) {
          c.textAlign = 'right'
          c.fillStyle = '#ff982e'
          c.font = '500 20px "IBM Plex Mono",monospace'
          c.fillText(b.right, padL + contentW - 16, y + 6)
          c.textAlign = 'left'
        }

        let cy = y + 44
        if (b.body) {
          c.fillStyle = '#d3e1ea'
          c.font = '400 24px Barlow,sans-serif'
          cy = wrapText(c, b.body, padL + 20, cy, contentW - 36, 33) + 8
        }
        if (b.bullets) {
          c.fillStyle = '#d3e1ea'
          c.font = '400 23px Barlow,sans-serif'
          for (const line of b.bullets) {
            cy = wrapText(c, '• ' + line, padL + 20, cy, contentW - 36, 31) + 8
          }
        }
        y += ch + 18
      }
    }
    c.restore()

    // Visible Aperture Scrollbar Track + Thumb on the right edge
    const trackTop = viewTop + 8
    const trackH = viewH - 16
    c.fillStyle = '#162430'
    c.fillRect(trackX, trackTop, trackW, trackH)
    c.strokeStyle = '#294052'
    c.lineWidth = 2
    c.strokeRect(trackX, trackTop, trackW, trackH)

    if (this.maxScroll > 0) {
      const thumbH = Math.max(68, (viewH / totalH) * trackH)
      const pct = this.scrollY / this.maxScroll
      const thumbY = trackTop + pct * (trackH - thumbH)
      c.fillStyle = '#ff982e'
      c.fillRect(trackX + 3, thumbY + 3, trackW - 6, thumbH - 6)
      // Subtle cyan grip lines on thumb
      c.fillStyle = '#101b24'
      const mid = thumbY + thumbH / 2
      c.fillRect(trackX + 6, mid - 6, trackW - 12, 2)
      c.fillRect(trackX + 6, mid, trackW - 12, 2)
      c.fillRect(trackX + 6, mid + 6, trackW - 12, 2)
    } else {
      c.fillStyle = '#3ec7e8'
      c.fillRect(trackX + 3, trackTop + 3, trackW - 6, trackH - 6)
    }

    // Footer Bar
    c.fillStyle = '#13202a'
    c.fillRect(28, H - 96, W - 56, 68)
    c.textAlign = 'left'
    c.fillStyle = '#ff982e'
    c.font = '600 24px "IBM Plex Mono",monospace'
    c.fillText('[E] CLOSE   [▲/▼] SCROLL', 56, H - 52)

    c.textAlign = 'right'
    c.fillStyle = '#8aa4b5'
    c.font = '500 23px "IBM Plex Mono",monospace'
    const pctText = this.maxScroll > 0 ? `${Math.round((this.scrollY / this.maxScroll) * 100)}%` : '100%'
    c.fillText(`SCROLL ${pctText}  //  [P] PORTFOLIO`, W - 56, H - 52)

    this.tex.needsUpdate = true
  }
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

function airlock(
  scene: T.Scene,
  p: Paints,
  pos: T.Vector3,
  signal: T.MeshBasicMaterial,
  role: 'exit' | 'entry',
) {
  const zOff = role === 'exit' ? 0.034 : -0.034
  const frame = group(scene, pos.x, pos.y + 1.46, pos.z + zOff)
  if (role === 'entry') frame.rotation.y = PI
  const portal = group(frame)

  // Seal ONLY the two upper rectangular spandrel corners outside r=1.72 (zero holes -> 100% open circular doorway!)
  const spandrelMat = new T.MeshPhongMaterial({
    color: 0x1c2329,
    specular: 0x303030,
    shininess: 35,
    side: T.DoubleSide,
  })
  const R = 1.72
  const halfW = 1.68
  const topY = 1.71
  const yAtSide = Math.sqrt(R * R - halfW * halfW)
  const xAtTop = Math.sqrt(R * R - topY * topY)
  const aSide = Math.atan2(yAtSide, halfW)
  const aTop = Math.atan2(topY, xAtTop)
  // Top-right corner spandrel
  const tr = new T.Shape()
  tr.moveTo(halfW, yAtSide)
  tr.lineTo(halfW, topY)
  tr.lineTo(xAtTop, topY)
  tr.absarc(0, 0, R, aTop, aSide, true)
  tr.closePath()
  mesh(portal, new T.ShapeGeometry(tr, 24), spandrelMat, 0, 0, -0.04)
  // Top-left corner spandrel
  const tl = new T.Shape()
  tl.moveTo(-xAtTop, topY)
  tl.lineTo(-halfW, topY)
  tl.lineTo(-halfW, yAtSide)
  tl.absarc(0, 0, R, PI - aSide, PI - aTop, true)
  tl.closePath()
  mesh(portal, new T.ShapeGeometry(tl, 24), spandrelMat, 0, 0, -0.04)

  // Hollow circular airlock frame
  mesh(portal, new T.RingGeometry(1.72, 2.12, 56), p.black, 0, 0, 0.11)
  mesh(portal, new T.RingGeometry(1.74, 2.02, 56), p.steel, 0, 0, 0.14)
  mesh(portal, new T.RingGeometry(1.72, 1.88, 56), p.rubber, 0, 0, 0.17)
  const sleeve = mesh(portal, new T.CylinderGeometry(1.74, 1.74, 0.36, 48, 1, true), p.steel, 0, 0, 0.02)
  sleeve.rotation.x = PI / 2
  const innerSleeve = mesh(
    portal,
    new T.CylinderGeometry(1.73, 1.73, 0.36, 48, 1, true),
    new T.MeshPhongMaterial({ color: 0x262f37, side: T.BackSide }),
    0,
    0,
    0.02,
  )
  innerSleeve.rotation.x = PI / 2

  ring(portal, p.steel, 1.857, 0.072, 0, 0, 0.21)
  ring(portal, p.black, 1.756, 0.046, 0, 0, 0.226)
  for (let i = 0; i < 8; i++) {
    const slice = group(portal)
    slice.rotation.z = (i * PI) / 4
    ring(slice, signal, 1.957, 0.025, 0, 0, 0.167, 0.38).rotation.z = -0.19
    box(slice, p.rubber, 0.27, 0.074, 0.15, 1.86, 0.735, 0.172).rotation.z = 0.392
  }
  if (role === 'exit') {
    box(portal, p.black, 1.9, 0.78, 0.17, 0, 2.65, 0.064)
    plate(portal, exitSign(), 1.76, 0.646, 0, 2.65, 0.162)
  }
  batch(portal)

  const doorWhite = new T.MeshPhongMaterial({
    color: 0xe7eaeb,
    specular: 0x656b70,
    shininess: 76,
    side: T.DoubleSide,
  })
  const doors = [-1, 1].map((dir) => {
    const part = group(frame)
    const start = dir > 0 ? -PI / 2 : PI / 2
    mesh(part, new T.CircleGeometry(1.721, 48, start, PI), doorWhite, 0, 0, 0.218)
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
  readonly terminal: TerminalScreen
  private shadow?: T.Mesh
  private button?: T.Group
  private doors?: T.Group[]
  private entryDoors: T.Group[]
  private travel = 0
  private entryTravel = 0
  private floorLamp = solid(0x3cc8ff)
  private doorLamp = solid(0x3cc8ff)
  private entryLamp = solid(0x6be8ff)
  private marks: T.Group[] = []

  constructor(
    scene: T.Scene,
    p: Paints,
    private layout: Layout,
  ) {
    const { pad, exit, entry, cube, lift, cake, beam } = layout
    this.terminal = new TerminalScreen(scene, p, layout)
    if (cube) {
      this.cube = cargo(scene, p)
      this.shadow = plate(scene, haze(0x000000, 0.89, false), 2, 2)
      this.shadow.rotation.x = -PI / 2
    }
    if (pad) this.button = pressureSwitch(scene, p, pad, this.floorLamp)
    this.entryDoors = airlock(scene, p, entry, this.entryLamp, 'entry')
    if (!cake) this.doors = airlock(scene, p, exit, this.doorLamp, 'exit')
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
      const screen = group(cables, exit.x + 2.75, exit.y + 1.7, -Z + 0.067)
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

  update(dt: number, pressed: boolean, exitOpen: boolean, entryOpen: boolean, pos?: T.Vector3) {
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
    this.floorLamp.color.setHex(pressed ? 0xff9029 : 0x3cc8ff)
    this.doorLamp.color.setHex(exitOpen ? 0xff9029 : 0x3cc8ff)
    this.entryLamp.color.setHex(entryOpen ? 0x6be8ff : 0xff9029)
    if (this.button && this.layout.pad)
      this.button.position.y = T.MathUtils.damp(
        this.button.position.y,
        this.layout.pad.y + (pressed ? -0.015 : 0.052),
        14,
        dt,
      )

    this.travel = T.MathUtils.damp(this.travel, exitOpen ? 1 : 0, 6, dt)
    this.doors?.forEach((door, i) => {
      door.position.x = (i ? 1 : -1) * this.travel * 1.7
      door.scale.set(1 - 0.96 * this.travel, Math.sqrt(1 - 0.99 * this.travel * this.travel), 1)
    })

    this.entryTravel = T.MathUtils.damp(this.entryTravel, entryOpen ? 1 : 0, 6, dt)
    this.entryDoors.forEach((door, i) => {
      door.position.x = (i ? 1 : -1) * this.entryTravel * 1.7
      door.scale.set(1 - 0.96 * this.entryTravel, Math.sqrt(1 - 0.99 * this.entryTravel * this.entryTravel), 1)
    })

    this.marks.forEach((mark, i) => {
      mark.visible = Boolean(i) === exitOpen
    })
  }
}
