export type Action =
  | 'jump'
  | 'use'
  | 'hint'
  | 'blue'
  | 'orange'
  | 'reset'
  | 'camera'
  | 'scrollUp'
  | 'scrollDown'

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
  thirdPerson: boolean
  health: number
  damage: number
  reconstructing: boolean
  reconstructReason: string
  terminalOpen: boolean
  terminalCanUp: boolean
  terminalCanDown: boolean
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
  thirdPerson: false,
  health: 100,
  damage: 0,
  reconstructing: false,
  reconstructReason: '',
  terminalOpen: false,
  terminalCanUp: false,
  terminalCanDown: false,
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
