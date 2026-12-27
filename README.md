# YB Labs

Yassir Benmoussa's portfolio and a first-person spatial puzzle game. The menu, CV, portfolio and settings work without launching WebGL. The game uses Three.js, Ammo.js (Bullet compiled to WebAssembly), and original procedural models.

## Run

Use Node.js 20.19 or newer and install dependencies with `npm ci`. Run `npm run dev` for development. Build with `npm run build` and serve the **whole** `dist/` directory over HTTP or HTTPS. The compiler inlines JS, CSS and the physics binary, but the PDF, art, maps and narration are separate local assets.

The game needs WebGL 2 and WebAssembly. To allow captured mouse movement in a sandboxed iframe, enable `allow-pointer-lock`. Dragging to look and the arrow keys also work without pointer lock. Fullscreen is optional. Sound starts after a user gesture. Iris uses the browser's English speech voices, with local audio files as a fallback. Credits are in `public/notices.txt`.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD | Left stick |
| Look | Mouse, drag or arrow keys | Swipe the scene |
| Blue / orange portal | Left / right mouse button or Q / F | Colored rings |
| Jump | Space | Up arrow |
| Carry, drop or use terminal | E | Hand |
| Hint | H | Light bulb |
| Restart | R | Pause menu |
| Portfolio | P or a file terminal | Pause menu or a file terminal |
| Pause | Escape | Pause icon |

White panels with corner markings accept portals. Progress is saved when a chamber is cleared. Saved progress and preferences use `yblabs.progress` and `yblabs.settings` in local storage. There is no account or server-side tracking.

## Where to edit

- `src/content.ts` contains the portfolio copy, social links, chamber titles, dialogue and hints. Replace `public/Yassir-Benmoussa-CV.pdf` if the French CV changes. Keep the recorded dialogue in `public/voice` in sync with the script.
- `src/App.tsx` owns the session and menu transitions. `src/ui` contains the artwork animation, portfolio, settings, controls and game HUD.
- `src/game/Lab.ts` owns the fixed-step loop, input, resize and cleanup. `Chamber.ts` coordinates interaction, movement, room rules and completion.
- `src/game/layout.ts` describes the collision solids, placement panels, and interactable positions. `physics.ts` owns Bullet native memory. `portals.ts` handles portal placement, projected grips, momentum and virtual cameras.
- `architecture.ts`, `infrastructure.ts`, `actors.ts`, `devices.ts`, `energy.ts`, and `cake.ts` build and animate the world. `audio.ts` controls synthesized effects, ambient sound and speech.

## Verification

Run `npx tsc --noEmit` and `npm run build`. For the game regression test, install Chromium once with `npx playwright install chromium` (or `npx playwright install --with-deps chromium` on Linux), then run `node tests/playthrough.mjs`. The test runs an isolated Vite server and browser. It checks the UI and drives the physics simulation through all five chambers and the bonus room with deterministic inputs.