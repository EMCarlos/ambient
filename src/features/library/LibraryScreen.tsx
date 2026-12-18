import { ImagePlus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { CATEGORY_LABELS, gelNumber, gelTint, VISUALS, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { VisualCard } from '@/ui/VisualCard'
import { ParamsSheet } from './ParamsSheet'

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'organic', label: CATEGORY_LABELS.organic },
  { value: 'geometric', label: CATEGORY_LABELS.geometric },
  { value: 'ambient', label: CATEGORY_LABELS.ambient },
  { value: 'ascii', label: CATEGORY_LABELS.ascii },
  { value: 'pro', label: CATEGORY_LABELS.pro },
  { value: 'fav', label: 'Favoritos' },
]

export function LibraryScreen() {
  const profile = useStore((s) => s.profile)
  const favorites = useStore((s) => s.settings.favorites)
  const media = useStore((s) => s.media)
  const [filter, setFilter] = useState('all')
  const [paramsFor, setParamsFor] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const s = useStore.getState

  const list = VISUALS.filter((v) => (filter === 'all' ? true : filter === 'fav' ? favorites.includes(v.id) : v.category === filter))
  const activeMedia = media.find((m) => `media:${m.id}` === profile.visualId)
  const activeName = VISUAL_BY_ID.get(profile.visualId)?.name ?? activeMedia?.name ?? 'Archivo propio'

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      const info = await s().addMedia(file)
      s().setVisual(`media:${info.id}`)
      s().setToast(`“${info.name}” agregado.`)
    } catch (e) {
      s().setToast(e instanceof Error ? e.message : 'No se pudo importar el archivo.')
    }
  }

  return (
    <main className="scroll-y safe-t flex-1 space-y-5 px-4 pb-8">
      <header className="space-y-1 pt-2">
        <h1 className="font-display text-[34px] leading-none">Visuales</h1>
        <p className="text-sm text-text-2">{VISUALS.length} gelatinas generadas en vivo. Cambiar de gelatina no mueve tu mapping.</p>
      </header>

      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-line bg-bg px-4 py-3">
        <div className="flex min-w-0 items-baseline gap-2" aria-label={`En uso: ${activeName}`}>
          <span className="font-display text-lg tabular" style={{ color: activeMedia ? 'var(--color-steel-soft)' : gelTint(profile.visualId) }}>{gelNumber(profile.visualId)}</span>
          <span className="font-display truncate text-xl leading-tight">{activeName}</span>
        </div>
        <Button icon={<SlidersHorizontal size={16} />} onClick={() => setParamsFor(profile.visualId)} data-testid="open-params">Ajustar</Button>
      </div>

      <div role="radiogroup" aria-label="Categoría" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`press min-h-11 rounded-full border px-4 text-sm ${filter === f.value ? 'border-amber bg-amber-tint font-semibold text-amber-soft' : 'border-line bg-surface-1 text-text-2'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.map((v) => (
          <VisualCard key={v.id} id={v.id} selected={profile.visualId === v.id} favorite={favorites.includes(v.id)} onSelect={() => s().setVisual(v.id)} onFavorite={() => s().toggleFavorite(v.id)} />
        ))}
      </div>
      {list.length === 0 && <p className="rounded-control border border-dashed border-line-strong p-6 text-center text-text-2">Aún no tienes favoritos. Toca el corazón de cualquier gelatina para guardarla aquí.</p>}

      <section className="space-y-3 border-t border-line pt-5">
        <h2 className="text-[15px] font-semibold text-text-1">{CATEGORY_LABELS.media}</h2>
        <p className="text-sm text-text-2">Tus fotos o videos MP4 también pueden ir a la pared. Se guardan solo en este dispositivo.</p>
        <input ref={fileRef} type="file" accept="image/*,video/mp4,video/*" className="sr-only" data-testid="media-input" aria-label="Importar imagen o video" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
        <Button block icon={<ImagePlus size={18} />} onClick={() => fileRef.current?.click()}>Importar imagen o video MP4</Button>
        {media.map((m) => {
          const on = profile.visualId === `media:${m.id}`
          return (
            <div key={m.id} className="gel flex items-center justify-between gap-2 p-2 pl-4" data-on={on} style={{ '--gel': 'var(--color-steel)' } as CSSProperties}>
              <button type="button" className="press min-h-11 min-w-0 flex-1 pt-3 text-left" onClick={() => s().setVisual(`media:${m.id}`)} aria-pressed={on}>
                <div className="truncate font-semibold">{m.name}</div>
                <div className={`text-xs ${on ? 'text-text-1' : 'text-text-2'}`}>{m.type === 'video' ? 'Video' : 'Imagen'}, {(m.size / 1048576).toFixed(1).replace('.', ',')} MB</div>
              </button>
              <button type="button" aria-label={`Eliminar ${m.name}`} className="press flex size-11 items-center justify-center hover:text-danger" onClick={() => void s().removeMedia(m.id)}><Trash2 size={18} /></button>
            </div>
          )
        })}
      </section>
      <ParamsSheet visualId={paramsFor} onClose={() => setParamsFor(null)} />
    </main>
  )
}
