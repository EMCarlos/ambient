import { Heart } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { VISUAL_BY_ID } from '@/engine/visuals/meta'
import { previewHub } from '@/engine/renderer/preview'

/** Card with a live shader preview that only animates while on screen. */
export function VisualCard({ id, selected, favorite, onSelect, onFavorite, onParams }: {
  id: string
  selected: boolean
  favorite: boolean
  onSelect: () => void
  onFavorite: () => void
  onParams?: () => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const meta = VISUAL_BY_ID.get(id)
  useEffect(() => (ref.current ? previewHub.register(ref.current, id) : undefined), [id])
  if (!meta) return null
  return (
    <div className={`relative overflow-hidden rounded-card border bg-ink-900 ${selected ? 'border-ember-500' : 'border-ink-700'}`} data-testid={`visual-${id}`}>
      <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={`Usar ${meta.name}`} className="press block w-full text-left">
        <div className="aspect-video w-full" style={{ background: `linear-gradient(135deg, ${meta.swatch[0]}, ${meta.swatch[1]})` }}>
          <canvas ref={ref} className="size-full object-cover" aria-hidden />
        </div>
        <div className="px-3 py-3">
          <div className="font-display text-[17px] leading-tight">{meta.name}</div>
          <p className="mt-1 line-clamp-2 min-h-10 text-sm text-ink-300">{meta.description}</p>
        </div>
      </button>
      <button
        type="button"
        onClick={onFavorite}
        aria-label={favorite ? `Quitar ${meta.name} de favoritos` : `Marcar ${meta.name} como favorito`}
        aria-pressed={favorite}
        className="press absolute top-1 right-1 flex size-11 items-center justify-center rounded-full text-ink-100"
      >
        <Heart size={20} className="drop-shadow" fill={favorite ? 'var(--color-ember-500)' : 'none'} color={favorite ? 'var(--color-ember-500)' : 'currentColor'} />
      </button>
      {onParams && (
        <button type="button" onClick={onParams} className="press absolute right-2 bottom-[68px] hidden" aria-hidden tabIndex={-1} />
      )}
    </div>
  )
}
