import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, Copy, Crosshair, Hexagon, Layers, Plus, Presentation, Redo2, RectangleHorizontal, SlidersHorizontal, Trash2, Undo2, Square } from 'lucide-react'
import { useState } from 'react'
import type { SurfaceKind } from '@/engine/mapping/types'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import { Segmented } from '@/ui/Controls'
import { EngineView } from '@/ui/EngineView'
import { CalibrationSheet } from './CalibrationSheet'
import { StageOverlay } from './StageOverlay'
import { SurfacesSheet } from './SurfacesSheet'

const STEPS = [
  { value: 0.001, label: '0,1 %' },
  { value: 0.01, label: '1 %' },
]

const ADD: { kind: SurfaceKind; label: string; icon: typeof Square }[] = [
  { kind: 'rect', label: 'Rectángulo', icon: RectangleHorizontal },
  { kind: 'quad', label: 'Cuadrilátero', icon: Square },
  { kind: 'poly', label: 'Polígono', icon: Hexagon },
]

/** Mapping Studio: edit, preview and launch projection for the active profile. */
export function StudioScreen() {
  const [vertex, setVertex] = useState<number | null>(null)
  const [step, setStep] = useState(0.001)
  const [surfacesOpen, setSurfacesOpen] = useState(false)
  const [calOpen, setCalOpen] = useState(false)
  const name = useStore((s) => s.profile.name)
  const surfaces = useStore((s) => s.profile.surfaces)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const mode = useStore((s) => s.studioMode)
  const canUndo = useStore((s) => s.canUndo)
  const canRedo = useStore((s) => s.canRedo)
  const fps = useStore((s) => s.fps)
  const showFps = useStore((s) => s.settings.showFps)
  const st = useStore.getState
  const selected = surfaces.find((s) => s.id === selectedId)
  const edit = mode === 'edit'

  const nudge = (dx: number, dy: number) => {
    if (!selected) return
    st().beginEdit()
    if (vertex === null) st().dragSurface(selected.id, dx * step, dy * step)
    else {
      const v = selected.vertices[vertex]
      if (v) st().dragVertex(selected.id, vertex, { x: v.x + dx * step, y: v.y + dy * step })
    }
  }

  return (
    <main className="safe-t flex min-h-0 flex-1 flex-col" data-testid="studio">
      <header className="flex items-center gap-2 px-3 pt-2 pb-2">
        <IconButton label="Volver al inicio" onClick={() => st().go('home')}><ChevronLeft size={22} /></IconButton>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[22px] leading-tight">Mapping Studio</h1>
          <p className="truncate text-xs text-text-2">{name}, {surfaces.length} superficies</p>
        </div>
        <IconButton label="Deshacer" disabled={!canUndo} onClick={() => st().undo()}><Undo2 size={20} /></IconButton>
        <IconButton label="Rehacer" disabled={!canRedo} onClick={() => st().redo()}><Redo2 size={20} /></IconButton>
      </header>

      <div className="px-3">
        <EngineView className="rounded-card border border-line">
          <StageOverlay selectedVertex={vertex} onSelectVertex={setVertex} />
          {showFps && <div className="absolute top-2 left-2 z-20 rounded bg-black/60 px-2 py-0.5 text-xs tabular">{fps} FPS</div>}
        </EngineView>
      </div>

      <div className="scroll-y flex-1 space-y-4 px-3 py-3">
        <Segmented
          label="Modo del estudio"
          value={mode}
          options={[{ value: 'edit', label: 'Editar' }, { value: 'preview', label: 'Vista previa' }]}
          onChange={(m) => st().setStudioMode(m)}
        />

        {edit && (
          <>
            {!selected && (
              <p className="rounded-control border border-steel/40 bg-steel-tint px-3 py-2.5 text-sm text-steel-soft">
                Toca una superficie en la vista para ajustarla, o agrega una nueva.
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              {ADD.map(({ kind, label, icon: Icon }) => (
                <Button key={kind} className="min-h-14 flex-col gap-0.5 px-1 text-[13px]" onClick={() => { st().addSurface(kind); setVertex(null) }} aria-label={`Agregar ${label}`}>
                  <span className="flex items-center gap-1 text-steel-soft"><Plus size={14} /><Icon size={18} /></span>
                  {label}
                </Button>
              ))}
            </div>

            {selected && (
              <section aria-label="Ajuste de la superficie seleccionada" className="space-y-3 rounded-card border border-steel/50 bg-steel-tint p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold text-text-1">{selected.name}</div>
                    <div className="text-sm text-steel-soft">{vertex === null ? 'Moviendo toda la superficie' : `Moviendo la esquina ${vertex + 1}`}</div>
                  </div>
                  <div className="flex gap-2">
                    <IconButton label="Duplicar superficie" onClick={() => st().duplicateSurfaceById(selected.id)}><Copy size={18} /></IconButton>
                    <IconButton label="Eliminar superficie" className="hover:text-danger" onClick={() => { st().removeSurface(selected.id); setVertex(null) }}><Trash2 size={18} /></IconButton>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="grid shrink-0 grid-cols-3 gap-1.5" role="group" aria-label="Ajuste fino">
                    <span />
                    <IconButton label="Arriba" onClick={() => nudge(0, -1)}><ArrowUp size={20} /></IconButton>
                    <span />
                    <IconButton label="Izquierda" onClick={() => nudge(-1, 0)}><ArrowLeft size={20} /></IconButton>
                    <button type="button" aria-label="Mover toda la superficie" aria-pressed={vertex === null} onClick={() => setVertex(null)} className={`press grid size-11 place-items-center rounded-control border ${vertex === null ? 'border-steel bg-steel/25 text-steel-soft' : 'border-line text-text-3'}`}>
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
                    <p className="text-xs text-text-3">Toca una esquina en la vista para moverla sola.</p>
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button icon={<Layers size={18} />} onClick={() => setSurfacesOpen(true)}>Superficies</Button>
          <Button icon={<SlidersHorizontal size={18} />} onClick={() => setCalOpen(true)}>Calibración</Button>
        </div>
        <Button variant="primary" block className="min-h-14 text-base" icon={<Presentation size={20} />} onClick={() => { st().setStudioMode('preview'); st().go('projection') }}>Proyectar en la pared</Button>
      </div>

      <SurfacesSheet open={surfacesOpen} onClose={() => setSurfacesOpen(false)} />
      <CalibrationSheet open={calOpen} onClose={() => setCalOpen(false)} />
    </main>
  )
}
