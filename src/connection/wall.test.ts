import { describe, expect, it } from 'vitest'
import { IDLE, type ConnectionState } from './store'
import { wallNews, type Asked } from './wall'

const linked: ConnectionState = { ...IDLE, role: 'controller', status: 'connected', code: 'ABC234', paired: true, settled: true, latencyMs: 40, wallFps: 28 }
const show: Asked = { playing: true, blackout: false, visualIds: ['aurora'] }
const title = (c: Partial<ConnectionState>, s: Partial<Asked> = {}) => wallNews({ ...linked, ...c }, { ...show, ...s })?.title
const LOCK = 'Ya puedes bloquear el iPhone.'

describe('lo que Inicio dice de la pared', () => {
  it('con la pared dibujando y el último toque confirmado, invita a bloquear el iPhone', () => {
    expect(wallNews(linked, show)).toEqual({ ready: true, title: 'Proyectando en la pared', detail: LOCK })
    expect(wallNews(linked, { ...show, playing: false })).toEqual({ ready: true, title: 'En pausa en la pared', detail: LOCK })
    expect(wallNews(linked, { ...show, blackout: true })).toEqual({ ready: true, title: 'La pared está a oscuras', detail: LOCK })
  })

  it.each<[string, Partial<ConnectionState>]>([
    ['falta confirmar un toque', { settled: false }],
    ['la pared aún no dibuja', { wallFps: null }],
    ['se está enviando un archivo', { transfer: { name: 'gato.jpg', progress: 0.4 } }],
    ['falta que el proyector confirme un archivo', { filesPending: ['gato'] }],
    ['las versiones no coinciden', { error: 'Versión de protocolo distinta.' }],
    ['el proyector no responde', { status: 'reconnecting' }],
    ['todavía se empareja', { status: 'connecting', paired: false }],
  ])('no invita a bloquear cuando %s', (_when, c) => {
    const news = wallNews({ ...linked, ...c }, show)!
    expect(news.ready).toBe(false)
    expect(news.detail).not.toContain('Ya puedes')
  })

  it('un proyector apagado no suena a error', () => {
    expect(title({ status: 'reconnecting' })).toBe('Buscando el proyector')
  })

  it('un archivo que el proyector rechazó solo importa si está en la pared', () => {
    const refused = { filesRefused: ['peli'] }
    expect(wallNews({ ...linked, ...refused }, { ...show, visualIds: ['aurora', 'media:peli'] })?.ready).toBe(false)
    expect(wallNews({ ...linked, ...refused }, show)?.ready).toBe(true)
  })

  it('muestra cuánto falta del archivo', () => {
    expect(title({ transfer: { name: 'gato.jpg', progress: 0.4 } })).toBe('Enviando “gato.jpg”, 40 %')
  })

  it('sin proyector no dice nada', () => {
    expect(wallNews(IDLE, show)).toBeNull()
    expect(wallNews({ ...IDLE, status: 'failed', error: 'x' }, show)).toBeNull()
  })
})
