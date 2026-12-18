import { Cast, Heart, Moon, Pause, Play, Presentation, Shuffle, SkipBack, SkipForward, Sun, Wifi } from 'lucide-react'
import { useState } from 'react'
import { connection } from '@/connection/manager'
import { useConnection } from '@/connection/store'
import { VISUALS, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import { Section } from '@/ui/Controls'
import { EngineView } from '@/ui/EngineView'
import { StatusChip } from '@/ui/StatusChip'
import { VisualCard } from '@/ui/VisualCard'
import { ConnectSheet } from '@/features/connect/ConnectSheet'

export function HomeScreen() {
  const profile = useStore((s) => s.profile)
  const playing = useStore((s) => s.playing)
  const blackout = useStore((s) => s.blackout)
  const favorites = useStore((s) => s.settings.favorites)
  const media = useStore((s) => s.media)
  const fps = useStore((s) => s.fps)
  const showFps = useStore((s) => s.settings.showFps)
  const s = useStore.getState
  const conn = useConnection()
  const [connectOpen, setConnectOpen] = useState(false)

  const visual = VISUAL_BY_ID.get(profile.visualId)
  const visualName = visual?.name ?? media.find((m) => `media:${m.id}` === profile.visualId)?.name ?? 'Archivo propio'
  const favVisuals = VISUALS.filter((v) => favorites.includes(v.id))

  const chip =
    conn.role === 'controller' && conn.status === 'connected'
      ? { tone: 'ok' as const, text: `Receptor conectado${conn.latencyMs != null ? ` · ${conn.latencyMs} ms` : ''}` }
      : conn.role === 'controller' && (conn.status === 'connecting' || conn.status === 'reconnecting')
        ? { tone: 'warn' as const, text: 'Conectando al receptor…' }
        : conn.role === 'controller' && (conn.status === 'failed' || conn.status === 'disconnected')
          ? { tone: 'danger' as const, text: 'Receptor sin conexión' }
          : { tone: 'idle' as const, text: 'AirPlay/HDMI: no detectable desde la web' }

  return (
    <main className="scroll-y safe-t flex-1 space-y-6 px-4 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h1 className="font-display text-3xl tracking-tight">AMBIENT</h1>
        <StatusChip tone={chip.tone} onClick={() => setConnectOpen(true)}>
          <Wifi size={16} />
          {chip.text}
        </StatusChip>
      </header>

      <div className="space-y-3">
        <EngineView className="rounded-card border border-ink-700">
          {blackout && <div className="absolute inset-0 grid place-items-center bg-black/70 text-sm text-danger">Blackout activo</div>}
          {showFps && <div className="absolute top-2 left-2 rounded bg-black/60 px-2 py-0.5 font-mono text-xs">{fps} FPS</div>}
        </EngineView>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate font-display text-xl" data-testid="active-visual">{visualName}</div>
            <button type="button" onClick={() => s().go('studio')} className="press text-sm text-ink-300 underline-offset-4 hover:underline">
              Perfil: {profile.name} · {profile.surfaces.length} superficies
            </button>
          </div>
          <IconButton label={favorites.includes(profile.visualId) ? 'Quitar de favoritos' : 'Agregar a favoritos'} onClick={() => s().toggleFavorite(profile.visualId)}>
            <Heart size={20} fill={favorites.includes(profile.visualId) ? 'currentColor' : 'none'} />
          </IconButton>
        </div>
        <div className="flex items-center justify-between gap-2">
          <IconButton label="Visual anterior" onClick={() => s().nextVisual(-1)}><SkipBack size={20} /></IconButton>
          <Button variant="primary" className="flex-1" onClick={() => s().setPlaying(!playing)} icon={playing ? <Pause size={20} /> : <Play size={20} />}>
            {playing ? 'Pausar' : 'Reproducir'}
          </Button>
          <IconButton label="Visual siguiente" onClick={() => s().nextVisual(1)}><SkipForward size={20} /></IconButton>
          <IconButton label="Visual aleatorio" onClick={() => s().randomVisual()}><Shuffle size={20} /></IconButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={blackout ? 'danger' : 'ghost'}
          className="min-h-16 flex-col gap-1 text-base"
          onClick={() => s().setBlackout(!blackout)}
          aria-pressed={blackout}
          icon={blackout ? <Sun size={22} /> : <Moon size={22} />}
          data-testid="blackout"
        >
          {blackout ? 'Encender' : 'Blackout'}
        </Button>
        <Button variant="primary" className="min-h-16 flex-col gap-1 text-base" onClick={() => s().go('projection')} icon={<Presentation size={22} />} data-testid="start-projection">
          Proyectar
        </Button>
      </div>

      <Button block icon={<Cast size={18} />} onClick={() => setConnectOpen(true)} data-testid="connect-open">
        Conectar proyector
      </Button>

      {favVisuals.length > 0 && (
        <Section title="Favoritos">
          <div className="grid grid-cols-2 gap-3">
            {favVisuals.map((v) => (
              <VisualCard key={v.id} id={v.id} selected={profile.visualId === v.id} favorite onSelect={() => s().setVisual(v.id)} onFavorite={() => s().toggleFavorite(v.id)} />
            ))}
          </div>
        </Section>
      )}

      <Section title="Ambientes" aside={<button type="button" className="press min-h-11 px-2 text-sm text-ember-500" onClick={() => s().go('library')}>Ver todos</button>}>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scroll-y">
          {VISUALS.map((v) => (
            <div key={v.id} className="w-44 shrink-0 snap-start">
              <VisualCard id={v.id} selected={profile.visualId === v.id} favorite={favorites.includes(v.id)} onSelect={() => s().setVisual(v.id)} onFavorite={() => s().toggleFavorite(v.id)} />
            </div>
          ))}
        </div>
      </Section>

      <ConnectSheet open={connectOpen} onClose={() => setConnectOpen(false)} onDisconnect={() => connection.disconnect()} />
    </main>
  )
}
