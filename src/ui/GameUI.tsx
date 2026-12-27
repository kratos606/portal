import { useEffect, useState, type PointerEvent } from 'react'
import {
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  FolderOpen,
  Hand,
  Lightbulb,
  Maximize2,
  Minimize2,
  MouseLeft,
  MouseRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import { chambers, lastTest, number, tabs } from '../content'
import type { Session, Hud } from '../game/contracts'
import type { Panel } from './Menu'
import { Brand, Mark, Stripes } from './Brand'

type HudProps = {
  hud: Hud
  game: Session
  touch: boolean
  level: number
  captured: boolean
  captions: boolean
  pause: () => void
}
function TouchControls({ game, carrying }: { game: Session; carrying: boolean }) {
  const [pos, setPos] = useState([0, 0])
  function stick(e: PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const w = rect.width * 0.5
    const x = (e.clientX - rect.left - w) / (w * 0.66)
    const y = (e.clientY - rect.top - w) / (w * 0.66)
    const len = Math.max(1, Math.hypot(x, y))
    game.move(x / len, y / len)
    setPos([(x / len) * w * 0.6, (y / len) * w * 0.6])
  }
  return (
    <div className="touch-layer">
      <button
        className="stick"
        aria-label="Move joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          stick(e)
        }}
        onPointerMove={stick}
        onLostPointerCapture={() => {
          game.move(0, 0)
          setPos([0, 0])
        }}
      >
        <i style={{ transform: `translate(${pos[0]}px,${pos[1]}px)` }} />
      </button>
      <div className="touch-actions">
        <button
          aria-label="Interact"
          className={carrying ? 'carrying' : ''}
          onPointerDown={() => game.command('use')}
        >
          <Hand />
        </button>
        <button aria-label="Jump" onPointerDown={() => game.command('jump')}>
          <ArrowUp />
        </button>
        <button aria-label="Blue portal" onPointerDown={() => game.command('blue')}>
          <i />
        </button>
        <button aria-label="Orange portal" onPointerDown={() => game.command('orange')}>
          <i />
        </button>
      </div>
    </div>
  )
}

