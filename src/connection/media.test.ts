import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteMedia, getMedia, saveMedia } from '@/profiles/repository'
import { useStore } from '@/store'
import { MediaReceiver, MediaSender, type Channel } from './media'
import { CHUNK_BYTES, type Message } from './protocol'
import { useConnection } from './store'

const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => i % 251)
const file = (id: string, size: number) => saveMedia({ id, name: `${id}.png`, type: 'image', mime: 'image/png', size, blob: new Blob([bytes(size)]), createdAt: 1 })

function fakeChannel() {
  const sent: Message[] = []
  const channel: { -readonly [K in keyof Channel]: Channel[K] } = { open: true, dataChannel: { bufferedAmount: 0 } as RTCDataChannel, send: (m) => sent.push(m) }
  return { sent, channel }
}
const chunkIds = (sent: Message[]) => sent.flatMap((m) => (m.t === 'media-chunk' ? [m.id] : []))

describe('envío de archivos al proyector', () => {
  beforeEach(() => useStore.setState({ media: [], toast: null }))

  it('un archivo troceado llega idéntico y queda disponible', async () => {
    const size = CHUNK_BYTES * 2 + 17
    await file('foto', size)
    const phone = fakeChannel(), wall = fakeChannel()
    const sender = new MediaSender(phone.channel), receiver = new MediaReceiver(wall.channel)
    await sender.offer(['foto'])
    const offer = phone.sent[0]!
    if (offer.t !== 'media-offer') throw new Error('sin oferta')
    await deleteMedia('foto') // ambos lados comparten la base en esta prueba
    await receiver.offered(offer)
    expect(wall.sent).toEqual([{ t: 'media-want', id: 'foto' }])
    expect(useConnection.getState().filesPending).toEqual(['foto'])
    await file('foto', size)
    await sender.wanted('foto')
    await deleteMedia('foto')
    for (const m of phone.sent) if (m.t === 'media-chunk') await receiver.chunk(m)
    const got = await getMedia('foto')
    expect(new Uint8Array(await got!.blob.arrayBuffer())).toEqual(bytes(size))
    expect(useStore.getState().media.map((m) => m.id)).toEqual(['foto'])
    expect(wall.sent.at(-1)).toEqual({ t: 'media-have', id: 'foto' })
    sender.held('foto')
    expect(useConnection.getState().filesPending).toEqual([])
  })

  it('el proyector contesta que ya tiene un archivo', async () => {
    await file('vieja', 10)
    const phone = fakeChannel(), wall = fakeChannel()
    await new MediaSender(phone.channel).offer(['vieja'])
    const offer = phone.sent[0]!
    if (offer.t !== 'media-offer') throw new Error('sin oferta')
    await new MediaReceiver(wall.channel).offered(offer)
    expect(wall.sent).toEqual([{ t: 'media-have', id: 'vieja' }])
  })

  it('un archivo cuenta como pendiente desde el toque, antes de ofrecerlo', () => {
    void new MediaSender(fakeChannel().channel).offer(['recien'])
    expect(useConnection.getState().filesPending).toEqual(['recien'])
  })

  it('envía de a un archivo y espera cuando el canal está lleno', async () => {
    await file('a', CHUNK_BYTES * 3)
    await file('b', CHUNK_BYTES * 2)
    const { sent, channel } = fakeChannel()
    const sender = new MediaSender(channel)
    channel.dataChannel = { bufferedAmount: 10_000_000 } as RTCDataChannel
    const done = Promise.all([sender.wanted('a'), sender.wanted('b')])
    await new Promise((r) => setTimeout(r, 60))
    expect(chunkIds(sent)).toEqual([])
    channel.dataChannel = { bufferedAmount: 0 } as RTCDataChannel
    await done
    expect(chunkIds(sent)).toEqual(['a', 'a', 'a', 'b', 'b'])
  })

  it('un canal cerrado a mitad de camino detiene el envío', async () => {
    await file('c', CHUNK_BYTES * 4)
    const { sent, channel } = fakeChannel()
    channel.dataChannel = { bufferedAmount: 10_000_000 } as RTCDataChannel
    const done = new MediaSender(channel).wanted('c')
    await new Promise((r) => setTimeout(r, 30))
    channel.open = false
    await done
    expect(sent).toEqual([])
  })

  it('avisa una sola vez de un archivo demasiado grande, aunque se reconecte', async () => {
    await saveMedia({ id: 'peli', name: 'peli.mp4', type: 'video', mime: 'video/mp4', size: 90_000_000, blob: new Blob(['x']), createdAt: 1 })
    const toast = vi.spyOn(useStore.getState(), 'setToast')
    const { sent, channel } = fakeChannel()
    await new MediaSender(channel).offer(['peli'])
    await new MediaSender(channel).offer(['peli'])
    expect(toast).toHaveBeenCalledTimes(1)
    expect(useConnection.getState()).toMatchObject({ filesPending: [], filesRefused: ['peli'] })
    expect(sent).toEqual([])
  })
})
