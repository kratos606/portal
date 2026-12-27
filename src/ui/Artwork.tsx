import { useEffect, useRef } from 'react'

// Particle coordinates are in the original artwork's coordinate space. This keeps
// the two electrical fields attached to their openings through portrait crops.
export default function Artwork() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const layer = canvas.current!
    const ctx = layer.getContext('2d')
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const portals = [
      { x: 725, y: 359, rx: 70, ry: 129, color: '68,169,255', angle: -0.035 },
      { x: 1145, y: 381, rx: 52, ry: 87, color: '255,138,55', angle: -0.03 },
    ]
    const sparks = Array.from({ length: 142 }, (_, i) => ({
      a: Math.random() * Math.PI * 2,
      d: 0.06 + Math.random() * 0.36,
      t: Math.random(),
      f: 0.6 + Math.random() * 1.1,
      side: i % 2,
    }))
    const motes = Array.from({ length: 128 }, () => ({
      x: Math.random() * 1160 + 120,
      y: Math.random() * 750,
      r: Math.random() ** 3 * 1.2 + 0.35,
      phase: Math.random() * 8,
    }))
    let raf = 0,
      last = 0,
      aimX = 0,
      aimY = 0,
      dx = 0,
      dy = 0
    function aim(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return
      aimX = (0.5 - e.clientX / innerWidth) * 12
      aimY = (0.5 - e.clientY / innerHeight) * 7
    }
    function tick(now: number) {
      raf = requestAnimationFrame(tick)
      if (!ctx || now - last < 31) return
      last = now
      dx += (aimX - dx) * 0.06
      dy += (aimY - dy) * 0.06
      const time = now / 1000
      const x = dx + Math.sin(time * 0.28) * 2
      const y = dy + Math.cos(time * 0.37) * 1.5
      if (layer.parentElement) layer.parentElement.style.translate = `${x}px ${y}px`
      ctx.clearRect(0, 0, 1280, 720)
      for (const p of portals) {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.scale(p.rx, p.ry)
        const wave = 0.7 + 0.17 * Math.cos(p.x + time * 3.6) + 0.12 * Math.sin(time * 5.24)
        const halo = ctx.createRadialGradient(0, 0, 0.59, 0, 0, 1.45)
        halo.addColorStop(0, `rgba(${p.color},0)`)
        halo.addColorStop(0.46, `rgba(${p.color},${0.36 * wave})`)
        halo.addColorStop(0.49, `rgba(235,249,255,${0.38 * wave})`)
        halo.addColorStop(0.54, `rgba(${p.color},${0.26 * wave})`)
        halo.addColorStop(1, `rgba(${p.color},0)`)
        ctx.fillStyle = halo
        ctx.fillRect(-1.5, -1.5, 3, 3)
        for (let k = 0; k < 4; k++) {
          const start = p.x + k * 1.56 + time * (k % 2 ? 2 : -2.2)
          ctx.beginPath()
          ctx.strokeStyle = `rgba(255,255,255,${wave * 0.8})`
          ctx.lineWidth = 0.014
          ctx.arc(0, 0, k % 2 ? 1.005 : 1.039, start, start + 0.34)
          ctx.stroke()
        }
        ctx.restore()
      }
      for (const s of sparks) {
        const p = portals[s.side]
        const t = (s.t + time * s.f) % 1
        const a = s.a + (time * s.f + s.t) * (s.side ? 1 : -1) * 0.32
        const r = 1 + s.d * t
        const sx = p.x + p.rx * Math.cos(a) * r
        const sy = p.y + p.ry * Math.sin(a) * r + 9 * t ** 2
        ctx.fillStyle = `rgba(${p.color},${(1 - t) * 0.91})`
        ctx.fillRect(sx, sy, 1.45, s.f * 1.35)
      }
      for (const m of motes) {
        ctx.fillStyle = `rgba(255,250,230,${(0.2 + 0.18 * Math.sin(time + m.phase)) * (m.x < 550 ? 0.37 : 1)})`
        ctx.beginPath()
        ctx.arc(m.x + 23 * Math.sin(m.phase + time * 0.31), (m.y + time * 7 * m.r) % 750, m.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('pointermove', aim)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', aim)
    }
  }, [])

  return (
    <div className="artwork pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="art-plane">
        <img src="./images/lab.jpg" alt="" fetchPriority="high" draggable="false" />
        <canvas ref={canvas} width={1280} height={720} />
      </div>
    </div>
  )
}
