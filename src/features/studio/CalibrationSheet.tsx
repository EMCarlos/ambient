import { useStore } from '@/store'
import type { Pattern } from '@/store/types'
import { GRADE_PRESETS, LUMEN_NOTE } from '@/profiles/presets'
import { Section, Slider, Toggle } from '@/ui/Controls'
import { Sheet } from '@/ui/Sheet'

const PATTERN_OPTIONS: { value: Pattern; label: string }[] = [
  { value: 'none', label: 'Ninguno' },
  { value: 'grid', label: 'Rejilla' },
  { value: 'red', label: 'Rojo' },
  { value: 'green', label: 'Verde' },
  { value: 'blue', label: 'Azul' },
  { value: 'white', label: 'Blanco' },
]

/** Calibration overlays, snapping and surface-colour presets. */
export function CalibrationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const calibration = useStore((s) => s.calibration)
  const settings = useStore((s) => s.settings)
  const presetId = useStore((s) => s.profile.gradePreset)
  const st = useStore.getState

  return (
    <Sheet open={open} title="Calibración" onClose={onClose} tall>
      <Section title="Patrón de prueba">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Patrón de prueba">
          {PATTERN_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={calibration.pattern === o.value}
              onClick={() => st().setPattern(o.value)}
              className={`press min-h-11 rounded-control border text-sm ${calibration.pattern === o.value ? 'border-amber bg-amber-tint font-semibold text-amber-soft' : 'border-line bg-surface-2'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-2">Con rojo, verde, azul y blanco compruebas el color real de la pared y el alineado de cada borde.</p>
      </Section>

      <Section title="Guías">
        <Toggle label="Bordes de superficies" checked={calibration.borders} onChange={(v) => st().setCalibration({ borders: v })} />
        <Toggle label="Identificadores" hint="Número y nombre sobre cada superficie." checked={calibration.ids} onChange={(v) => st().setCalibration({ ids: v })} />
        <Toggle label="Medidor de FPS" checked={settings.showFps} onChange={(v) => st().patchSettings({ showFps: v })} />
      </Section>

      <Section title="Imán">
        <Toggle label="Pegar a vértices" hint="Une esquinas cercanas de distintas superficies." checked={settings.snapVertices} onChange={(v) => st().patchSettings({ snapVertices: v })} />
        <Toggle label="Pegar a rejilla" checked={settings.snapGrid} onChange={(v) => st().patchSettings({ snapGrid: v })} />
        <Slider label="Paso de rejilla" value={settings.gridStep} min={0.01} max={0.1} step={0.005} format={(v) => `${(v * 100).toFixed(1)}%`} onChange={(v) => st().patchSettings({ gridStep: v })} />
      </Section>

      <Section title="Superficie de proyección">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Preset de superficie">
          {GRADE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={presetId === p.id}
              onClick={() => st().setGradePreset(p.id)}
              className={`press min-h-11 rounded-control border text-sm ${presetId === p.id ? 'border-amber bg-amber-tint font-semibold text-amber-soft' : 'border-line bg-surface-2'}`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p className="text-sm text-text-2">{GRADE_PRESETS.find((p) => p.id === presetId)?.hint}</p>
        <p className="text-sm text-warn">{LUMEN_NOTE}</p>
      </Section>
    </Sheet>
  )
}
