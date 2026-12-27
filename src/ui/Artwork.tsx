import { useEffect, useRef } from 'react'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const portalVert = `
  varying vec2 vUv;
  void main() {
    vUv = (uv - 0.5) * 1.54 + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`

const portalFrag = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uTint;
  float hash(vec2 pt) { return fract(sin(dot(pt, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 pt) {
    vec2 i = floor(pt), f = fract(pt);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+1.), f.x), f.y);
  }
  void main() {
    vec2 p = vUv * 2. - 1.;
    float r = length(p);
    if (r > 1.48) discard;
    float a = atan(p.y, p.x), t = uTime * 1.7;
    float wave = noise(vec2(a * 14. - t * 3., r * 35. - t)) * .75 + .25;
    float twirl = noise(vec2(a * 4. + t, r * 12. - t * 2.));
    float edge = abs(r - 1.0 + .015 * (wave - .5) + .006 * sin(21. * a + t * 5.));
    float core = 1.0 - smoothstep(.002, .03, edge);
    float field = exp(-edge * 11.) * (1.05 + wave + twirl * .55);
    float sparks = step(.986, hash(vec2(floor(a * 120.), floor(r * 70. - t * 6.))))
      * smoothstep(1.02, 1.08, r) * exp(-edge * 10.) * 5.;
    vec3 inside = uTint * (.09 + .36 * twirl + .22 * wave + .12 * sin(r * 17. - t));
    vec3 aura = uTint * (field + sparks) + vec3(core * .85);
    float alpha = r < 1. ? 0.94 : min(1., field + sparks);
    vec3 col = r < 1. ? inside * (1. - core) + aura : aura / max(.05, alpha);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }`

// Live 3D Three.js main menu diorama rendered with the actual game's PBR textures,
// normal maps, weighted storage cube, circular chamberlock, and animated portals.
export default function Artwork() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;'
    host.appendChild(canvas)

    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false })
    } catch {
      host.removeChild(canvas)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08

    const scene = new T.Scene()
    scene.background = new T.Color(0x0c1318)
    scene.fog = new T.FogExp2(0x0f1820, 0.036)

    const camera = new T.PerspectiveCamera(50, 16 / 9, 0.1, 60)
    camera.position.set(-2.6, 2.05, 8.6)
    camera.lookAt(1.8, 1.75, -2.5)

    const loader = new T.TextureLoader()
    const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy())
    const textures: T.Texture[] = []
    const loadTex = (file: string, srgb: boolean, rx: number, ry: number) => {
      const t = loader.load(`./images/${file}.webp`)
      t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.repeat.set(rx, ry)
      t.anisotropy = maxAniso
      textures.push(t)
      return t
    }

    const steelMat = new T.MeshStandardMaterial({
      map: loadTex('steel', true, 4, 2),
      normalMap: loadTex('steel_normal', false, 4, 2),
      normalScale: new T.Vector2(0.85, 0.85),
      roughness: 0.44,
      metalness: 0.38,
    })
    const backSteelMat = new T.MeshStandardMaterial({
      map: loadTex('steel', true, 4, 2),
      normalMap: loadTex('steel_normal', false, 4, 2),
      normalScale: new T.Vector2(0.85, 0.85),
      roughness: 0.44,
      metalness: 0.38,
    })
    const floorMat = new T.MeshStandardMaterial({
      map: loadTex('floor', true, 5, 5),
      normalMap: loadTex('floor_normal', false, 5, 5),
      normalScale: new T.Vector2(0.75, 0.75),
      roughness: 0.35,
      metalness: 0.08,
    })
    const panelMat = new T.MeshStandardMaterial({
      map: loadTex('panel', true, 1.5, 1.5),
      normalMap: loadTex('panel_normal', false, 1.5, 1.5),
      normalScale: new T.Vector2(0.8, 0.8),
      roughness: 0.58,
      metalness: 0.05,
    })

    // Chamber enclosure (real game architecture)
    const floor = new T.Mesh(new T.PlaneGeometry(18, 20), floorMat)
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)

    const ceiling = new T.Mesh(new T.PlaneGeometry(18, 20), steelMat)
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.y = 7.4
    scene.add(ceiling)

    const backWall = new T.Mesh(new T.PlaneGeometry(18, 7.6), backSteelMat)
    backWall.position.set(0, 3.7, -7.2)
    scene.add(backWall)

    const leftWall = new T.Mesh(new T.PlaneGeometry(20, 7.6), steelMat)
    leftWall.rotation.y = Math.PI / 2
    leftWall.position.set(-7.6, 3.7, 0)
    scene.add(leftWall)

    const rightWall = new T.Mesh(new T.PlaneGeometry(20, 7.6), steelMat)
    rightWall.rotation.y = -Math.PI / 2
    rightWall.position.set(7.6, 3.7, 0)
    scene.add(rightWall)

    // Two white portalable test panels (matching in-game concrete panels)
    const trimMat = new T.MeshStandardMaterial({ color: 0x1e262d, roughness: 0.45, metalness: 0.5 })
    const leftPanel = new T.Mesh(new T.BoxGeometry(4.4, 4.4, 0.08), panelMat)
    leftPanel.position.set(0.35, 2.25, -7.12)
    scene.add(leftPanel)

    const rightPanel = new T.Mesh(new T.BoxGeometry(0.08, 4.4, 4.6), panelMat)
    rightPanel.position.set(7.52, 2.25, -2.1)
    scene.add(rightPanel)

    // Circular chamberlock ring on back-right wall
    const ringOuter = new T.Mesh(
      new T.TorusGeometry(1.75, 0.14, 16, 64),
      new T.MeshStandardMaterial({ color: 0x1a2229, roughness: 0.35, metalness: 0.65 }),
    )
    ringOuter.position.set(4.55, 1.72, -7.06)
    scene.add(ringOuter)
    const ringGlow = new T.Mesh(
      new T.TorusGeometry(1.6, 0.03, 12, 64),
      new T.MeshBasicMaterial({ color: 0x56d8ff }),
    )
    ringGlow.position.set(4.55, 1.72, -7.02)
    scene.add(ringGlow)
    const doorFill = new T.Mesh(
      new T.CircleGeometry(1.58, 48),
      new T.MeshStandardMaterial({ color: 0x11171d, roughness: 0.6, metalness: 0.3 }),
    )
    doorFill.position.set(4.55, 1.72, -7.08)
    scene.add(doorFill)

    // Overhead recessed frosted lab lamps
    const lampFrameMat = new T.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.5 })
    const lampGlowMat = new T.MeshBasicMaterial({ color: 0xeaf7ff })
    for (const z of [-4.2, 0.6, 5.0]) {
      for (const x of [-3.4, 3.6]) {
        const housing = new T.Mesh(new T.BoxGeometry(1.1, 0.16, 3.4), lampFrameMat)
        housing.position.set(x, 7.28, z)
        scene.add(housing)
        const diffuser = new T.Mesh(new T.BoxGeometry(0.92, 0.06, 3.2), lampGlowMat)
        diffuser.position.set(x, 7.2, z)
        scene.add(diffuser)
      }
    }

    // 3D Weighted Storage Cube resting cleanly on the lab floor
    const cubeGroup = new T.Group()
    cubeGroup.position.set(2.35, 0.5, -1.65)
    cubeGroup.rotation.y = -0.42
    const cubeCore = new T.Mesh(
      new RoundedBoxGeometry(0.92, 0.92, 0.92, 2, 0.06),
      new T.MeshStandardMaterial({ color: 0x222a32, roughness: 0.45, metalness: 0.45 }),
    )
    cubeGroup.add(cubeCore)
    const cornerMat = new T.MeshStandardMaterial({ color: 0xe6ecef, roughness: 0.35, metalness: 0.15 })
    const cyanMat = new T.MeshBasicMaterial({ color: 0x4ad8ff })
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cap = new T.Mesh(new RoundedBoxGeometry(0.35, 0.35, 0.35, 1, 0.04), cornerMat)
          cap.position.set(sx * 0.33, sy * 0.33, sz * 0.33)
          cubeGroup.add(cap)
        }
      }
    }
    const cubeRing = new T.Mesh(new T.TorusGeometry(0.18, 0.025, 10, 32), cyanMat)
    cubeRing.position.set(0, 0, 0.47)
    cubeGroup.add(cubeRing)
    const cubeRingTop = new T.Mesh(new T.TorusGeometry(0.18, 0.025, 10, 32), cyanMat)
    cubeRingTop.rotation.x = Math.PI / 2
    cubeRingTop.position.set(0, 0.47, 0)
    cubeGroup.add(cubeRingTop)
    scene.add(cubeGroup)

    // Red Pressure Button under/beside the cube
    const padBase = new T.Mesh(new T.CylinderGeometry(1.18, 1.28, 0.1, 48), trimMat)
    padBase.position.set(4.5, 0.05, -2.5)
    scene.add(padBase)
    const padBtn = new T.Mesh(
      new T.CylinderGeometry(0.84, 0.88, 0.12, 48),
      new T.MeshStandardMaterial({ color: 0xe23222, roughness: 0.38, metalness: 0.1 }),
    )
    padBtn.position.set(4.5, 0.12, -2.5)
    scene.add(padBtn)

    // Animated Blue & Orange Portals on the two white panels
    const blueUniforms = { uTime: { value: 0 }, uTint: { value: new T.Color(0x0b96ff) } }
    const orangeUniforms = { uTime: { value: 0 }, uTint: { value: new T.Color(0xff7d12) } }

    const bluePortal = new T.Mesh(
      new T.PlaneGeometry(3.2, 4.5),
      new T.ShaderMaterial({
        vertexShader: portalVert,
        fragmentShader: portalFrag,
        uniforms: blueUniforms,
        transparent: true,
        depthWrite: false,
      }),
    )
    bluePortal.position.set(0.35, 1.92, -7.05)
    scene.add(bluePortal)

    const orangePortal = new T.Mesh(
      new T.PlaneGeometry(3.2, 4.5),
      new T.ShaderMaterial({
        vertexShader: portalVert,
        fragmentShader: portalFrag,
        uniforms: orangeUniforms,
        transparent: true,
        depthWrite: false,
      }),
    )
    orangePortal.rotation.y = -Math.PI / 2
    orangePortal.position.set(7.45, 1.92, -2.1)
    scene.add(orangePortal)

    // Studio & Portal lighting
    scene.add(new T.HemisphereLight(0xdcefff, 0x26313a, 1.15))
    const keyLight = new T.DirectionalLight(0xf2f8ff, 1.55)
    keyLight.position.set(-2, 8, 5)
    scene.add(keyLight)

    const blueLight = new T.PointLight(0x28a4ff, 6.5, 12, 1.6)
    blueLight.position.set(0.35, 2.0, -5.8)
    scene.add(blueLight)

    const orangeLight = new T.PointLight(0xff8424, 6.5, 12, 1.6)
    orangeLight.position.set(6.2, 2.0, -2.1)
    scene.add(orangeLight)

    const resize = () => {
      const w = host.clientWidth || window.innerWidth
      const h = host.clientHeight || window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
    resize()
    window.addEventListener('resize', resize)

    let aimX = 0
    let aimY = 0
    let curX = 0
    let curY = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      aimX = (e.clientX / window.innerWidth - 0.5) * 0.65
      aimY = (0.5 - e.clientY / window.innerHeight) * 0.35
    }
    window.addEventListener('pointermove', onMove)

    let raf = 0
    const start = performance.now()
    const render = (now: number) => {
      const t = (now - start) * 0.001
      blueUniforms.uTime.value = t
      orangeUniforms.uTime.value = t
      blueLight.intensity = 6.2 + Math.sin(t * 3.8) * 0.65
      orangeLight.intensity = 6.2 + Math.cos(t * 3.4) * 0.65

      if (!reduced) {
        curX += (aimX - curX) * 0.045
        curY += (aimY - curY) * 0.045
        camera.position.set(
          -2.6 + curX + Math.sin(t * 0.25) * 0.14,
          2.05 + curY + Math.cos(t * 0.32) * 0.07,
          8.6 + Math.sin(t * 0.18) * 0.12,
        )
        camera.lookAt(1.9, 1.72, -2.5)
      }
      renderer.render(scene, camera)
      if (!reduced) raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
          mats.forEach((m) => m.dispose())
        }
      })
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      if (canvas.parentElement === host) host.removeChild(canvas)
    }
  }, [])

  return (
    <div ref={hostRef} className="artwork pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" />
  )
}
