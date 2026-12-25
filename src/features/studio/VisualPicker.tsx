import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { Surface } from '@/engine/mapping/types'
import { gelNumber, gelTint, isMediaId, VISUAL_BY_ID, VISUALS } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import type { MediaInfo } from '@/store/types'
import { Button } from '@/ui/Button'
import { Sheet } from '@/ui/Sheet'
import { VisualCard } from '@/ui/VisualCard'

export const visualName = (id: string, media: readonly MediaInfo[]) =>
  VISUAL_BY_ID.get(id)?.name ?? media.find((m) => `media:${m.id}` === id)?.name ?? 'Archivo propio'

const tintOf = (id: string) => ({ '--gel': isMediaId(id) ? 'var(--color-steel)' : gelTint(id) }) as CSSProperties

/** A cut of the visual's gel with its number, to recognise it at a glance. */
export function GelChip({ id }: { id: string }) {
  return (
    <span aria-hidden className="gel flex h-14 w-11 shrink-0 items-end justify-center pb-1.5" data-on style={tintOf(id)}>
      <span className="font-display text-base leading-none tabular">{gelNumber(id)}</span>
    </span>
  )
}

/** Swatchbook for one surface. It stays open after a choice, because the result is on the wall. */
export function VisualPicker({ surface, open, onClose }: { surface: Surface; open: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile)
  const favorites = useStore((s) => s.settings.favorites)
  const media = useStore((s) => s.media)
  const st = useStore.getState
  const alone = profile.surfaces.length === 1
  const own = profile.mode === 'independent' ? surface.visualId : null
  const shown = own ?? profile.visualId
  // Alone, its own visual would hide the one picked in Inicio and stop the rotation.
  const pick = (id: string) => (alone ? st().shareVisual(id) : st().setSurfaceVisual(surface.id, id))

  return (
    <Sheet open={open} title={`Visual de ${surface.name}`} onClose={onClose} tall>
      {!alone && (
        <div className="space-y-3">
          <button
            type="button"
            aria-pressed={!own}
            onClick={() => st().setSurfaceVisual(surface.id, null)}
            className={`press flex min-h-16 w-full items-center gap-3 rounded-control border px-3 py-2 text-left ${own ? 'border-line bg-surface-2' : 'border-amber bg-amber-tint'}`}
          >
            <GelChip id={profile.visualId} />
            <span className="min-w-0 flex-1">
              <span className={`block text-[15px] font-semibold ${own ? 'text-text-1' : 'text-amber-soft'}`}>El de la escena</span>
              <span className="block truncate text-sm text-text-2">{visualName(profile.visualId, media)}. Cambia con la rotación.</span>
            </span>
            {!own && <Check size={20} className="shrink-0 text-amber-soft" />}
          </button>
          {own && <Button block onClick={() => st().shareVisual(own)}>Usar {visualName(own, media)} en todas</Button>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {VISUALS.map((v) => (
          <VisualCard key={v.id} id={v.id} selected={(alone || !!own) && shown === v.id} favorite={favorites.includes(v.id)} onSelect={() => pick(v.id)} onFavorite={() => st().toggleFavorite(v.id)} />
        ))}
      </div>
      {media.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-[15px] font-semibold">Tus archivos</h3>
          {media.map((m) => {
            const id = `media:${m.id}`, on = (alone || !!own) && shown === id
            return (
              <button key={m.id} type="button" aria-pressed={on} data-on={on} onClick={() => pick(id)} className="gel press min-h-14 w-full truncate px-4 pt-5 pb-2 text-left font-semibold" style={tintOf(id)}>
                {m.name}
              </button>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
