import { Cast, Heart, Layers, Moon, Pause, Play, Shuffle, SkipBack, SkipForward, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { connection } from '@/connection/manager'
import { pairCodeFrom } from '@/connection/protocol'
import { useConnection } from '@/connection/store'
import { lastSwitchAt } from '@/lib/playback'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import { surfaceCount } from '@/ui/format'
import { ConnectSheet } from '@/features/connect/ConnectSheet'
import { GelFan } from './GelFan'
import { HomeScene } from './HomeScene'
import { VisualName } from './VisualName'
import { WallStatus } from './WallStatus'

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
  if (!playback.autoplay) return <p className="text-sm text-text-2">Rotación apagada</p>
  if (away) return <p className="text-sm text-text-2">La rotación la lleva el proyector</p>
  const total = playback.intervalSec * 1000
  const left = Math.max(0, total - (now - lastSwitchAt()))
  const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000)
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-text-2 tabular">{playing ? `Cambia en ${m}:${String(sec).padStart(2, '0')}` : 'Rotación en pausa'}</p>
      <div className="h-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div className="h-full rounded-full bg-accent" style={{ width: `${(1 - left / total) * 100}%` }} />
      </div>
    </div>
  )
}

/** Code in the address, when the projector's QR was opened with the iPhone's camera. */
const invited = () => (window.location.hash.includes('connect=') ? pairCodeFrom(window.location.hash) : null)

export function HomeScreen() {
  const profile = useStore((s) => s.profile)
  const playing = useStore((s) => s.playing)
  const blackout = useStore((s) => s.blackout)
  const favorite = useStore((s) => s.settings.favorites.includes(s.profile.visualId))
  const hasProjector = useConnection((c) => c.role === 'controller')
  const s = useStore.getState
  const [connectOpen, setConnectOpen] = useState(() => invited() !== null)

  // Opening the QR's address is the request to connect, and a reload must not repeat it.
  useEffect(() => {
    const code = invited()
    if (!code) return
    window.history.replaceState(null, '', '#/home')
    connection.connectController(code)
  }, [])

  return (
    <main className="spill scroll-y safe-t flex-1 pb-6">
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

      <div className="space-y-3 px-4">
        <WallStatus onOpen={() => setConnectOpen(true)} />
        <HomeScene />
      </div>
      <GelFan />

      <div className="space-y-4 px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <VisualName />
            <RotationBar />
          </div>
          <IconButton label={favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'} active={favorite} onClick={() => s().toggleFavorite(profile.visualId)}>
            <Heart size={20} fill={favorite ? 'currentColor' : 'none'} />
          </IconButton>
        </div>

        <div className="flex items-center justify-between gap-2">
          <IconButton label="Visual anterior" className="size-14 rounded-full" onClick={() => s().nextVisual(-1)}><SkipBack size={20} /></IconButton>
          <Button
            variant={hasProjector ? 'primary' : 'ghost'}
            className={`min-h-14 flex-1 rounded-full text-base ${hasProjector ? '' : 'border-accent/60 font-semibold text-accent-soft'}`}
            onClick={() => s().setPlaying(!playing)}
            icon={playing ? <Pause size={20} /> : <Play size={20} />}
          >
            {playing ? 'Pausar' : 'Reanudar'}
          </Button>
          <IconButton label="Visual siguiente" className="size-14 rounded-full" onClick={() => s().nextVisual(1)}><SkipForward size={20} /></IconButton>
          <IconButton label="Visual aleatorio" className="size-14 rounded-full" onClick={() => s().randomVisual()}><Shuffle size={20} /></IconButton>
        </div>

        {(hasProjector || blackout) && (
          <Button
            variant={blackout ? 'danger' : 'ghost'}
            block
            className="min-h-13"
            onClick={() => s().setBlackout(!blackout)}
            aria-pressed={blackout}
            icon={blackout ? <Sun size={20} /> : <Moon size={20} />}
            data-testid="blackout"
          >
            {blackout ? 'Encender' : 'Blackout'}
          </Button>
        )}
        {!hasProjector && (
          <Button variant="primary" block className="min-h-15 text-lg" onClick={() => setConnectOpen(true)} icon={<Cast size={22} />} data-testid="connect-open">
            Conectar proyector
          </Button>
        )}
      </div>

      <ConnectSheet open={connectOpen} onClose={() => setConnectOpen(false)} />
    </main>
  )
}
