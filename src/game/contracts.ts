export type Action = 'jump' | 'use' | 'hint' | 'blue' | 'orange' | 'reset'
export interface Hud {
  objective: string
  prompt: string
  caption: string
  notice: string
  carrying: boolean
  powered: boolean
  aim: boolean
  portals: number
  hint: boolean
}

export const initialHud: Hud = {
  objective: '',
  prompt: '',
  caption: '',
  notice: '',
  carrying: false,
  powered: false,
  aim: false,
  portals: 0,
  hint: false,
}

export interface GameEvents {
  hud: (value: Hud) => void
  flash: (color: string) => void
  complete: () => void
  file: (section: number) => void
  error: (message: string) => void
}

export interface Session {
  begin: (level: number) => void
  pause: (value: boolean) => void
  move: (x: number, z: number) => void
  command: (action: Action) => void
  dispose: () => void
}
