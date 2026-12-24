import { describe, expect, it } from 'vitest'
import { diffShow, EMPTY_OUTBOX, firstPairing, onHello, onShow, outputForScreen, patchFromWire, queuePatch, reconnectDelay, showToWire, unlink, type Show } from './link'
import type { ShowWire } from './protocol'

const NOW = 1_000_000
const wall: ShowWire = { visualId: 'aurora', playing: true, blackout: false, sleepInMs: null, sinceSwitchMs: 4000 }
const phone: Show = { visualId: 'golden-hour', playing: true, blackout: false, sleepAt: null }
const linked = onHello(EMPTY_OUTBOX, 0, wall, NOW).outbox

describe('hello del proyector', () => {
  it('sin cambios pendientes adopta lo que muestra la pared y no envía nada', () => {
    const step = onHello(EMPTY_OUTBOX, 0, wall, NOW)
    expect(step.send).toBeUndefined()
    expect(step.adopt).toEqual({ visualId: 'aurora', playing: true, blackout: false, sleepAt: null, switchedAt: NOW - 4000 })
  })

  it('con cambios pendientes los envía y no adopta hasta que se confirmen', () => {
    const queued = queuePatch(EMPTY_OUTBOX, { blackout: true }, NOW)
    expect(queued.send).toBeUndefined()
    const step = onHello(queued.outbox, 0, wall, NOW)
    expect(step.adopt).toBeUndefined()
    expect(step.send).toEqual({ t: 'show-set', seq: NOW, patch: { blackout: true } })
    const acked = onShow(step.outbox, NOW, { ...wall, blackout: true }, NOW)
    expect(acked.adopt).toMatchObject({ visualId: 'aurora', blackout: true })
    expect(acked.outbox.pending).toBeNull()
  })

  it('en el primer emparejamiento envía el show completo del iPhone', () => {
    const step = onHello(firstPairing(phone), 0, wall, NOW)
    expect(step.adopt).toBeUndefined()
    expect(step.send?.patch).toEqual({ visualId: 'golden-hour', playing: true, blackout: false, sleepInMs: null })
  })
})

describe('show del proyector', () => {
  it('adopta la rotación cuando no hay toques sin confirmar', () => {
    expect(onShow(linked, 0, { ...wall, visualId: 'nebula' }, NOW).adopt?.visualId).toBe('nebula')
  })

  it('un eco tardío no revierte un toque más nuevo', () => {
    const first = queuePatch(linked, { visualId: 'nebula' }, NOW)
    const second = queuePatch(first.outbox, { visualId: 'hypnotic' }, NOW)
    const late = onShow(second.outbox, first.send!.seq, { ...wall, visualId: 'nebula' }, NOW)
    expect(late.adopt).toBeUndefined()
    expect(late.outbox.pending).toEqual({ visualId: 'hypnotic' })
    expect(onShow(late.outbox, second.send!.seq, { ...wall, visualId: 'hypnotic' }, NOW).adopt?.visualId).toBe('hypnotic')
  })

  it('un corte antes de la confirmación conserva los cambios y los reenvía juntos', () => {
    let o = queuePatch(linked, { visualId: 'nebula' }, NOW).outbox
    o = queuePatch(o, { blackout: true }, NOW).outbox
    o = unlink(o)
    o = queuePatch(o, { visualId: 'hypnotic' }, NOW).outbox
    const step = onHello(o, 0, wall, NOW)
    expect(step.send?.patch).toEqual({ visualId: 'hypnotic', blackout: true })
    expect(onShow(step.outbox, step.send!.seq, wall, NOW).outbox.pending).toBeNull()
  })

  it('no repite un toque que el proyector ya aplicó aunque se perdiera la confirmación', () => {
    const tapped = queuePatch(linked, { visualId: 'nebula' }, NOW)
    const step = onHello(unlink(tapped.outbox), tapped.send!.seq, wall, NOW + 9_000_000)
    expect(step.send).toBeUndefined()
    expect(step.adopt?.visualId).toBe('aurora')
    const later = queuePatch(unlink(tapped.outbox), { blackout: true }, NOW).outbox
    expect(onHello(later, tapped.send!.seq, wall, NOW).send?.patch).toMatchObject({ blackout: true })
  })

  it('tras reconectar sin pendientes sigue adoptando la rotación de la conexión nueva', () => {
    const tapped = queuePatch(linked, { visualId: 'nebula' }, NOW)
    const acked = onShow(tapped.outbox, tapped.send!.seq, wall, NOW).outbox
    const again = onHello(unlink(acked), 0, wall, NOW).outbox
    expect(onShow(again, 0, { ...wall, visualId: 'eter' }, NOW).adopt?.visualId).toBe('eter')
  })
})

