import { chambers } from '../content'

const recordings = new Map<string, string>([
  ['Iris online.', 'preview'],
  ['Funnel online. Now think vertically.', 'lift'],
  ['Laser online. You can move both portals now.', 'link'],
  ['Avoid the laser. Thermal discouragement beams are calibrated to be mildly fatal.', 'laser'],
  ['The gap is much too wide to clear by just jumping. Use the portal device.', 'gap'],
  ['Reconstructing test subject. Try to stay intact this time.', 'reconstruct'],
])
chambers.forEach((ch, i) => {
  for (const key of ['intro', 'hint', 'solved'] as const) recordings.set(ch[key], `${i}-${key}`)
})

export const defaults = {
  sound: true,
  volume: 0.55,
  voice: true,
  captions: true,
  sensitivity: 1,
  invert: false,
  quality: 'Auto' as 'Auto' | 'Low' | 'High',
}
export type Settings = typeof defaults

export class Sound {
  settings = defaults
  private context?: AudioContext
  private master?: GainNode
  private bed?: GainNode
  private noise?: AudioBuffer
  private playing = false
  private speechId = 0
  private recorded?: AudioBufferSourceNode
  private voiceLevel?: GainNode
  private clips = new Map<string, AudioBuffer>()

  wake() {
    if (!this.settings.sound || typeof AudioContext === 'undefined') return
    try {
      if (this.context) {
        if (this.context.state === 'suspended') void this.context.resume()
        return
      }
      const ac = (this.context = new AudioContext())
      const master = (this.master = ac.createGain())
      master.connect(ac.destination)
      master.gain.value = this.settings.volume
      const noise = (this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate))
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const bed = (this.bed = ac.createGain())
      bed.gain.value = 0
      bed.connect(master)
      const air = ac.createBufferSource()
      air.buffer = noise
      air.loop = true
      const filter = ac.createBiquadFilter()
      filter.frequency.value = 330
      air.connect(filter).connect(bed)
      air.start()
      for (const hz of [55, 55.21, 110, 164.82]) {
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.frequency.value = hz
        g.gain.value = 0.08
        o.connect(g).connect(bed)
        o.start()
      }
      this.ambient(this.playing)
    } catch {
      /* Captions remain available without audio output. */
    }
  }

  configure(settings: Settings) {
    this.settings = settings
    if (this.context && this.master)
      this.master.gain.setTargetAtTime(settings.sound ? settings.volume : 0, this.context.currentTime, 0.015)
    if (this.context && this.voiceLevel)
      this.voiceLevel.gain.setTargetAtTime(Math.min(1, settings.volume + 0.2), this.context.currentTime, 0.03)
    if (!settings.sound || !settings.voice || !settings.volume) this.quiet()
  }

  ambient(enabled: boolean) {
    this.playing = enabled
    if (this.context && this.bed) this.bed.gain.setTargetAtTime(enabled ? 0.18 : 0, this.context.currentTime, 0.15)
  }

  private tone(hz: number, end: number, length: number, volume: number, delay = 0, type: OscillatorType = 'sine') {
    const ac = this.context
    if (!this.settings.sound || !ac || !this.master) return
    const t = ac.currentTime + delay
    const o = ac.createOscillator()
    const gain = ac.createGain()
    o.type = type
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(gain).connect(this.master)
    o.start(t)
    o.stop(t + length)
  }

  private air(hz: number, end: number, length: number, volume: number) {
    const ac = this.context
    if (!this.settings.sound || !ac || !this.master || !this.noise) return
    const source = ac.createBufferSource()
    const t = ac.currentTime
    source.buffer = this.noise
    const gain = ac.createGain()
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(hz, t)
    f.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + length)
    source.connect(f).connect(gain).connect(this.master)
    source.start(t, Math.random() * 0.3)
    source.stop(t + length)
  }

  hover() {
    this.tone(770, 690, 0.07, 0.05)
  }
  select() {
    this.tone(590, 590, 0.105, 0.09)
    this.tone(890, 890, 0.17, 0.08, 0.053)
  }
  step() {
    this.air(420, 90, 0.17, 0.22)
    this.tone(105 + Math.random() * 15, 42, 0.11, 0.085)
  }
  pick(up: boolean) {
    this.tone(up ? 230 : 390, up ? 680 : 90, 0.28, 0.13, 0, 'triangle')
    this.air(2200, 120, 0.2, 0.2)
  }
  shot(side: number) {
    const h = side ? 400 : 690
    this.air(4400, 140, 0.42, 0.45)
    this.tone(h, 65, 0.39, 0.24, 0, 'triangle')
    this.tone(h / 2, h * 1.5, 0.35, 0.16, 0.09)
    this.tone(125, 43, 0.36, 0.22)
  }
  transit() {
    this.air(175, 4200, 0.65, 0.64)
    this.tone(140, 820, 0.55, 0.14)
    this.tone(550, 70, 0.48, 0.14)
  }
  fail() {
    this.tone(204, 85, 0.23, 0.14, 0, 'triangle')
  }
  open() {
    this.air(2300, 210, 0.82, 0.26)
    this.tone(100, 42, 0.52, 0.15)
    this.select()
  }
  zap() {
    this.tone(185, 72, 0.14, 0.17, 0, 'sawtooth')
    this.tone(620, 210, 0.09, 0.08, 0.02, 'square')
  }
  reconstruct() {
    this.tone(110, 260, 0.45, 0.14, 0, 'triangle')
    this.tone(220, 520, 0.55, 0.1, 0.35, 'sine')
    this.tone(520, 780, 0.35, 0.08, 0.78, 'sine')
  }
  elevator() {
    // Pneumatic door lock + smooth ascending hydraulic hum
    this.air(1400, 180, 0.55, 0.24)
    this.tone(72, 138, 1.85, 0.18, 0.45, 'triangle')
    this.tone(144, 276, 1.85, 0.08, 0.45, 'sine')
    this.tone(520, 780, 0.35, 0.08, 0.12, 'sine')
  }
  pass() {
    ;[330, 494, 660, 784, 988].forEach((hz, i) => this.tone(hz, hz, 0.78, 0.11, i * 0.105))
  }

  private synthesize(text: string, id: number) {
    if (id !== this.speechId || typeof speechSynthesis === 'undefined') return
    try {
      const u = new SpeechSynthesisUtterance(text)
      const voices = speechSynthesis.getVoices()
      const pick =
        voices.find((v) => /Samantha|Zira|Google UK English Female|Serena|Karen|Moira/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en') && /female/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en'))
      if (!pick) return
      u.voice = pick
      u.lang = pick.lang || 'en-US'
      u.rate = 0.98
      u.pitch = 1.15
      u.volume = Math.min(1, this.settings.volume + 0.2)
      speechSynthesis.speak(u)
    } catch {
      /* Captions remain available without a speech engine. */
    }
  }

  private async playRecorded(text: string, id: number) {
    const name = recordings.get(text)
    if (!name || id !== this.speechId) return this.synthesize(text, id)
    if (!this.context) this.wake()
    const ac = this.context
    if (!ac) return this.synthesize(text, id)
    try {
      if (ac.state === 'suspended') await ac.resume()
      let buffer = this.clips.get(name)
      if (!buffer) {
        const res = await fetch(`./voice/${name}.mp3`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        buffer = await ac.decodeAudioData(await res.arrayBuffer())
        this.clips.set(name, buffer)
      }
      if (id !== this.speechId) return
      if (!this.voiceLevel) {
        this.voiceLevel = ac.createGain()
        this.voiceLevel.connect(ac.destination)
      }
      this.voiceLevel.gain.value = Math.min(1, this.settings.volume + 0.2)
      this.recorded = ac.createBufferSource()
      this.recorded.buffer = buffer
      this.recorded.connect(this.voiceLevel)
      this.recorded.start()
    } catch {
      this.synthesize(text, id)
    }
  }

  speak(text: string) {
    const { voice, volume, sound } = this.settings
    if (!sound || !voice || !volume) return
    this.quiet()
    const id = this.speechId
    if (recordings.has(text)) {
      void this.playRecorded(text, id)
    } else {
      this.synthesize(text, id)
    }
  }

  quiet() {
    this.speechId++
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    try {
      this.recorded?.stop()
    } catch {
      /* Already stopped. */
    }
    this.recorded = undefined
  }
  dispose() {
    this.quiet()
    void this.context?.close()
    this.context = undefined
    this.voiceLevel = undefined
  }
}
