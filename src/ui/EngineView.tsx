import { useEffect, useRef, type ReactNode } from 'react'
import { engine, type EngineViewMode } from '@/engine/renderer/engine'
import { graphicsInfo } from '@/engine/renderer/support'
import { useStore } from '@/store'
import { KitchenBackdrop } from './KitchenBackdrop'

/**
 * Hosts the singleton WebGL canvas. `flat` shows the projector output (over the demo backdrop when the
 * profile has one, screen-blended like a real projector); `room` shows it landing in a 3D kitchen.
 * `onWall` is the projected picture itself: the wall is real there, so the drawn one is left out.
 * `wall` replaces the demo backdrop (false leaves plain black), and `light` is how strong the projection shows over it.
 */
export function EngineView({ className = '', children, fit = 'aspect', view = 'flat', onWall = false, wall, light = 1 }: { className?: string; children?: ReactNode; fit?: 'aspect' | 'fill'; view?: EngineViewMode; onWall?: boolean; wall?: ReactNode; light?: number }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const output = useStore((s) => s.profile.output)
  const backdrop = useStore((s) => s.profile.backdrop)
  const backdropId = useStore((s) => s.profile.backdropId)
  const status = useStore((s) => s.engineStatus)

  useEffect(() => (hostRef.current ? engine.attach(hostRef.current, view) : undefined), [view])

  const style = fit === 'aspect' ? { aspectRatio: view === 'room' ? '3 / 2' : `${output.width} / ${output.height}` } : undefined
  const flatBackdrop = wall ?? (backdrop && view === 'flat' && !onWall && <KitchenBackdrop variant={backdropId ?? 'kitchen'} />)
  return (
    <div className={`relative overflow-hidden bg-black ${className}`} style={style} data-testid="engine-view" data-view={view}>
      {flatBackdrop}
      <div ref={hostRef} className="absolute inset-0" style={flatBackdrop ? { mixBlendMode: 'screen', opacity: light } : undefined} />
      {status === 'unsupported' && <EngineMessage title="Este navegador no puede dibujar los visuales" text="Actualízalo o usa otro. En la app del proyector, actualiza Android System WebView." detail={graphicsInfo()} />}
      {status === 'error' && <EngineMessage title="No se pudo iniciar el motor" text="Recarga la página. Si persiste, reinicia el navegador." />}
      {status === 'lost' && !onWall && <EngineMessage title="Recuperando la gráfica…" text="El navegador liberó la GPU. Se restaurará solo." />}
      {children}
    </div>
  )
}

function EngineMessage({ title, text, detail }: { title: string; text: string; detail?: string }) {
  return (
    <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-bg/90 p-6 text-center">
      <div className="font-display text-lg">{title}</div>
      <p className="max-w-xs text-sm text-text-2">{text}</p>
      {detail && <p className="mt-2 font-mono text-xs text-text-3">{detail}</p>}
    </div>
  )
}
