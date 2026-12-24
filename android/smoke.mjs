/**
 * Drives the installed debug app in an emulator. Expects the web on localhost:4173/ambient/ and one device in adb.
 * The API 33 image ships a WebView from 2022, close to what a projector without Play Store may have.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { _android } from '@playwright/test'

const APP = 'io.github.emcarlos.ambient'
const SHOTS = 'android/build/smoke'
mkdirSync(SHOTS, { recursive: true })
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const launch = () => adb('shell', 'am', 'start', '-W', '-n', `${APP}/.WallActivity`)

/** The corner is outside every demo surface, so anything but black there is light the wall should not get. */
function corner() {
  const raw = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 64 * 1024 * 1024 })
  const at = 16 + (5 * raw.readUInt32LE(0) + 5) * 4
  return [...raw.subarray(at, at + 3)]
}
const isBlack = () => corner().every((c) => c === 0)

async function until(what, check, ms = 60_000) {
  const end = Date.now() + ms
  let last
  while (Date.now() < end) {
    try { if (await check()) { console.log('ok:', what); return } } catch (e) { last = e }
    await wait(500)
  }
  throw new Error(`timed out: ${what}`, { cause: last })
}

// Restarts adbd, so it has to come before anything that holds a connection.
adb('root')
await wait(3000)
adb('wait-for-device')
adb('reverse', 'tcp:4173', 'tcp:4173')
adb('logcat', '-c')
launch()
const [device] = await _android.devices()
const shot = (name) => device.screenshot({ path: `${SHOTS}/${name}.png` })
/** Playwright lists the WebView of a killed process for a while, so the pid decides. */
async function open() {
  let view
  await until('the app has a WebView', () => {
    const pid = Number(adb('shell', 'pidof', APP).trim())
    view = device.webViews().find((w) => w.pid() === pid)
    return !!view
  })
  return view.page()
}

try {
  let page = await open()
  console.log(await page.evaluate(() => navigator.userAgent))
  const root = () => page.getByTestId('receiver-root')
  await until('the receiver draws', () => page.evaluate(() => !!document.querySelector('[data-testid=receiver-root] canvas')))
  await until('it registers and shows its code', () => page.evaluate(() => /[A-Z0-9]{3}.?[A-Z0-9]{3}/.test(document.body.innerText)))
  assert.doesNotMatch(await root().innerText(), /WebGL 2 no disponible|No se pudo iniciar/)
  await shot('1-code')

  const size = adb('shell', 'wm', 'size').match(/(\d+)x(\d+)/).slice(1).map(Number).sort((a, b) => b - a)
  const web = await page.evaluate(() => [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio])
  console.log('screen', size, 'web', web)
  assert.ok(web.every((v, i) => Math.abs(v - size[i]) <= 4), 'the web does not cover the whole screen')
  assert.match(adb('shell', 'dumpsys', 'window'), /KEEP_SCREEN_ON/, 'the screen may turn off')

  // As if an iPhone had paired: the wall must show no text until OK is pressed.
  await page.evaluate(() => {
    const key = 'ambient:receiver:v1'
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), paired: true }))
  })
  await wait(2000)
  adb('shell', 'am', 'force-stop', APP)
  launch()
  page = await open()
  await until('paired, it starts with no text', async () => (await root().innerText()).trim() === '')
  await until('the wall is black outside the surfaces', isBlack)
  await shot('2-wall')
  adb('shell', 'input', 'keyevent', 'KEYCODE_DPAD_CENTER')
  await until('OK on the remote shows the code', async () => (await root().innerText()).trim() !== '', 15_000)
  await until('the code is painted', () => !isBlack(), 15_000)
  await shot('3-ok')
  adb('shell', 'input', 'keyevent', 'KEYCODE_DPAD_CENTER')
  await until('OK again leaves the wall black', isBlack, 15_000)

  adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
  await wait(3500)
  assert.match(adb('shell', 'dumpsys', 'activity', 'activities'), new RegExp(`ResumedActivity.*${APP}`), 'one Back press closed the app')

  const renderer = adb('shell', 'ps', '-A', '-o', 'PID,NAME').split('\n').find((l) => /sandboxed_process/.test(l))
  if (renderer) {
    adb('shell', 'kill', '-9', renderer.trim().split(/\s+/)[0])
    await wait(10_000)
    assert.ok(adb('shell', 'pidof', APP).trim(), 'losing the page process closed the app')
    await shot('4-after-kill')
    assert.deepEqual(corner(), [0, 0, 0], 'the wall is not black after losing the page process')
    console.log('ok: it survives losing the page process')
  } else console.log('skipped: this WebView has no separate process')
} catch (e) {
  await shot('failure').catch(() => undefined)
  console.log(adb('logcat', '-d', '-t', '400'))
  throw e
} finally {
  await device.close()
}
