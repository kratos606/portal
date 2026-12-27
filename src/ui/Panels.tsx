import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Lock,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react'
import { chambers, contact, experience, lastTest, number, projects, skills, tabs } from '../content'
import { defaults, type Settings } from '../game/audio'
import { GitHub, LinkedIn, Stripes } from './Brand'

export function PanelWindow({
  title,
  close,
  children,
  portfolio = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  portfolio?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="panel-title"
      className={portfolio ? 'dossier' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="panel-layout">
        <header className="panel-header flex items-center">
          <Stripes />
          <h2 id="panel-title">{title}</h2>
          {portfolio && (
            <a href="./Yassir-Benmoussa-CV.pdf" className="download inline-action" download>
              <Download size={16} />
              <span>Download </span>CV
            </a>
          )}
          <button onClick={close} className="close-button" aria-label="Close" title="Close (Esc)">
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function Profile({ contactMe }: { contactMe: () => void }) {
  return (
    <div className="profile">
      <p className="eyebrow">Full-Stack Software Engineer</p>
      <h3>Yassir Benmoussa</h3>
      <span className="location flex items-center gap-1.5">
        <MapPin size={15} /> Mekn&egrave;s, Morocco
      </span>
      <p>
        I build web applications, 3D and AR tools, and AI systems. My work spans everything from browser-based
        modeling to booking engines and search pipelines.
      </p>
      <p>
        I don't need to know every answer on day one. I find the hardest unknown, build a small test, and keep
        going until the solution works for the people using it.
      </p>
      <button className="inline-action" onClick={contactMe}>
        Get in touch <ArrowRight size={17} />
      </button>
      <div className="profile-info">
        <section>
          <h4>Education</h4>
          <p>
            Specialized Technician, Software Development
            <br />
            ISTAG Bab Tizimi, 2020 - 2022
          </p>
          <p>
            Life and Earth Sciences Baccalaureate
            <br />
            Ibn El Haytam High School, 2020
          </p>
        </section>
        <section>
          <h4>Languages</h4>
          <p>
            Arabic (native)
            <br />
            French (fluent)
            <br />
            English (professional)
          </p>
        </section>
      </div>
    </div>
  )
}

function Projects() {
  return (
    <div className="file-list">
      {projects.map((project, i) => (
        <section className="project-entry" key={project.name}>
          <span className="file-index">{number(i + 1)}</span>
          <div>
            <h3>{project.name}</h3>
            <p>{project.description}</p>
            <p className="project-tools">{project.tools}</p>
          </div>
          <div className="project-links">
            <a
              className="inline-action"
              target="_blank"
              rel="noreferrer"
              href={`${contact.github}/${project.repo}`}
            >
              Source <ArrowUpRight size={16} />
            </a>
            {project.demo && (
              <a className="inline-action" target="_blank" rel="noreferrer" href={project.demo}>
                Demo <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}

function Work() {
  return (
    <div className="file-list">
      {experience.map((exp, i) => (
        <details className="work-entry" key={exp.company} open={i === 0}>
          <summary>
            <div>
              <h3>{exp.company}</h3>
              <p>{exp.title}</p>
            </div>
            <time>{exp.dates}</time>
            <ChevronDown size={19} />
          </summary>
          <ul>
            {exp.details.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  )
}

function Skills() {
  return (
    <dl className="file-list skills">
      {skills.map(([name, list]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{list}</dd>
        </div>
      ))}
      <div>
        <dt>Interests</dt>
        <dd>AR and 3D tools, machine learning, game development, developer tools, open source</dd>
      </div>
    </dl>
  )
}

function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2400)
    } catch {
      window.prompt('Copy email address', contact.email)
    }
  }
  return (
    <section className="contact-page">
      <p className="eyebrow">Mekn&egrave;s, Morocco</p>
      <h3>Have a challenge for me?</h3>
      <p>Tell me what you want to build, or what is getting in the way.</p>
      <div className="contact-methods">
        <div className="flex items-center">
          <a href={`mailto:${contact.email}`}>
            <Mail size={21} />
            {contact.email}
          </a>
          <button className="copy" aria-label={copied ? 'Email copied' : 'Copy email'} onClick={copy}>
            {copied ? (
              <>
                <Check size={17} />
                <span>Copied</span>
              </>
            ) : (
              <Copy size={17} />
            )}
          </button>
        </div>
        <a href="tel:+212619334695">
          <Phone size={21} />
          {contact.phone}
        </a>
        <a target="_blank" rel="noreferrer" href={contact.github}>
          <GitHub /> GitHub <ArrowUpRight size={16} />
        </a>
        <a target="_blank" rel="noreferrer" href={contact.linkedin}>
          <LinkedIn /> LinkedIn <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  )
}

export function Portfolio({ initial }: { initial: number }) {
  const [tab, setTab] = useState(initial)
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    nav.current?.children[tab].scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab])
  return (
    <>
      <nav ref={nav} aria-label="Portfolio sections" className="portfolio-nav flex">
        {tabs.map((title, i) => (
          <button key={title} aria-current={tab === i ? 'page' : undefined} onClick={() => setTab(i)}>
            {title}
          </button>
        ))}
      </nav>
      <article className="file-content panel-scroll" key={tab} aria-label={tabs[tab]}>
        {tab === 0 ? (
          <Profile contactMe={() => setTab(4)} />
        ) : tab === 1 ? (
          <Projects />
        ) : tab === 2 ? (
          <Work />
        ) : tab === 3 ? (
          <Skills />
        ) : (
          <Contact />
        )}
      </article>
    </>
  )
}

const desktopKeys = [
  ['Move', 'W A S D'],
  ['Look', 'Mouse / arrows'],
  ['Blue portal', 'Left click / Q'],
  ['Orange portal', 'Right click / F'],
  ['Jump', 'Space'],
  ['Pick up / drop / interact', 'E'],
  ['Chamber hint', 'H'],
  ['Reset chamber', 'R'],
  ['Portfolio', 'P'],
  ['Pause', 'Esc'],
]
const touchKeys = [
  ['Move', 'Left stick'],
  ['Look', 'Swipe scene'],
  ['Fire a portal', 'Blue / orange ring'],
  ['Jump', 'Up arrow'],
  ['Pick up / drop / interact', 'Hand'],
  ['Chamber hint', 'Light bulb'],
  ['Pause / reset', 'Pause menu'],
]

export function Controls({ touch }: { touch: boolean }) {
  const [mobile, setMobile] = useState(touch)
  return (
    <div className="panel-scroll controls-content">
      <div className="input-picker flex items-center">
        <button aria-pressed={!mobile} onClick={() => setMobile(false)}>
          Keyboard &amp; mouse
        </button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}>
          Touch
        </button>
      </div>
      <div>
        {(mobile ? touchKeys : desktopKeys).map(([name, binding]) => (
          <div key={name} className="option">
            <span>{name}</span>
            <kbd>{binding}</kbd>
          </div>
        ))}
      </div>
      <p>
        Aim at white panels with black corner marks. Walk through either portal to emerge from the other. Use the
        terminals to open portfolio files.{!mobile && ' If the mouse is not captured, drag to look around.'}
      </p>
    </div>
  )
}

type ToggleKey = 'sound' | 'voice' | 'captions' | 'invert'
export function Options({ settings, change }: { settings: Settings; change: (next: Settings) => void }) {
  const toggle = (label: string, key: ToggleKey) => (
    <div className="option">
      <label htmlFor={key}>{label}</label>
      <button
        className="switch"
        id={key}
        role="switch"
        aria-checked={settings[key]}
        onClick={() =>
          change({
            ...settings,
            [key]: !settings[key],
            ...(key === 'sound' && !settings.volume && { volume: defaults.volume }),
          })
        }
      >
        <i />
      </button>
    </div>
  )
  const slider = (label: string, key: 'volume' | 'sensitivity', min: number, max: number) => (
    <div className="option">
      <label htmlFor={key}>{label}</label>
      <div className="slider">
        <input
          id={key}
          type="range"
          min={min}
          max={max}
          step="0.05"
          value={settings[key]}
          onChange={(e) =>
            change({
              ...settings,
              [key]: Number(e.target.value),
              ...(key === 'volume' && { sound: Number(e.target.value) > 0 }),
            })
          }
        />
        <output>{Math.round(settings[key] * 100)}%</output>
      </div>
    </div>
  )
  return (
    <div className="panel-scroll settings-content">
      {toggle('Sound', 'sound')}
      {slider('Volume', 'volume', 0, 1)}
      {toggle('Iris voice', 'voice')}
      {toggle('Subtitles', 'captions')}
      {slider('Look sensitivity', 'sensitivity', 0.2, 2)}
      {toggle('Invert vertical look', 'invert')}
      <div className="option">
        <label htmlFor="quality">Graphics quality</label>
        <select
          id="quality"
          value={settings.quality}
          onChange={(e) => change({ ...settings, quality: e.target.value as Settings['quality'] })}
        >
          <option>Auto</option>
          <option>Low</option>
          <option>High</option>
        </select>
      </div>
      <button className="text-button" onClick={() => change(defaults)}>
        Restore defaults
      </button>
    </div>
  )
}

export function Chambers({ progress, jump }: { progress: number; jump: (level: number) => void }) {
  return (
    <div className="panel-scroll chamber-list">
      {chambers.map((ch, i) => (
        <button key={ch.name} disabled={i > progress} onClick={() => jump(i)}>
          <span className="file-index">{i === lastTest ? '+' : number(i + 1)}</span>
          <span>{i === lastTest && i > progress ? 'Bonus chamber' : ch.name}</span>
          {i > progress ? <Lock size={17} /> : i < progress ? <Check size={19} /> : <ArrowRight size={19} />}
        </button>
      ))}
    </div>
  )
}
