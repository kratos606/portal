/// <reference types="vite/client" />

declare module 'ammojs3/dist/ammo.wasm.js' {
  import type Ammo from 'ammojs3'
  const init: (config: { wasmBinary: ArrayBuffer }) => Promise<typeof Ammo>
  export default init
}
