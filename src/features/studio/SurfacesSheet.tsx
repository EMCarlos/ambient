import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { VISUALS } from '@/engine/visuals/meta'
import { MAX_NAME } from '@/profiles/schema'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import { Section, Segmented, Slider, Toggle } from '@/ui/Controls'
import { Sheet } from '@/ui/Sheet'

/** Surface list with per-surface appearance and visual assignment. */
export function SurfacesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const surfaces = useStore((s) => s.profile.surfaces)
  const mode = useStore((s) => s.profile.mode)
  const selectedId = useStore((s) => s.selectedSurfaceId)
  const media = useStore((s) => s.media)
  const st = useStore.getState
  const sel = surfaces.find((s) => s.id === selectedId)

  return (
    <Sheet open={open} title="Superficies" onClose={onClose} tall>
      <Section title="Modo de contenido">
        <Segmented
          label="Modo de contenido"
          value={mode}
          options={[{ value: 'span', label: 'Un visual continuo' }, { value: 'independent', label: 'Visual por superficie' }]}
          onChange={(m) => st().patchProfile({ mode: m })}
        />
        <p className="text-sm text-text-2">
          {mode === 'span' ? 'Todas las superficies recortan un único visual que cruza la escena.' : 'Cada superficie puede mostrar su propio visual.'}
        </p>
      </Section>

      <Section title={`Lista (${surfaces.length})`}>
        <ul className="space-y-2" data-testid="surface-list">
          {surfaces.map((s, i) => (
            <li key={s.id} className={`flex items-center gap-1 rounded-control border p-1 ${s.id === selectedId ? 'border-steel bg-steel-tint' : 'border-line'}`}>
              <button type="button" className="press min-h-11 flex-1 truncate px-3 text-left" onClick={() => st().select(s.id)} aria-pressed={s.id === selectedId}>
                <span className="mr-2 font-mono text-xs text-text-2">{i + 1}</span>
                {s.name}
                {s.mask && <span className="ml-2 text-xs text-warn">máscara</span>}
              </button>
              <IconButton label={s.visible ? `Ocultar ${s.name}` : `Mostrar ${s.name}`} className="bg-transparent" onClick={() => st().updateSurface(s.id, { visible: !s.visible }, true)}>
                {s.visible ? <Eye size={18} /> : <EyeOff size={18} />}
              </IconButton>
              <IconButton label={`Subir ${s.name}`} className="bg-transparent" onClick={() => st().reorderSurface(s.id, -1)}><ArrowUp size={18} /></IconButton>
              <IconButton label={`Bajar ${s.name}`} className="bg-transparent" onClick={() => st().reorderSurface(s.id, 1)}><ArrowDown size={18} /></IconButton>
            </li>
          ))}
        </ul>
      </Section>

      {sel ? (
        <Section title={`Ajustes de ${sel.name}`}>
          <SurfaceName key={sel.id} name={sel.name} onRename={(name) => st().updateSurface(sel.id, { name })} />
          <Toggle label="Máscara" hint="Pinta negro encima para tapar objetos o ventanas." checked={sel.mask} onChange={(v) => st().updateSurface(sel.id, { mask: v }, true)} />
          <Slider label="Opacidad" value={sel.opacity} min={0} max={1} step={0.01} onChange={(v) => st().updateSurface(sel.id, { opacity: v })} onCommit={() => st().beginEdit()} />
          <Slider label="Brillo" value={sel.brightness} min={0} max={2} step={0.01} onChange={(v) => st().updateSurface(sel.id, { brightness: v })} onCommit={() => st().beginEdit()} />
          <Slider label="Saturación" value={sel.saturation} min={0} max={2} step={0.01} onChange={(v) => st().updateSurface(sel.id, { saturation: v })} onCommit={() => st().beginEdit()} />
          <label className="flex min-h-11 items-center justify-between gap-4">
            <span className="text-sm text-text-2">Tinte</span>
            <input
              type="color"
              aria-label="Tinte"
              value={sel.tint}
              onChange={(e) => st().updateSurface(sel.id, { tint: e.target.value })}
              className="h-10 w-16 rounded-control border border-line bg-surface-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-text-2">Visual asignado {mode === 'span' && '(solo en modo por superficie)'}</span>
            <select
              aria-label="Visual asignado"
              value={sel.visualId ?? ''}
              onChange={(e) => st().updateSurface(sel.id, { visualId: e.target.value || null }, true)}
              className="min-h-11 w-full rounded-control border border-line bg-surface-2 px-3"
            >
              <option value="">Usar el del perfil</option>
              {VISUALS.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              {media.map((m) => <option key={m.id} value={`media:${m.id}`}>{m.name}</option>)}
            </select>
          </label>
          <div className="flex gap-2">
            <Button block icon={<Copy size={18} />} onClick={() => st().duplicateSurfaceById(sel.id)}>Duplicar</Button>
            <Button block variant="danger" icon={<Trash2 size={18} />} onClick={() => st().removeSurface(sel.id)}>Eliminar</Button>
          </div>
        </Section>
      ) : (
        <p className="text-sm text-text-2">Selecciona una superficie para ajustar su apariencia.</p>
      )}
    </Sheet>
  )
}

/** The field may be empty while typing. The surface keeps its last valid name until there is a new one. */
function SurfaceName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState(name)
  return (
    <label className="block space-y-1">
      <span className="text-sm text-text-2">Nombre</span>
      <input
        aria-label="Nombre de la superficie"
        value={draft}
        maxLength={MAX_NAME}
        onChange={(e) => {
          setDraft(e.target.value)
          if (e.target.value.trim()) onRename(e.target.value)
        }}
        onBlur={() => setDraft(name)}
        className="min-h-11 w-full rounded-control border border-line bg-surface-2 px-3"
      />
    </label>
  )
}
