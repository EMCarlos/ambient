import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, ChevronLeft, ChevronRight, Copy, Crosshair, Ellipsis, Hexagon, Image, ImageOff, Plus, Presentation, Redo2, Scan, Square, Trash2, Undo2, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { middleQuad } from '@/engine/mapping/geometry'
import { orderCorners } from '@/engine/mapping/photo'
import type { Surface } from '@/engine/mapping/types'
import { useConnection } from '@/connection/store'
import { useStore } from '@/store'
import type { Draft } from '@/store/types'
import { Button, IconButton } from '@/ui/Button'
import { Segmented } from '@/ui/Controls'
import { surfaceCount, visualName } from '@/ui/format'
import { MappingStage } from './MappingStage'
import { MoreSheet } from './MoreSheet'
import { PhotoSetup } from './PhotoSetup'
import { GelChip, VisualPicker } from './VisualPicker'
import { useWallPhoto, type OpenPhoto } from './WallPicture'

const STEPS = [
  { value: 0.001, label: '0,1 %' },
  { value: 0.01, label: '1 %' },
]

/** Mapping Studio: place surfaces on the wall and choose what each one shows. */
export function StudioScreen() {
  const [adding, setAdding] = useState(false)
  const [more, setMore] = useState(false)
  const [shooting, setShooting] = useState(false)
  /** Surfaces finished since drawing began. */
  const [drawn, setDrawn] = useState(0)
  const name = useStore((s) => s.profile.name)
  const surfaces = useStore((s) => s.profile.surfaces)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const mode = useStore((s) => s.studioMode)
  const draft = useStore((s) => s.draft)
  const canUndo = useStore((s) => s.canUndo)
  const canRedo = useStore((s) => s.canRedo)
  const fps = useStore((s) => s.fps)
  const showFps = useStore((s) => s.settings.showFps)
  const { photo, save, remove } = useWallPhoto()
  const demo = useStore((s) => s.profile.backdrop)
  const black = useStore((s) => !s.settings.studioBackdrop)
  const shown = black ? null : photo
  const hasProjector = useConnection((c) => c.role === 'controller')
  const st = useStore.getState
  const selected = surfaces.find((s) => s.id === selectedId)
  const edit = mode === 'edit'

  useEffect(() => () => useStore.getState().cancelDraft(), [])

  const start = (kind: Draft['kind']) => { setAdding(false); setDrawn(0); st().startDraft(kind) }

  const onDrawn = () => { setDrawn(drawn + 1); if (shown) st().startDraft('quad') }

  const forgetPhoto = (known: OpenPhoto) => {
    void remove()
    const { url: _url, ...stored } = known
    st().setToast('Foto quitada.', { label: 'Deshacer', run: () => void save(stored) })
  }

  if (shooting) {
    return (
      <PhotoSetup
        known={photo}
        onClose={() => setShooting(false)}
        onDone={(taken) => {
          void save(taken).catch(() => st().setToast('No hay espacio para guardar la foto. Sirve hasta que salgas de aquí.'))
          setShooting(false)
          st().patchSettings({ studioBackdrop: true })
          st().setStudioMode('edit')
          start('quad')
        }}
      />
    )
  }

  return (
    <main className="safe-t flex min-h-0 flex-1 flex-col" data-testid="studio">
      <header className="flex items-center gap-2 px-3 pt-2 pb-2">
        <IconButton label="Volver al inicio" onClick={() => st().go('home')}><ChevronLeft size={22} /></IconButton>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[22px] leading-tight">Mapping Studio</h1>
          <p className="truncate text-xs text-text-2">{name}, {surfaceCount(surfaces.length)}{showFps && `, ${fps} FPS`}</p>
        </div>
        {(photo || demo) && <IconButton label="Imagen de fondo" aria-pressed={!black} onClick={() => st().patchSettings({ studioBackdrop: black })}>{black ? <ImageOff size={20} /> : <Image size={20} />}</IconButton>}
        <IconButton label="Deshacer" disabled={!canUndo || !!draft} onClick={() => st().undo()}><Undo2 size={20} /></IconButton>
        <IconButton label="Rehacer" disabled={!canRedo || !!draft} onClick={() => st().redo()}><Redo2 size={20} /></IconButton>
      </header>

      <div className="px-3">
        {/* With a photo the next piece of furniture is one glance away, so drawing goes on. */}
        <MappingStage photo={shown} black={black} onDrawn={onDrawn} />
      </div>

      <div className="scroll-y flex-1 space-y-4 px-3 py-3">
        {draft && edit ? (
          <DraftPanel draft={draft} drawn={drawn} onDrawn={onDrawn} />
        ) : (
          <>
            <Segmented
              label="Modo del estudio"
              value={mode}
              options={[{ value: 'edit', label: 'Editar' }, { value: 'preview', label: 'Vista previa' }]}
              onChange={(m) => st().setStudioMode(m)}
            />
            {edit && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <Button className="min-h-14 px-2" icon={<Plus size={18} className="text-steel-soft" />} aria-expanded={adding} onClick={() => setAdding(!adding)}>Agregar</Button>
                  <Button className="min-h-14 px-2" icon={<Camera size={18} className="text-steel-soft" />} onClick={() => { setAdding(false); setShooting(true) }}>Foto</Button>
                  <Button className="min-h-14 px-2" icon={<Ellipsis size={18} />} onClick={() => setMore(true)}>Más</Button>
                </div>
                {adding ? (
                  <AddOptions onDraw={start} onCover={() => { setAdding(false); st().coverScreen() }} />
                ) : selected ? (
                  <SelectedPanel surface={selected} />
                ) : (
                  <p className="rounded-control border border-steel/40 bg-steel-tint px-3 py-2.5 text-sm text-steel-soft">
                    Toca una superficie para moverla o elegir su visual. Con dos dedos acercas la vista.
                  </p>
                )}
              </>
            )}
            {hasProjector ? (
              <Button variant="primary" block className="min-h-14 text-base" onClick={() => st().go('home')}>Listo</Button>
            ) : (
              <Button variant="primary" block className="min-h-14 text-base" icon={<Presentation size={20} />} onClick={() => { st().setStudioMode('preview'); st().go('projection') }}>Proyectar desde este iPhone</Button>
            )}
          </>
        )}
      </div>

      <MoreSheet open={more} onClose={() => setMore(false)} onForgetPhoto={photo && (() => forgetPhoto(photo))} />
    </main>
  )
}

