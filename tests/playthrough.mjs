import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 5187 }, logLevel: 'error' })
let browser
const failures = []
try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 840, height: 525 } })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text())
  })
  await page.goto(url)
  await page.waitForSelector('.game-nav')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.profile')
  for (const name of ['Projects', 'Experience', 'Skills', 'Contact']) {
    await page.getByRole('button', { name, exact: true }).click()
    assert.equal(await page.locator('.file-content').getAttribute('aria-label'), name)
  }
  const download = page.waitForEvent('download')
  await page.locator('.download').click()
  assert.match((await download).suggestedFilename(), /Benmoussa-CV.pdf$/)
  await page.keyboard.press('Escape')
  await page.locator('.sound').click()
  await page.reload()
  await page.waitForSelector('.game-nav')
  assert.equal(await page.locator('.sound').getAttribute('aria-pressed'), 'false')
  console.log('OK: keyboard menu, portfolio files, CV download, audio preference')

  // Use an isolated session and a fixed simulation clock rather than issuing
  // timing-sensitive mouse gestures. All movement goes through the body controller.
  const solved = await page.evaluate(async () => {
    const { createLab } = await import('/src/game/Lab.ts')
    const { Sound } = await import('/src/game/audio.ts')
    const canvas = document.createElement('canvas')
    const audio = new Sound()
    audio.configure({ ...audio.settings, sound: false })
    let completed = 0,
      file = -1
    const game = await createLab(canvas, audio, {
      hud() {},
      flash() {},
      file(index) {
        file = index
      },
      complete() {
        completed++
      },
      error(msg) {
        throw Error(msg)
      },
    })
    const input = game.input
    let room
    function check(condition, msg) {
      if (!condition) throw Error(`Room ${completed + 1}: ${msg}`)
    }
    function advance(ticks) {
      for (let j = 0; j < ticks; j++) room.step(1 / 90)
    }
    function walk(x, z, range = 0.36) {
      const pos = room.player.pos
      input.stickZ = -1
      let ticks = 0
      while (Math.hypot(pos.x - x, pos.z - z) > range && !room.finished) {
        input.yaw = Math.atan2(pos.x - x, pos.z - z)
        input.pitch = 0
        advance(1)
        check(++ticks < 425, `blocked en route to ${x}, ${z}`)
        if (room.player.cooldown > 0.25) break
      }
      input.stickZ = 0
      advance(25)
    }
    function shoot(id, color) {
      const { pos } = room.level.panels.find((s) => s.id === id)
      const p = room.player.pos
      input.yaw = Math.atan2(p.x - pos.x, p.z - pos.z)
      input.pitch = Math.atan2(pos.y - p.y - 0.69, Math.hypot(pos.x - p.x, pos.z - p.z))
      game.command(color)
      advance(28)
      check(room.portals.gates[color === 'blue' ? 0 : 1]?.face.id === id, `missed ${id}`)
    }
    function use() {
      game.command('use')
      advance(65)
    }
    function render() {
      room.render(game.renderer, game.aspect, 0.1, true)
    }
    try {
      for (let i = 0; i < 6; i++) {
        game.begin(i)
        room = game.chamber
        advance(75)
        check(room.player.grounded, 'no contact with floor')
        if (i === 0) {
          walk(4.29, 3.65)
          use()
          check(file === 0, 'portfolio terminal did not open')
          game.command('reset')
          advance(60)
          game.command('jump')
          advance(28)
          check(room.player.pos.y > 1.8, 'jump did not take off')
          advance(90)
          check(room.player.grounded, 'jump did not land')
          shoot('floor', 'blue')
          walk(4.75, 6.7)
          check(room.player.pos.z < -5, 'floor portal transfer failed')
          game.command('reset')
          advance(50)
          walk(-0.5, 6)
          use()
          walk(-4.7, 6)
          walk(-4.7, 3.42)
          check(room.player.pos.z > 2 && room.cube.pos.z < -8, 'grip did not project through opening')
          use()
          check(room.cube.pos.z < -8, 'remote drop returned the cube')
          game.command('reset')
          advance(50)
          walk(-0.5, 6)
          use()
          walk(-4.7, 2.12)
          check(room.player.pos.z < -8 && room.cube.pos.z < -5, 'cube lost in portal')
          walk(6.87, -8.88)
          use()
        } else if (i === 1) {
          walk(0, 0.3)
          shoot('laser', 'blue')
          shoot('target', 'orange')
        } else if (i === 2) {
          shoot('bridge', 'orange')
          shoot('projector', 'blue')
          walk(-1, 6.42)
          use()
          walk(0, 2)
          walk(0, -5.75)
          walk(1, -6)
          use()
        } else if (i === 3) {
          walk(1, 6.8)
          use()
          walk(3, 4.56)
          use()
          shoot('cap', 'orange')
          shoot('gallery', 'blue')
          walk(-3.4, 4.45, 0.72)
          advance(240)
          check(room.player.pos.y > 4.55 && room.player.pos.z < -4, 'lift failed to deliver player')
        } else if (i === 4) {
          shoot('pier', 'blue')
          shoot('laser', 'orange')
          walk(-1.3, 7)
          use()
          walk(-5.1, 4.1)
          walk(-2, -7.2)
          walk(-0.3, -6.65)
          use()
          check(!room.hud.powered, 'switch alone bypassed final relay')
          shoot('laser', 'orange')
          shoot('target', 'blue')
        } else {
          walk(0, 2.64)
          use()
        }
        render()
        if (i < 5) {
          check(room.hud.powered, 'circuit not powered')
          walk(room.level.exit.x, -10.65)
        }
        check(completed === i + 1, 'exit did not register')
      }
      return completed
    } finally {
      game.dispose()
      audio.dispose()
    }
  })
  assert.equal(solved, 6)
  console.log(
    'OK: terminal, Ammo.js jump, floor and wall portals, remote grip, cube transport, laser, bridge, lift, final relay, cake',
  )

  await page.locator('.game-link').first().click()
  await page.waitForSelector('.hud')
  await page.keyboard.press('h')
  await page.waitForSelector('.hint-caption')
  await page.keyboard.press('p')
  await page.waitForSelector('.profile')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.pause-menu')
  await page.locator('.pause-menu button').last().click()
  await page.waitForSelector('.game-nav')
  assert.deepEqual(failures, [])
  console.log('OK: WebGL game start, hint, portfolio shortcut, pause, return to menu')
} finally {
  await browser?.close()
  await server.close()
}
