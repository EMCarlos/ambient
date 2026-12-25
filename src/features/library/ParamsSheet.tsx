import { ExternalLink, RotateCcw } from 'lucide-react'
import { LICENSE_URL, resolveParams, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { PALETTE_NAMES, PARAM_SPECS, type ParamKey } from '@/engine/visuals/types'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { Segmented, Slider } from '@/ui/Controls'
import { Sheet } from '@/ui/Sheet'

const MEDIA_PARAMS: ParamKey[] = ['brightness', 'contrast', 'saturation', 'scale', 'intensity']

export function ParamsSheet({ visualId, onClose }: { visualId: string | null; onClose: () => void }) {
  const profile = useStore((s) => s.profile)
  const set = useStore((s) => s.setVisualParams)
  const id = visualId ?? profile.visualId
  const meta = VISUAL_BY_ID.get(id)
  const params = resolveParams(id, profile.visualParams[id])
  const keys = meta?.params ?? MEDIA_PARAMS
  const reset = () => useStore.getState().patchProfile({ visualParams: Object.fromEntries(Object.entries(profile.visualParams).filter(([k]) => k !== id)) })

  return (
    <Sheet open={visualId !== null} title={meta?.name ?? 'Archivo propio'} onClose={onClose}>
      {meta?.credit && (
        <div className="space-y-1 rounded-control border border-line bg-surface-1 p-3 text-sm" data-testid="credit-note">
          <p className="text-text-1">Adaptación de “{meta.credit.work}”, de {meta.credit.author}.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={meta.credit.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-accent-soft underline-offset-4 hover:underline">Ver el original <ExternalLink size={14} aria-hidden /></a>
            <a href={LICENSE_URL[meta.credit.license]} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-text-2 underline-offset-4 hover:underline">Licencia {meta.credit.license}</a>
          </p>
        </div>
      )}
      {keys.map((k) =>
        k === 'palette' ? (
          <div key={k} className="space-y-2">
            <div className="text-sm text-text-2">Paleta</div>
            <Segmented label="Paleta" value={Math.round(params.palette)} options={PALETTE_NAMES.map((n, i) => ({ value: i, label: n }))} onChange={(v) => set(id, { palette: v })} />
          </div>
        ) : (
          <Slider
            key={k}
            label={PARAM_SPECS[k].label}
            value={params[k]}
            min={PARAM_SPECS[k].min}
            max={PARAM_SPECS[k].max}
            step={PARAM_SPECS[k].step}
            format={k === 'direction' ? (v) => `${Math.round(v)}°` : undefined}
            onChange={(v) => set(id, { [k]: v })}
          />
        ),
      )}
      <Button block icon={<RotateCcw size={16} />} onClick={reset}>Restablecer valores</Button>
    </Sheet>
  )
}