describe('temporizador de apagado', () => {
  it('guarda la hora absoluta y envía lo que falta en el momento de enviar', () => {
    const queued = queuePatch(EMPTY_OUTBOX, { sleepAt: NOW + 60_000 }, NOW).outbox
    expect(onHello(queued, 0, wall, NOW + 20_000).send?.patch).toEqual({ sleepInMs: 40_000 })
  })

  it('si venció sin conexión se descarta y el resto de los cambios se envía', () => {
    const queued = queuePatch(EMPTY_OUTBOX, { sleepAt: NOW + 60_000 }, NOW).outbox
    const alone = onHello(queued, 0, wall, NOW + 90_000)
    expect(alone.send).toBeUndefined()
    expect(alone.adopt?.blackout).toBe(false)
    const both = queuePatch(queued, { playing: false }, NOW).outbox
    expect(onHello(both, 0, wall, NOW + 90_000).send?.patch).toEqual({ playing: false })
  })

  it('distingue cancelar el temporizador de no tocarlo', () => {
    expect(patchFromWire({ sleepInMs: null }, NOW)).toEqual({ sleepAt: null })
    expect(patchFromWire({ playing: false }, NOW)).toEqual({ playing: false })
    expect(patchFromWire({ sleepInMs: 5000 }, NOW)).toEqual({ sleepAt: NOW + 5000 })
  })

  it('llega al otro reloj con la misma duración restante', () => {
    const wire = showToWire({ ...phone, sleepAt: NOW + 5000, switchedAt: NOW - 700 }, NOW)
    expect(wire).toMatchObject({ sleepInMs: 5000, sinceSwitchMs: 700 })
    expect(onHello(EMPTY_OUTBOX, 0, wire, 50).adopt).toMatchObject({ sleepAt: 5050, switchedAt: -650 })
  })
})

it('diffShow devuelve solo lo que cambió', () => {
  expect(diffShow(phone, phone)).toBeNull()
  expect(diffShow({ ...phone, sleepAt: 9 }, { ...phone, playing: false })).toEqual({ playing: false, sleepAt: null })
})

it('la espera entre reintentos crece hasta un tope', () => {
  expect([0, 1, 2].map(reconnectDelay)).toEqual([1000, 2000, 4000])
  expect(reconnectDelay(50)).toBe(15_000)
})

describe('salida ajustada a la pantalla del proyector', () => {
  const hd = { width: 1280, height: 720 }
  it('no cambia si la relación ya coincide', () => {
    expect(outputForScreen(hd, { width: 1920, height: 1080 })).toBeNull()
    expect(outputForScreen(hd, { width: 1281, height: 721 })).toBeNull()
  })
  it('usa la pantalla si la relación difiere', () => {
    expect(outputForScreen(hd, { width: 1280, height: 800 })).toEqual({ width: 1280, height: 800 })
  })
  it('respeta los límites del esquema sin deformar', () => {
    expect(outputForScreen(hd, { width: 10_240, height: 7680 })).toEqual({ width: 5760, height: 4320 })
    expect(outputForScreen(hd, { width: 100, height: 100 })).toEqual({ width: 160, height: 160 })
  })
})
