import { RotateCcw } from 'lucide-react'
import { resolveParams, VISUAL_BY_ID } from '@/engine/visuals/meta'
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
      {keys.map((k) =>
        k === 'palette' ? (
          <div key={k} className="space-y-2">
            <div className="text-sm text-ink-300">Paleta</div>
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
