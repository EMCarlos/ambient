import { renderSVG } from 'uqr'
import { useEffect, useMemo, useRef, useState } from 'react'
import { connection } from '@/connection/manager'
import { useConnection } from '@/connection/store'
import { graphicsInfo } from '@/engine/renderer/support'
import { useStore } from '@/store'
import { EngineView } from '@/ui/EngineView'
import { WallGuide } from './WallGuide'

const OVERLAY_MS = 20_000
const LOST_GPU_MS = 15_000

/**
 * Runs on the projector's browser and keeps the show going with or without the iPhone.
 * Everything here lands on the wall, so the code only shows before the first pairing or on demand.
 */
export function ReceiverScreen() {
  const c = useConnection()
  const profile = useStore((s) => s.profile)
  const blackout = useStore((s) => s.blackout)
  const sleeping = useStore((s) => s.sleepAt !== null)
  const guide = useStore((s) => s.receivedGuide)
  /** null follows the default: visible until the first pairing. */
  const [asked, setAsked] = useState<boolean | null>(null)
  const overlay = asked ?? !c.paired
  const rootRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    connection.startReceiver()
    const unsub = useConnection.subscribe((s, prev) => { if (s.status === 'connected' && prev.status !== 'connected') setAsked(null) })
    return () => { unsub(); connection.stop() }
  }, [])

  useEffect(() => {
    const show = (visible: boolean) => {
      clearTimeout(hideTimer.current)
      setAsked(visible)
      if (visible) hideTimer.current = setTimeout(() => setAsked(false), OVERLAY_MS)
    }
    const toggle = () => show(!overlay)
    const press = () => {
      if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(toggle)
      else toggle()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.repeat) press()
      if (e.key === 'Escape') show(false)
    }
    window.addEventListener('keydown', onKey)
    const root = rootRef.current
    root?.addEventListener('click', press)
    return () => { window.removeEventListener('keydown', onKey); root?.removeEventListener('click', press) }
  }, [overlay])

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  // Browsers usually give the GPU back by themselves. When they do not, nobody is here to reload the page.
  const lostGpu = useStore((s) => s.engineStatus === 'lost')
  useEffect(() => {
    if (!lostGpu) return
    const t = setTimeout(() => window.location.reload(), LOST_GPU_MS)
    return () => clearTimeout(t)
  }, [lostGpu])

  const pairUrl = useMemo(() => (c.code ? `${window.location.origin}${window.location.pathname}#/home?connect=${c.code}` : ''), [c.code])
  const qr = useMemo(() => (pairUrl ? renderSVG(pairUrl, { ecc: 'M', border: 1, whiteColor: '#f4ede4', blackColor: '#120d0a' }) : ''), [pairUrl])
  const status = {
    idle: '',
    connecting: 'Registrando el receptor…',
    connected: 'iPhone conectado',
    reconnecting: 'Reconectando con el servidor…',
    disconnected: `Esperando al iPhone · perfil actual: ${profile.name}`,
    failed: 'No se pudo iniciar el receptor',
  }[c.status]

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 bg-black"
      style={{ cursor: 'none' }}
      data-testid="receiver-root"
      data-status={c.status}
      data-visual={profile.visualId}
      data-surfaces={profile.surfaces.length}
      data-blackout={blackout}
      data-sleep-timer={sleeping}
      data-pattern={guide.pattern}
      data-borders={guide.borders}
    >
      <EngineView fit="fill" onWall className="size-full" />
      <WallGuide />
      {overlay && (
        <div className="absolute inset-0 grid place-items-center bg-bg/90 p-6">
          <div className="flex max-w-3xl items-center justify-center max-sm:flex-col gap-[clamp(1.25rem,4vw,2.5rem)]">
            <div className="text-center">
              <div className="font-display text-4xl">AMBIENT</div>
              <p className="mx-auto mt-2 max-w-xs text-text-2">En tu iPhone abre AMBIENT, toca Conectar proyector y escanea el QR o escribe:</p>
              <div className="mt-4 font-mono text-[clamp(2.5rem,8vw,4.5rem)] leading-none tracking-[0.25em] text-accent" data-testid="receiver-code">{c.code ?? '------'}</div>
              <p className="mt-4 text-sm text-text-2" role="status" data-testid="receiver-status">{c.error ?? status}</p>
              <p className="mt-1 text-sm text-text-3">Pulsa OK para ocultar o mostrar este código.</p>
              <p className="mx-auto mt-4 max-w-xs font-mono text-xs text-text-3" data-testid="graphics">{graphicsInfo()}</p>
            </div>
            {qr && <div className="size-48 shrink-0 rounded-card bg-text-1 p-2" role="img" aria-label="Código QR de emparejamiento" dangerouslySetInnerHTML={{ __html: qr }} />}
          </div>
        </div>
      )}
    </div>
  )
}