const OPTIONS: { kind: Draft['kind'] | 'cover'; icon: LucideIcon; label: string; hint: string }[] = [
  { kind: 'quad', icon: Square, label: '4 esquinas', hint: 'Puertas, cuadros, estantes' },
  { kind: 'poly', icon: Hexagon, label: 'Forma libre', hint: 'Sigue el contorno, punto por punto' },
  { kind: 'cover', icon: Scan, label: 'Toda la pantalla', hint: 'Todo lo que alcanza el proyector' },
]

function AddOptions({ onDraw, onCover }: { onDraw: (kind: Draft['kind']) => void; onCover: () => void }) {
  return (
    <ul aria-label="Agregar superficie" className="divide-y divide-steel/25 overflow-hidden rounded-card border border-steel/50 bg-steel-tint">
      {OPTIONS.map(({ kind, icon: Icon, label, hint }) => (
        <li key={kind}>
          <button type="button" onClick={() => (kind === 'cover' ? onCover() : onDraw(kind))} className="press flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left">
            <Icon size={22} className="shrink-0 text-steel-soft" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-text-1">{label}</span>
              <span className="block text-sm text-steel-soft">{hint}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-steel-soft" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function DraftPanel({ draft: { kind, points }, drawn, onDrawn }: { draft: Draft; drawn: number; onDrawn: () => void }) {
  const st = useStore.getState
  const pause = drawn > 0 && !points.length
  const wrong = kind === 'quad' && points.length === 4 && !orderCorners(points)
  return (
    <section aria-label="Superficie nueva" className="space-y-3 rounded-card border border-steel/50 bg-steel-tint p-4">
      <div role="status" className="space-y-1">
        <h2 className="text-[15px] font-semibold text-text-1">{pause ? 'Lista. Toca las 4 esquinas de otra, o termina' : kind === 'quad' ? 'Toca las 4 esquinas, en cualquier orden' : 'Toca el contorno, punto por punto'}</h2>
        <p className={`text-sm ${wrong ? 'text-warn' : 'text-steel-soft'}`}>
          {wrong ? 'Esas 4 esquinas no forman una cara. Arrastra la que quedó fuera de lugar.' : 'Mantén el dedo y muévelo para afinar. El punto se ilumina en la pared.'}
        </p>
        <p className="font-mono text-xs text-text-2 tabular">{kind === 'quad' ? `${points.length} de 4` : `${points.length} puntos`}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {points.length || kind === 'poly'
          ? <Button disabled={!points.length} icon={<Undo2 size={18} />} onClick={() => st().setDraftPoints(points.slice(0, -1))}>Quitar punto</Button>
          : <Button icon={<Crosshair size={18} />} onClick={() => { st().setDraftPoints(middleQuad(st().profile.surfaces.length)); if (st().finishDraft()) onDrawn() }}>Poner al centro</Button>}
        {kind === 'poly' && points.length > 2
          ? <Button variant="primary" onClick={() => st().finishDraft()}>Listo</Button>
          : <Button onClick={() => { st().cancelDraft(); if (pause) st().select(st().profile.surfaces.at(-1)!.id) }}>{pause ? 'Terminar' : 'Cancelar'}</Button>}
      </div>
    </section>
  )
}

function SelectedPanel({ surface }: { surface: Surface }) {
  const [step, setStep] = useState(0.001)
  const [picking, setPicking] = useState(false)
  const vertex = useStore((s) => s.selectedVertex)
  const profile = useStore((s) => s.profile)
  const media = useStore((s) => s.media)
  const st = useStore.getState
  const own = profile.mode === 'independent' ? surface.visualId : null
  const visualId = own ?? profile.visualId

  const nudge = (dx: number, dy: number) => {
    st().beginEdit()
    const v = vertex === null ? null : surface.vertices[vertex]
    if (v) st().dragVertex(surface.id, vertex!, { x: v.x + dx * step, y: v.y + dy * step })
    else st().dragSurface(surface.id, dx * step, dy * step)
  }

  return (
    <section aria-label="Ajuste de la superficie seleccionada" className="space-y-3 rounded-card border border-steel/50 bg-steel-tint p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold text-text-1">{surface.name}</h2>
          <p className="text-sm text-steel-soft">{vertex === null ? 'Moviendo toda la superficie' : `Moviendo la esquina ${vertex + 1}`}</p>
        </div>
        <div className="flex gap-2">
          <IconButton label="Duplicar superficie" onClick={() => st().duplicateSurfaceById(surface.id)}><Copy size={18} /></IconButton>
          <IconButton label="Eliminar superficie" className="hover:text-danger" onClick={() => st().removeSurface(surface.id)}><Trash2 size={18} /></IconButton>
        </div>
      </div>

      {!surface.mask && (
        <button type="button" onClick={() => setPicking(true)} className="press flex min-h-16 w-full items-center gap-3 rounded-control border border-line bg-surface-2 px-3 py-2 text-left hover:border-line-strong">
          <GelChip id={visualId} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-text-1">Elegir visual</span>
            <span className="block truncate text-sm text-text-2">{visualName(visualId, media)}{own ? ', solo aquí' : profile.surfaces.length > 1 ? ', el de la escena' : ''}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-text-2" />
        </button>
      )}

      <div className="flex items-center gap-4">
        <div className="grid shrink-0 grid-cols-3 gap-1.5" role="group" aria-label="Ajuste fino">
          <span />
          <IconButton label="Arriba" onClick={() => nudge(0, -1)}><ArrowUp size={20} /></IconButton>
          <span />
          <IconButton label="Izquierda" onClick={() => nudge(-1, 0)}><ArrowLeft size={20} /></IconButton>
          <button type="button" aria-label="Mover toda la superficie" aria-pressed={vertex === null} onClick={() => st().select(surface.id)} className={`press grid size-11 place-items-center rounded-control border ${vertex === null ? 'border-steel bg-steel/25 text-steel-soft' : 'border-line text-text-3'}`}>
            <Crosshair size={18} />
          </button>
          <IconButton label="Derecha" onClick={() => nudge(1, 0)}><ArrowRight size={20} /></IconButton>
          <span />
          <IconButton label="Abajo" onClick={() => nudge(0, 1)}><ArrowDown size={20} /></IconButton>
          <span />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="text-sm text-text-2">Paso de cada toque</div>
          <Segmented label="Paso de ajuste fino" value={step} options={STEPS} onChange={setStep} />
          <p className="text-xs text-text-2">Toca una esquina en la vista para moverla sola.</p>
        </div>
      </div>
      <VisualPicker surface={surface} open={picking} onClose={() => setPicking(false)} />
    </section>
  )
}
