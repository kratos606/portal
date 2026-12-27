import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronsRight,
  CornerDownLeft,
  FolderOpen,
  Grid2X2,
  Keyboard,
  Play,
  RotateCcw,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { Brand, Social, Stripes, Tools } from './Brand'
import Artwork from './Artwork'
import type { Sound } from '../game/audio'
import { lastTest } from '../content'

export type Panel = 'portfolio' | 'settings' | 'controls' | 'chambers'
export type MenuAction = Panel | 'continue' | 'new'

type MenuProps = {
  audio: Sound
  enabled: boolean
  toggle: () => void
  onAction: (action: MenuAction) => void
  active: boolean
  progress: number
}

export default function Menu({ audio, enabled, toggle, onAction, active, progress }: MenuProps) {
  const items: [MenuAction, string, LucideIcon][] =
    progress > 0
      ? [
          ['continue', progress >= lastTest ? 'Continue (Cake)' : 'Continue', Play],
          ['new', 'New game', RotateCcw],
          ['portfolio', 'View portfolio', FolderOpen],
          ['chambers', 'Chambers', Grid2X2],
          ['controls', 'Controls', Keyboard],
          ['settings', 'Settings', Settings],
        ]
      : [
          ['new', 'New game', Play],
          ['portfolio', 'View portfolio', FolderOpen],
          ['controls', 'Controls', Keyboard],
          ['settings', 'Settings', Settings],
        ]
  const [selected, select] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (!active) return
    function navigate(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        const dir = e.key === 'ArrowDown' ? 1 : -1
        const i = (selected + dir + items.length) % items.length
        select(i)
        buttons.current[i]?.focus({ preventScroll: true })
        audio.wake()
        audio.hover()
      } else if (
        e.key === 'Enter' &&
        (e.target === document.body ||
          e.target === document.documentElement ||
          buttons.current.includes(e.target as HTMLButtonElement))
      ) {
        e.preventDefault()
        buttons.current[selected]?.click()
      }
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [active, selected, items.length, audio])

  return (
    <main className="menu-screen absolute inset-0 overflow-hidden">
      <Artwork />
      <header className="front-header flex items-center justify-between">
        <Brand />
        <Tools sound={enabled} toggle={toggle} />
      </header>
      <div className={'home-focus' + (progress ? ' has-progress' : '')}>
        <div className="nameplate">
          <h1>
            Yassir
            <br />
            Benmoussa
          </h1>
          <p className="occupation flex items-center">
            <Stripes />
            Full-Stack Software Engineer
          </p>
        </div>
        <nav
          className="game-nav"
          aria-label="Main menu"
          onMouseLeave={() => {
            if (!buttons.current.includes(document.activeElement as HTMLButtonElement)) select(0)
          }}
        >
          {items.map(([action, name, Icon], i) => (
            <button
              key={action}
              ref={(el) => {
                buttons.current[i] = el
              }}
              className={'game-link' + (selected === i ? ' selected' : '')}
              onMouseEnter={() => {
                select(i)
                if (i !== selected) audio.hover()
              }}
              onFocus={() => select(i)}
              onClick={() => onAction(action)}
            >
              <Icon
                size={22}
                strokeWidth={action === 'continue' || (action === 'new' && progress === 0) ? 1.3 : 1.85}
                fill={action === 'continue' || (action === 'new' && progress === 0) ? 'currentColor' : 'none'}
              />
              <span>{name}</span>
              <ChevronsRight className="link-tail" size={22} strokeWidth={2.15} />
            </button>
          ))}
        </nav>
      </div>
      <footer className="front-footer flex items-center justify-between">
        <Social />
        <div aria-hidden="true" className="key-legend flex items-center">
          <kbd>
            <ArrowUp />
          </kbd>
          <kbd>
            <ArrowDown />
          </kbd>
          <span>Navigate</span>
          <kbd>
            <CornerDownLeft />
          </kbd>
          <span>Select</span>
        </div>
      </footer>
    </main>
  )
}
