import { useEffect, useRef, useState } from 'react'
import { chambers, lastTest } from './content'
import { defaults, Sound, type Settings } from './game/audio'
import { initialHud, type Session } from './game/contracts'
import { createLab } from './game/Lab'
import { preloadAllAssets } from './game/preloader'
import Menu, { type MenuAction, type Panel } from './ui/Menu'
import { Chambers, Controls, Options, PanelWindow, Portfolio } from './ui/Panels'
import { Cleared, GameHud, LoadingScreen, PauseScreen } from './ui/GameUI'

type Mode = 'boot' | 'home' | 'loading' | 'playing' | 'paused' | 'cleared' | 'failure'
const titles = { settings: 'Settings', controls: 'Controls', portfolio: 'Portfolio', chambers: 'Chambers' }

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('yblabs.' + key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem('yblabs.' + key, JSON.stringify(value))
  } catch {
    /* Keep in-memory progress in private browsing. */
  }
}

export default function App() {
  const [mode, setMode] = useState<Mode>('boot')
  const [bootPercent, setBootPercent] = useState(4)
  const [bootLabel, setBootLabel] = useState('Initializing YB Labs facility...')
  const [panel, setPanel] = useState<Panel | null>(null)
  const [tab, setTab] = useState(0)
  const [progress, setProgress] = useState(() =>
    Math.max(0, Math.min(lastTest, Math.floor(read('progress', 0)) || 0)),
  )
  const [level, setLevel] = useState(0)
  const [hud, setHud] = useState(initialHud)
  const [settings, setSettings] = useState<Settings>(() => ({ ...defaults, ...read('settings', {}) }))
  const [audio] = useState(() => new Sound())
  const [failure, setFailure] = useState('')
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches)
  const [captured, setCaptured] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const curtain = useRef<HTMLDivElement>(null)
  const instance = useRef<Session | null>(null)
  const current = useRef(0)
  const live = useRef(false)
  const ticket = useRef(0)

  function change(next: Settings) {
    setSettings(next)
    save('settings', next)
    audio.configure(next)
    if (next.sound) audio.wake()
    if (next.sound && (!settings.sound || settings.volume !== next.volume)) audio.hover()
    if (next.voice && !settings.voice) audio.speak('Iris online.')
  }

  function lock() {
    if (touch || document.pointerLockElement) return
    try {
      const request = canvas.current?.requestPointerLock?.()
      request?.catch(() => {})
    } catch {
      /* Drag-to-aim remains enabled if embedding blocks pointer lock. */
    }
  }

  function stop() {
    live.current = false
    instance.current?.pause(true)
    if (document.pointerLockElement) document.exitPointerLock()
    audio.ambient(false)
    audio.quiet()
  }

  function home() {
    ticket.current++
    stop()
    instance.current?.dispose()
    instance.current = null
    setPanel(null)
    setMode('home')
  }

  function pause() {
    if (!live.current) return
    stop()
    setMode('paused')
  }

  function resume() {
    audio.wake()
    live.current = true
    lock()
    instance.current?.pause(false)
    setMode('playing')
    audio.ambient(true)
  }

  function show(name: Panel, index = 0) {
    if (live.current) pause()
    setTab(index)
    setPanel(name)
  }

  function complete() {
    if (!live.current) return
    const nextIndex = Math.min(lastTest, current.current + 1)
    setProgress((previous) => {
      const unlocked = Math.max(previous, nextIndex)
      save('progress', unlocked)
      return unlocked
    })
    // Smooth elevator fade transition into the next chamber (no snap or popup)
    if (current.current < lastTest && instance.current) {
      const myTicket = ticket.current
      audio.quiet()
      const el = curtain.current
      if (el) {
        el.style.transition = 'opacity 260ms ease-in'
        el.style.opacity = '1'
      }
      window.setTimeout(() => {
        if (myTicket !== ticket.current || !instance.current) return
        current.current = nextIndex
        setLevel(nextIndex)
        setHud(initialHud)
        instance.current.begin(nextIndex)
        window.setTimeout(() => {
          if (el) {
            el.style.transition = 'opacity 460ms ease-out'
            el.style.opacity = '0'
          }
        }, 60)
      }, 280)
      return
    }
    // Final cake chamber completion
    stop()
    setMode('cleared')
    audio.pass()
    if (current.current === lastTest) audio.speak(chambers[lastTest].solved)
  }

  function error(message: string) {
    stop()
    setFailure(message)
    setMode('failure')
  }

  async function launch(index: number) {
    const id = ++ticket.current
    audio.wake()
    audio.quiet()
    setHud(initialHud)
    setFailure('')
    setPanel(null)
    setMode('loading')
    current.current = index
    setLevel(index)
    lock()
    try {
      if (!instance.current) {
        const game = await createLab(canvas.current!, audio, {
          hud: setHud,
          complete,
          error,
          file: (section) => show('portfolio', section),
          flash(color) {
            if (!flash.current) return
            flash.current.style.background = color
            flash.current.animate([{ opacity: 0.53 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' })
          },
        })
        if (id !== ticket.current) {
          game.dispose()
          return
        }
        instance.current = game
      }
      instance.current.begin(index)
      live.current = true
      audio.ambient(true)
      setMode('playing')
    } catch (e) {
      if (id !== ticket.current) return
      console.error(e)
      error(
        'The chamber needs WebGL 2 and WebAssembly. Enable hardware acceleration or open the portfolio from the main menu.',
      )
    }
  }

  function action(name: MenuAction) {
    audio.wake()
    audio.select()
    if (name === 'continue') {
      void launch(progress)
    } else if (name === 'new') {
      setProgress(0)
      save('progress', 0)
      void launch(0)
    } else {
      show(name)
    }
  }

  function next() {
    if (level === lastTest) home()
    else void launch(level + 1)
  }

  useEffect(() => {
    let cancelled = false
    void preloadAllAssets((pct, label) => {
      if (cancelled) return
      setBootPercent(pct)
      setBootLabel(label)
    }).finally(() => {
      if (!cancelled) {
        window.setTimeout(() => {
          if (!cancelled) setMode((m) => (m === 'boot' ? 'home' : m))
        }, 220)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    audio.configure(settings)
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices()
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') setTouch(true)
    }
    const onVisibility = () => {
      if (document.hidden && live.current) {
        instance.current?.move(0, 0)
      }
    }
    function onLockChange() {
      const isCaptured = document.pointerLockElement === canvas.current
      setCaptured(isCaptured)
      // Do NOT force-pause when pointer lock drops while interacting with HUD buttons
      // or switching focus; clicking anywhere on the canvas seamlessly re-locks the pointer!
    }
    window.addEventListener('pointerdown', onPointer)
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('pointerlockchange', onLockChange)
    return () => {
      ticket.current++
      window.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('pointerlockchange', onLockChange)
      instance.current?.dispose()
      audio.dispose()
    }
    // The runtime callbacks address the live session via refs, not render state.
  }, [audio])

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (panel || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
      if (e.code === 'Escape') {
        if (mode === 'playing') pause()
        else if (mode === 'paused') resume()
        else if (mode === 'failure' || mode === 'cleared' || mode === 'loading') home()
      } else if (e.code === 'KeyP' && mode === 'playing') show('portfolio')
      else if (e.code === 'Enter' && e.target === document.body) {
        if (mode === 'cleared') next()
        if (mode === 'paused') resume()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvas}
        className="game-canvas"
        aria-label="YB Labs puzzle chamber"
        aria-hidden={mode === 'home' || mode === 'boot'}
      />
      <div className="absolute inset-0 pointer-events-none opacity-0" ref={flash} />
      <div
        ref={curtain}
        className="absolute inset-0 pointer-events-none opacity-0 z-20"
        style={{ background: '#070b0f' }}
      />
      {mode === 'home' && (
        <Menu
          audio={audio}
          enabled={settings.sound}
          toggle={() =>
            change({ ...settings, sound: !settings.sound, volume: settings.volume || defaults.volume })
          }
          progress={progress}
          active={!panel}
          onAction={action}
        />
      )}
      {mode === 'boot' && (
        <LoadingScreen failure="" home={home} percent={bootPercent} label={bootLabel} />
      )}
      {(mode === 'loading' || mode === 'failure') && <LoadingScreen failure={failure} home={home} />}
      {mode === 'playing' && instance.current && (
        <GameHud
          game={instance.current}
          touch={touch}
          level={level}
          hud={hud}
          captured={captured}
          captions={settings.captions}
          pause={pause}
        />
      )}
      {mode === 'paused' && (
        <PauseScreen level={level} resume={resume} reset={() => launch(level)} show={show} home={home} />
      )}
      {mode === 'cleared' && (
        <Cleared
          level={level}
          next={next}
          captions={settings.captions}
          dossier={() => show('portfolio', chambers[level].tab)}
        />
      )}
      {panel && (
        <PanelWindow title={titles[panel]} close={() => setPanel(null)} portfolio={panel === 'portfolio'}>
          {panel === 'portfolio' ? (
            <Portfolio initial={tab} />
          ) : panel === 'settings' ? (
            <Options settings={settings} change={change} />
          ) : panel === 'controls' ? (
            <Controls touch={touch} />
          ) : (
            <Chambers progress={progress} jump={launch} />
          )}
        </PanelWindow>
      )}
    </div>
  )
}
