import { Box, Cast, Heart, Layers, Moon, Pause, Play, Presentation, Rows3, Shuffle, SkipBack, SkipForward, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { connection } from '@/connection/manager'
import { useConnection } from '@/connection/store'
import { gelNumber, VISUALS, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { lastSwitchAt } from '@/lib/playback'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import { EngineView } from '@/ui/EngineView'
import { surfaceCount } from '@/ui/format'
import { GelStrip } from '@/ui/VisualCard'
import { ConnectSheet, readConnectParam } from '@/features/connect/ConnectSheet'

/** Re-renders every `ms` so countdowns stay current. */
function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

function RotationBar() {
  const playback = useStore((s) => s.profile.playback)
  const playing = useStore((s) => s.playing)
  const away = useConnection((c) => c.role === 'controller' && c.status !== 'connected')
  const now = useNow(1000)
  if (!playback.autoplay) return <p className="text-sm text-text-3">Rotación apagada</p>
  if (away) return <p className="text-sm text-text-2">La rotación la lleva el proyector</p>
  const total = playback.intervalSec * 1000
  const left = Math.max(0, total - (now - lastSwitchAt()))
  const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000)
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-text-2 tabular">{playing ? `Cambia en ${m}:${String(sec).padStart(2, '0')}` : 'Rotación en pausa'}</p>
      <div className="h-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div className="h-full rounded-full bg-amber" style={{ width: `${(1 - left / total) * 100}%` }} />
      </div>
    </div>
  )
}

