import { useEffect, useRef, useState } from 'react'
import { pairCodeFrom } from '@/connection/protocol'
import { Button } from '@/ui/Button'

/** Longest side of the picture that is searched. The projector's QR is large, so more pixels only cost time. */
const LOOK_PX = 720
const LOOK_EVERY_MS = 120

/** Reads the projector's QR with the rear camera. iOS opens the camera's own links in Safari, never in the installed app. */
export function QrScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const found = useRef(onCode)
  const [problem, setProblem] = useState<string | null>(null)
  const [foreign, setForeign] = useState(false)
  useEffect(() => { found.current = onCode })

  useEffect(() => {
    const video = videoRef.current!
    const off = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = async () => {
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
      const release = () => camera.getTracks().forEach((track) => track.stop())
      if (off.signal.aborted) { release(); return }
      off.signal.addEventListener('abort', release)
      video.srcObject = camera
      const { default: decodeQR } = await import('qr/decode.js')
      const look = () => {
        if (off.signal.aborted) return
        const picture = grab(video)
        const text = picture && attempt(() => decodeQR(picture))
        const code = text && pairCodeFrom(text)
        if (code) { found.current(code); return }
        if (text) setForeign(true)
        timer = setTimeout(look, LOOK_EVERY_MS)
      }
      look()
    }
    run().catch((e: unknown) => {
      if (off.signal.aborted) return
      off.abort()
      setProblem(cameraProblem(e))
    })
    return () => { off.abort(); clearTimeout(timer) }
  }, [])

  return (
    <div className="space-y-3">
      {!problem && (
        <div className="relative aspect-square max-h-[46dvh] w-full overflow-hidden rounded-card border border-line bg-black">
          <video ref={videoRef} autoPlay muted playsInline aria-label="Cámara" className="size-full object-cover" />
          <div aria-hidden className="absolute inset-[16%] rounded-card border-2 border-accent" />
        </div>
      )}
      <p role="status" className="text-[15px] text-text-1" data-testid="qr-status">
        {problem ?? (foreign ? 'Ese QR no es de AMBIENT. Apunta al que muestra el proyector.' : 'Apunta al QR que muestra el proyector en la pared.')}
      </p>
      <Button block onClick={onClose}>{problem ? 'Volver' : 'Cancelar'}</Button>
    </div>
  )
}

const canvas = document.createElement('canvas')
const ctx = canvas.getContext('2d', { willReadFrequently: true })!

function grab(video: HTMLVideoElement): ImageData | null {
  const { videoWidth: w, videoHeight: h } = video
  if (!w || video.readyState < video.HAVE_CURRENT_DATA) return null
  const scale = Math.min(1, LOOK_PX / Math.max(w, h))
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

/** The decoder throws when a picture has no QR in it. */
function attempt(read: () => string): string | null {
  try { return read() } catch { return null }
}

function cameraProblem(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError') return 'AMBIENT no tiene permiso para usar la cámara. Actívalo en los ajustes del iPhone o escribe el código.'
  if (name === 'NotFoundError') return 'Este dispositivo no tiene cámara. Escribe el código.'
  return 'No se pudo abrir la cámara. Escribe el código.'
}
