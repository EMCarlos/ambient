import { Heart } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { gelNumber, gelTint, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { previewHub } from '@/engine/renderer/preview'

/** Library gel: catalog number, live shader preview through the tinted film, and a favourite toggle. */
export function VisualCard({ id, selected, favorite, onSelect, onFavorite }: {
  id: string
  selected: boolean
  favorite: boolean
  onSelect: () => void
  onFavorite: () => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const meta = VISUAL_BY_ID.get(id)
  useEffect(() => (ref.current ? previewHub.register(ref.current, id) : undefined), [id])
  if (!meta) return null
  return (
    <div className="gel" data-on={selected} style={{ '--gel': gelTint(id) } as CSSProperties} data-testid={`visual-${id}`}>
      <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={`Usar ${meta.name}`} className="press block w-full p-2 pt-6 text-left">
        <span className="font-display block px-1 text-[26px] leading-none tabular">{gelNumber(id)}</span>
        <span className="mt-2 block aspect-[4/3] overflow-hidden rounded-[6px] bg-bg">
          <canvas ref={ref} className="size-full object-cover" aria-hidden />
        </span>
        <span className="mt-2 block px-1 text-[15px] leading-tight font-semibold">{meta.name}</span>
        <span className={`mt-0.5 block px-1 pb-1 text-[13px] leading-snug ${selected ? 'text-text-1' : 'text-text-2'}`}>{selected ? 'Sobre tu cocina ahora' : meta.credit ? `De ${meta.credit.author}, ${meta.credit.license}` : meta.description}</span>
      </button>
      <button
        type="button"
        onClick={onFavorite}
        aria-label={favorite ? `Quitar ${meta.name} de favoritos` : `Marcar ${meta.name} como favorito`}
        aria-pressed={favorite}
        className="press absolute top-1 right-1 flex size-11 items-center justify-center rounded-full"
      >
        <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}

/** A narrow gel strip for the Inicio fan; `offset` is its distance from the active strip. */
export function GelStrip({ id, name, active, offset, favorite, onSelect }: {
  id: string
  name: string
  active: boolean
  offset: number
  favorite: boolean
  onSelect: () => void
}) {
  const tilt = Math.max(-3, Math.min(3, offset)) * 4
  return (
    <div data-testid={`visual-${id}`} className="shrink-0 snap-center">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        aria-label={`Usar ${name}`}
        data-on={active}
        className="gel press flex h-[172px] w-[88px] flex-col justify-between px-2.5 pt-7 pb-3 text-left"
        style={{ '--gel': gelTint(id), transform: `rotate(${tilt}deg) translateY(${active ? -8 : Math.abs(tilt) * 0.7}px)` } as CSSProperties}
      >
        <span className="font-display text-[26px] leading-none tabular">{gelNumber(id)}</span>
        <span className="text-[13px] leading-tight font-semibold">
          {name}
          {favorite && <Heart size={12} className="ml-1 inline align-[-1px]" fill="currentColor" aria-label="Favorito" />}
        </span>
      </button>
    </div>
  )
}
