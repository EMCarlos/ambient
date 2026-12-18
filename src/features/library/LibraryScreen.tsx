import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { CATEGORY_LABELS, VISUALS, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { Segmented } from '@/ui/Controls'
import { VisualCard } from '@/ui/VisualCard'
import { ParamsSheet } from './ParamsSheet'

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'organic', label: 'Orgánico' },
  { value: 'geometric', label: 'Geométrico' },
  { value: 'ambient', label: 'Ambiente' },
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

  const list = VISUALS.filter((v) => (filter === 'all' ? true : filter === 'fav' ? favorites.includes(v.id) : filter === 'ambient' ? v.category === 'ambient' || v.category === 'ascii' : v.category === filter))
  const activeName = VISUAL_BY_ID.get(profile.visualId)?.name ?? media.find((m) => `media:${m.id}` === profile.visualId)?.name ?? 'Archivo propio'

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
    <main className="scroll-y safe-t flex-1 space-y-5 px-4 pb-6">
      <header className="pt-2">
        <h1 className="font-display text-3xl">Visuales</h1>
        <p className="text-sm text-ink-300">Se generan en tiempo real. Cambiar de visual no mueve tu mapping.</p>
      </header>

      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-ink-800 bg-ink-950/95 px-4 py-3 backdrop-blur">
        <div className="min-w-0">
          <div className="text-xs text-ink-300">En uso</div>
          <div className="truncate font-display text-lg">{activeName}</div>
        </div>
        <Button onClick={() => setParamsFor(profile.visualId)} data-testid="open-params">Ajustes</Button>
      </div>

      <div className="overflow-x-auto scroll-y"><div className="min-w-[420px]"><Segmented label="Categoría" value={filter} options={FILTERS} onChange={setFilter} /></div></div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.map((v) => (
          <VisualCard key={v.id} id={v.id} selected={profile.visualId === v.id} favorite={favorites.includes(v.id)} onSelect={() => s().setVisual(v.id)} onFavorite={() => s().toggleFavorite(v.id)} />
        ))}
      </div>
      {list.length === 0 && <p className="py-8 text-center text-ink-300">Aún no tienes favoritos. Toca el corazón en cualquier visual.</p>}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-300">{CATEGORY_LABELS.media}</h2>
        <input ref={fileRef} type="file" accept="image/*,video/mp4,video/*" className="sr-only" data-testid="media-input" aria-label="Importar imagen o video" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
        <Button block icon={<ImagePlus size={18} />} onClick={() => fileRef.current?.click()}>Importar imagen o video MP4</Button>
        {media.map((m) => (
          <div key={m.id} className={`flex items-center justify-between gap-2 rounded-card border p-3 ${profile.visualId === `media:${m.id}` ? 'border-ember-500' : 'border-ink-700'} bg-ink-900`}>
            <button type="button" className="press min-h-11 min-w-0 flex-1 text-left" onClick={() => s().setVisual(`media:${m.id}`)}>
              <div className="truncate">{m.name}</div>
              <div className="text-xs text-ink-300">{m.type === 'video' ? 'Video' : 'Imagen'} · {(m.size / 1048576).toFixed(1)} MB</div>
            </button>
            <button type="button" aria-label={`Eliminar ${m.name}`} className="press flex size-11 items-center justify-center text-ink-300 hover:text-danger" onClick={() => void s().removeMedia(m.id)}><Trash2 size={18} /></button>
          </div>
        ))}
      </section>
      <ParamsSheet visualId={paramsFor} onClose={() => setParamsFor(null)} />
    </main>
  )
}