export function GameHud({ hud, touch, game, level, captured, captions, pause }: HudProps) {
  const info = chambers[level]
  const cake = level === lastTest
  const [full, setFull] = useState(() => !!document.fullscreenElement)

  useEffect(() => {
    const sync = () =>
      setFull(!!(document.fullscreenElement || (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])

  function toggleFullscreen() {
    const doc = document as unknown as {
      fullscreenElement?: Element
      webkitFullscreenElement?: Element
      exitFullscreen?: () => Promise<void>
      webkitExitFullscreen?: () => void
    }
    const root = document.documentElement as unknown as {
      requestFullscreen?: () => Promise<void>
      webkitRequestFullscreen?: () => void
    }
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {})
        else doc.webkitExitFullscreen?.()
      } else {
        if (root.requestFullscreen) void root.requestFullscreen().catch(() => {})
        else root.webkitRequestFullscreen?.()
      }
    } catch {
      /* Ignore fullscreen restrictions on unsupported browsers. */
    }
  }

  return (
    <div className={'hud absolute inset-0 pointer-events-none ' + (touch ? 'mobile' : '')}>
      <header className="hud-head flex items-start justify-between">
        <div className="hud-title flex">
          <b>{cake ? <Mark /> : number(level + 1)}</b>
          <div>
            <h2>{info.name}</h2>
            <p aria-live="polite">{hud.objective || info.objective}</p>
          </div>
        </div>
        <div className="hud-tools flex items-center">
          <button
            title={hud.thirdPerson ? 'Switch to First-Person (V)' : 'Switch to Third-Person (V)'}
            aria-label="Toggle camera view"
            aria-pressed={hud.thirdPerson}
            onClick={() => game.command('camera')}
          >
            <Eye size={16} />
            {!touch && (
              <>
                <kbd>V</kbd> {hud.thirdPerson ? '3rd' : '1st'}
              </>
            )}
          </button>
          <button
            title={full ? 'Exit fullscreen' : 'Fullscreen'}
            aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
            aria-pressed={full}
            onClick={toggleFullscreen}
          >
            {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            {!touch && (full ? ' Exit' : ' Full')}
          </button>
          <button
            title="Chamber hint"
            aria-label="Chamber hint"
            aria-pressed={hud.hint}
            onClick={() => game.command('hint')}
          >
            {touch ? (
              <Lightbulb />
            ) : (
              <>
                <kbd>H</kbd> Hint
              </>
            )}
          </button>
          <button title="Pause" aria-label="Pause" onClick={pause}>
            {touch ? (
              <Pause />
            ) : (
              <>
                <kbd>Esc</kbd> Pause
              </>
            )}
          </button>
        </div>
      </header>
      <div className={'reticle' + (hud.aim ? ' valid' : '')} aria-hidden="true">
        <svg viewBox="0 0 50 50" fill="none">
          {!cake && (
            <>
              <path d="M19 8A18 18 0 0 0 8 31" stroke="#28aeff" strokeWidth={hud.portals & 1 ? 3.6 : 1.6} />
              <path d="M31 42A18 18 0 0 0 42 19" stroke="#ff8b25" strokeWidth={hud.portals & 2 ? 3.6 : 1.6} />
            </>
          )}
          <circle cx="25" cy="25" r={hud.aim ? 2.6 : 1.8} fill="white" />
        </svg>
      </div>
      {hud.damage > 0.02 && (
        <div
          className="damage-vignette"
          aria-hidden="true"
          style={{ opacity: Math.min(1, hud.damage) }}
        />
      )}
      {hud.health < 99 && !hud.reconstructing && (
        <div className="health-bar" role="status" aria-label={`Subject integrity ${hud.health}%`}>
          <span>INTEGRITY</span>
          <div className="health-track">
            <i style={{ width: `${Math.max(0, hud.health)}%` }} />
          </div>
          <b>{hud.health}%</b>
        </div>
      )}
      {hud.reconstructing && (
        <div className="reconstruct-banner" role="status">
          <span>{hud.reconstructReason || 'SUBJECT RECOVERY'}</span>
          <b>RECONSTRUCTING TEST SUBJECT...</b>
        </div>
      )}
      <div className="notices" aria-live="polite">
        {hud.notice && <div className="notification">{hud.notice}</div>}
        {hud.prompt && (
          <button className="interaction" onClick={() => game.command('use')}>
            {touch ? <Hand size={15} /> : <kbd>E</kbd>}
            {hud.prompt}
          </button>
        )}
        {hud.terminalOpen && (
          <div className="terminal-scroll-controls">
            <button
              type="button"
              className="scroll-btn"
              disabled={!hud.terminalCanUp}
              onClick={() => game.command('scrollUp')}
            >
              <ArrowUp size={15} /> Scroll Up
            </button>
            <button
              type="button"
              className="scroll-btn"
              disabled={!hud.terminalCanDown}
              onClick={() => game.command('scrollDown')}
            >
              <ArrowDown size={15} /> Scroll Down
            </button>
          </div>
        )}
      </div>
      {hud.hint ? (
        <button className="caption hint-caption" onClick={() => game.command('hint')}>
          <b>
            <Lightbulb size={16} />
            Iris / Hint
          </b>
          <span>{info.hint}</span>
          <small>{touch ? 'Tap to close / Reset in the pause menu' : 'H to close / R to reset'}</small>
        </button>
      ) : (
        captions &&
        hud.caption && (
          <div className="caption" role="status">
            <b>Iris</b> {hud.caption}
          </div>
        )
      )}
      {touch ? (
        <TouchControls game={game} carrying={hud.carrying} />
      ) : (
        <div className="hud-keys flex items-center">
          {!captured && (
            <>
              <kbd>Drag</kbd> Look <span />
            </>
          )}
          {level === 0 || cake ? (
            <>
              <kbd>WASD</kbd> Move <span />
              <kbd>E</kbd> Use <span />
              <kbd>P</kbd> Portfolio
            </>
          ) : (
            <>
              <MouseLeft size={19} color="#56c8ff" />
              <kbd>Q</kbd> Blue <span />
              <MouseRight size={19} color="#ff984a" />
              <kbd>F</kbd> Orange
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function PauseScreen({
  level,
  resume,
  reset,
  show,
  home,
}: {
  level: number
  resume: () => void
  reset: () => void
  show: (name: Panel) => void
  home: () => void
}) {
  return (
    <section className="game-interlude">
      <div className="interlude-content pause-menu">
        <div className="eyebrow flex items-center gap-3">
          <Stripes />
          {level === lastTest ? 'Bonus' : `Chamber ${number(level + 1)}`} / {chambers[level].name}
        </div>
        <h2>Paused</h2>
        <button className="primary" onClick={resume}>
          <Play fill="currentColor" size={18} />
          Resume <ArrowRight size={19} />
        </button>
        <button onClick={reset}>
          <RotateCcw size={17} />
          Restart chamber
        </button>
        <button onClick={() => show('portfolio')}>View portfolio</button>
        <button onClick={() => show('chambers')}>Chambers</button>
        <button onClick={() => show('controls')}>Controls</button>
        <button onClick={() => show('settings')}>Settings</button>
        <button onClick={home}>Main menu</button>
      </div>
    </section>
  )
}

export function Cleared({
  level,
  next,
  dossier,
  captions,
}: {
  level: number
  next: () => void
  dossier: () => void
  captions: boolean
}) {
  const info = chambers[level]
  return (
    <section className="game-interlude">
      <div className="interlude-content finish">
        <div className="eyebrow flex items-center gap-2">
          <Check size={20} />
          {level >= lastTest ? 'Tests complete' : `Chamber ${number(level + 1)} complete`}
        </div>
        <h2>{info.file}</h2>
        <p>{info.note}</p>
        {level === lastTest && captions && (
          <div className="mt-4 text-sm text-gray-200">
            <span className="eyebrow">Iris: </span>
            {info.solved}
          </div>
        )}
        <div className="finish-actions flex flex-wrap items-center">
          <button className="primary" onClick={next}>
            {level === lastTest ? 'Main menu' : level + 1 === lastTest ? 'Claim cake' : 'Next chamber'}{' '}
            <ArrowRight size={20} />
          </button>
          <button onClick={dossier}>
            <FolderOpen size={19} /> {info.tab === 4 ? 'Contact Yassir' : 'View ' + tabs[info.tab]}
          </button>
        </div>
      </div>
    </section>
  )
}

export function LoadingScreen({
  failure,
  home,
  percent,
  label,
}: {
  failure: string
  home: () => void
  percent?: number
  label?: string
}) {
  const hasProgress = typeof percent === 'number'
  return (
    <div className="loading absolute inset-0 flex flex-col justify-center items-center" role="status">
      <Brand />
      {failure ? (
        <>
          <p>{failure}</p>
          <button className="primary" onClick={home}>
            Main menu <ArrowRight size={19} />
          </button>
        </>
      ) : hasProgress ? (
        <>
          <div className="boot-progress-track">
            <i style={{ width: `${Math.max(4, Math.min(100, percent))}%` }} />
          </div>
          <p>
            {label || 'Loading facility assets...'} ({Math.round(percent)}%)
          </p>
        </>
      ) : (
        <>
          <div className="loader" />
          <p>{label || 'Preparing chamber'}</p>
        </>
      )}
    </div>
  )
}