export function HomeScreen() {
  const profile = useStore((s) => s.profile)
  const playing = useStore((s) => s.playing)
  const blackout = useStore((s) => s.blackout)
  const favorites = useStore((s) => s.settings.favorites)
  const homeView = useStore((s) => s.settings.homeView)
  const media = useStore((s) => s.media)
  const fps = useStore((s) => s.fps)
  const showFps = useStore((s) => s.settings.showFps)
  const s = useStore.getState
  const conn = useConnection()
  const [connectOpen, setConnectOpen] = useState(() => readConnectParam() !== null)
  const fanRef = useRef<HTMLDivElement>(null)

  const visual = VISUAL_BY_ID.get(profile.visualId)
  const visualName = visual?.name ?? media.find((m) => `media:${m.id}` === profile.visualId)?.name ?? 'Archivo propio'
  const activeIndex = VISUALS.findIndex((v) => v.id === profile.visualId)

  useEffect(() => {
    const el = fanRef.current?.querySelector<HTMLElement>('[data-on="true"]')
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' as ScrollBehavior })
  }, [profile.visualId])

  // The projector's QR opens this address. Scanning it is the request to connect, and a reload must not repeat it.
  useEffect(() => {
    const code = readConnectParam()
    if (!code) return
    window.history.replaceState(null, '', '#/home')
    connection.connectController(code)
  }, [])

  const connected = conn.role === 'controller' && conn.status === 'connected'
  const connectLabel = connected
    ? `Conectado${conn.latencyMs != null ? `, ${conn.latencyMs} ms` : ''}`
    : conn.role === 'controller' ? (conn.paired ? 'Buscando…' : 'Conectando…') : conn.status === 'failed' ? 'Sin conexión' : 'Conectar'

  return (
    <main className="scroll-y safe-t flex-1 pb-6">
      <header className="flex items-center justify-between gap-3 px-4 pt-2 pb-3">
        <h1 className="font-display text-[28px] leading-none">AMBIENT</h1>
        <button
          type="button"
          onClick={() => s().go('studio')}
          aria-label={`Perfil: ${profile.name}, ${surfaceCount(profile.surfaces.length)}. Editar mapping`}
          className="press flex min-h-11 min-w-0 items-center gap-2 rounded-full border border-line bg-surface-1 py-1 pr-3 pl-1.5 text-sm text-text-1"
        >
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-steel-tint text-steel-soft ring-1 ring-steel/50"><Layers size={14} /></span>
          <span className="truncate">{profile.name}, {surfaceCount(profile.surfaces.length)}</span>
        </button>
      </header>

      <div className="px-4">
        <EngineView view={homeView} fit="fill" className="h-[min(34dvh,300px)] rounded-card border border-line md:h-[min(32dvh,320px)]">
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full bg-bg/75 px-2.5 py-1 text-xs text-text-1">
            <span aria-hidden className={`size-2 rounded-full ${blackout ? 'bg-text-4' : playing ? 'bg-magenta' : 'bg-text-3'}`} />
            {blackout ? 'Blackout activo' : playing ? 'En vivo' : 'En pausa'}
            {showFps && <span className="text-text-2 tabular">{fps} FPS</span>}
          </div>
          <div role="radiogroup" aria-label="Vista de la escena" className="absolute top-2 right-2 flex rounded-full border border-line bg-bg/80 p-0.5">
            {([['room', '3D', Box], ['flat', 'Plano', Rows3]] as const).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={homeView === v}
                onClick={() => s().patchSettings({ homeView: v })}
                className={`press flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold ${homeView === v ? 'bg-amber-tint text-amber-soft' : 'text-text-2'}`}
              >
                <Icon size={14} aria-hidden />{label}
              </button>
            ))}
          </div>
          {homeView === 'room' && <p className="pointer-events-none absolute top-14 left-3 text-xs text-text-3">Desliza para girar la cocina</p>}
        </EngineView>
      </div>

      <div ref={fanRef} role="group" aria-label="Muestrario de visuales" className="scroll-y relative z-10 -mt-12 flex snap-x snap-mandatory gap-2 overflow-x-auto px-[calc(50%-44px)] pt-4 pb-3">
        {VISUALS.map((v, i) => (
          <GelStrip key={v.id} id={v.id} name={v.name} active={v.id === profile.visualId} offset={activeIndex < 0 ? 0 : i - activeIndex} favorite={favorites.includes(v.id)} onSelect={() => s().chooseVisual(v.id)} />
        ))}
      </div>

      <div className="space-y-4 px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg text-amber tabular">{gelNumber(profile.visualId)}</span>
              <span className="font-display truncate text-2xl leading-tight" data-testid="active-visual">{visualName}</span>
            </div>
            <RotationBar />
          </div>
          <IconButton label={favorites.includes(profile.visualId) ? 'Quitar de favoritos' : 'Agregar a favoritos'} active={favorites.includes(profile.visualId)} onClick={() => s().toggleFavorite(profile.visualId)}>
            <Heart size={20} fill={favorites.includes(profile.visualId) ? 'currentColor' : 'none'} />
          </IconButton>
        </div>

        <div className="flex items-center justify-between gap-2">
          <IconButton label="Visual anterior" className="size-14 rounded-full" onClick={() => s().nextVisual(-1)}><SkipBack size={20} /></IconButton>
          <Button className="min-h-14 flex-1 rounded-full border-amber/60 text-base font-semibold text-amber-soft" onClick={() => s().setPlaying(!playing)} icon={playing ? <Pause size={20} /> : <Play size={20} />}>
            {playing ? 'Pausar' : 'Reanudar'}
          </Button>
          <IconButton label="Visual siguiente" className="size-14 rounded-full" onClick={() => s().nextVisual(1)}><SkipForward size={20} /></IconButton>
          <IconButton label="Visual aleatorio" className="size-14 rounded-full" onClick={() => s().randomVisual()}><Shuffle size={20} /></IconButton>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={blackout ? 'danger' : 'ghost'}
            className="min-h-13"
            onClick={() => s().setBlackout(!blackout)}
            aria-pressed={blackout}
            icon={blackout ? <Sun size={20} /> : <Moon size={20} />}
            data-testid="blackout"
          >
            {blackout ? 'Encender' : 'Blackout'}
          </Button>
          <Button variant="connect" className="min-h-13 px-2" icon={<Cast size={18} />} onClick={() => setConnectOpen(true)} data-testid="connect-open">
            <span className="truncate">{connectLabel}</span>
          </Button>
        </div>

        <Button variant="primary" block className="min-h-15 text-lg" onClick={() => s().go('projection')} icon={<Presentation size={22} />} data-testid="start-projection">
          Proyectar en la pared
        </Button>
      </div>

      <ConnectSheet open={connectOpen} onClose={() => setConnectOpen(false)} onDisconnect={() => connection.disconnect()} />
    </main>
  )
}
