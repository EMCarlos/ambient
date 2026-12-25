import { describe, expect, it } from 'vitest'
import { createKitchenDemo } from '@/profiles/kitchenDemo'
import { generateCode, normalizeCode, pairCodeFrom, parseMessage, PROTOCOL_VERSION } from './protocol'

const show = { visualId: 'aurora', playing: true, blackout: false, sleepInMs: null, sinceSwitchMs: 10 }

describe('protocolo v2', () => {
  it('acepta los mensajes de escena, show y guía', () => {
    const profile = createKitchenDemo()
    const messages = [
      { t: 'hello', role: 'receiver', v: PROTOCOL_VERSION, screen: { width: 1280, height: 720 }, show },
      { t: 'scene', profile, pool: ['aurora', 'media:x'] },
      { t: 'show-set', seq: 1, patch: { sleepInMs: null } },
      { t: 'show', ack: 0, show },
      { t: 'guide', pattern: 'grid', borders: true },
    ]
    for (const m of messages) expect(parseMessage(m)).toMatchObject(m)
  })

  it('entiende la guía de un iPhone que aún no manda marcas ni esquinas', () => {
    expect(parseMessage({ t: 'guide', pattern: 'grid', borders: true })).toEqual({ t: 'guide', pattern: 'grid', borders: true, marks: false, surfaceId: null, corner: null, points: [] })
  })

  it('entiende el saludo de otra versión para poder avisar', () => {
    expect(parseMessage({ t: 'hello', role: 'receiver', v: 1 })).toMatchObject({ t: 'hello', role: 'receiver', v: 1 })
  })

  it('descarta el sync de la v1 y los valores inválidos', () => {
    expect(parseMessage({ t: 'sync', profile: createKitchenDemo(), playing: true, blackout: false })).toBeNull()
    expect(parseMessage({ t: 'show-set', seq: 0, patch: {} })).toBeNull()
    expect(parseMessage({ t: 'show', ack: 0, show: { ...show, sleepInMs: -1 } })).toBeNull()
    expect(parseMessage({ t: 'guide', pattern: 'fucsia', borders: true })).toBeNull()
    expect(parseMessage('ruido')).toBeNull()
  })

  it('los códigos generados son válidos y se normalizan', () => {
    const code = generateCode()
    expect(normalizeCode(` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `)).toBe(code)
    expect(normalizeCode('ABC10O')).toBeNull()
  })

  it('saca el código del QR del proyector y rechaza los demás QR', () => {
    expect(pairCodeFrom('https://emcarlos.github.io/ambient/#/home?connect=ABC234')).toBe('ABC234')
    expect(pairCodeFrom('abc234')).toBe('ABC234')
    expect(pairCodeFrom('https://example.com/?connect=')).toBeNull()
    expect(pairCodeFrom('https://example.com/ABC234')).toBeNull()
    expect(pairCodeFrom('WIFI:S:casa;T:WPA;P:clave;;')).toBeNull()
  })
})
