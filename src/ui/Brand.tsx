import { useEffect, useState } from 'react'
import { Mail, Maximize, Minimize, VolumeX } from 'lucide-react'
import { contact } from '../content'

export function Mark() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
      <path d="M24 0 45 12 24 24 3 12ZM2 15l20 11.5V48L2 36.5ZM46 15 26 26.5V48l20-11.5Z" />
      <path fill="#111417" d="m14 11 3.4-2 6.6 3.8L30.6 9l3.4 2-10 5.8ZM8 23l8.5 4.9V32L8 27Z" />
    </svg>
  )
}

export function Brand() {
  return (
    <div className="brand flex items-center" aria-label="YB Labs">
      <Mark />
      <span>
        YB <b>LABS</b>
      </span>
    </div>
  )
}

export function Stripes() {
  return (
    <span className="stripes" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

export function Tools({ sound, toggle }: { sound: boolean; toggle: () => void }) {
  const [full, setFull] = useState(false)
  useEffect(() => {
    function sync() {
      setFull(!!document.fullscreenElement)
    }
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const expand = () => {
    if (full) void document.exitFullscreen().catch(() => {})
    else void document.documentElement.requestFullscreen().catch(() => {})
  }
  return (
    <div className="tools flex items-center">
      <button
        className="sound flex items-center"
        aria-pressed={sound}
        onClick={toggle}
        title={sound ? 'Mute audio' : 'Enable audio'}
      >
        {sound ? (
          <span className="wave" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <VolumeX size={20} />
        )}
        Sound {sound ? 'on' : 'off'}
      </button>
      {document.fullscreenEnabled && (
        <>
          <span className="tool-divider" />
          <button
            className="expand"
            onClick={expand}
            aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={full ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {full ? <Minimize size={21} /> : <Maximize size={21} />}
          </button>
        </>
      )}
    </div>
  )
}

export function GitHub() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
      <path d="M12 .65a11.62 11.62 0 0 0-3.67 22.64c.58.1.79-.25.79-.56l-.01-2.17c-3.23.7-3.91-1.38-3.91-1.38-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.78 1.19 1.78 1.19 1.03 1.78 2.72 1.26 3.38.97.11-.75.41-1.26.74-1.55-2.58-.29-5.29-1.29-5.29-5.74 0-1.27.45-2.31 1.19-3.12-.12-.29-.52-1.47.11-3.07 0 0 .98-.31 3.2 1.19a11.06 11.06 0 0 1 5.82 0c2.21-1.5 3.19-1.19 3.19-1.19.64 1.6.24 2.78.12 3.07a4.5 4.5 0 0 1 1.19 3.12c0 4.46-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.62 11.62 0 0 0 12 .65Z" />
    </svg>
  )
}
export function LinkedIn() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
      <path
        fillRule="evenodd"
        d="M3.5 1.5h17a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2Zm1.2 7.9v9.9h3.1V9.4Zm1.55-5.05a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM10 9.4v9.9h3.08v-4.91c0-1.31.26-2.57 1.85-2.57 1.57 0 1.62 1.48 1.62 2.66v4.82h3.08v-5.44c0-2.67-.58-4.69-3.68-4.69-1.49 0-2.49.8-2.89 1.56h-.04V9.4Z"
      />
    </svg>
  )
}

export function Social() {
  return (
    <nav className="social flex items-center" aria-label="Contact Yassir">
      <a href={contact.github} target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub">
        <GitHub />
      </a>
      <a href={contact.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn">
        <LinkedIn />
      </a>
      <a href={'mailto:' + contact.email} aria-label="Email Yassir" title="Email Yassir">
        <Mail size={23} strokeWidth={2.1} />
      </a>
    </nav>
  )
}
