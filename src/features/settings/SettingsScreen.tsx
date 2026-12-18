import { Download, Mic, PlayCircle, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { audioReactive } from '@/engine/audio/audioReactive'
import { GRADE_PRESETS, LUMEN_NOTE, PRESET_BY_ID } from '@/profiles/presets'
import { useStore } from '@/store'
import type { Quality } from '@/store/types'
import { Button } from '@/ui/Button'
import { Section, Segmented, Slider, Toggle } from '@/ui/Controls'
import { buildPool } from '@/engine/visuals/selection'
import { VISUAL_BY_ID } from '@/engine/visuals/meta'

const OUTPUTS = [
  { value: '1280x720', label: '16:9' },
  { value: '1024x768', label: '4:3' },
  { value: '1920x804', label: '21:9' },
  { value: '1080x1080', label: '1:1' },
]

export function SettingsScreen() {
  const st = useStore()
  const { profile, settings, profiles } = st
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [micBusy, setMicBusy] = useState(false)

  const download = () => {
    const blob = new Blob([st.exportProfile()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ambient-${profile.name.replace(/[^\w-]+/g, '-').toLowerCase()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const importFile = async (file?: File) => {
    if (!file) return
    try {
      const p = st.importProfile(await file.text())
      st.setToast(`Perfil “${p.name}” importado.`)
    } catch (e) {
      st.setToast(e instanceof Error ? e.message : 'No se pudo importar el perfil.')
    }
  }

  const toggleAudio = async (on: boolean) => {
    if (!on) { audioReactive.stop(); st.patchSettings({ audioReactive: false }); return }
    setMicBusy(true)
    try {
      await audioReactive.start()
      st.patchSettings({ audioReactive: true })
    } catch (e) {
      st.setToast(e instanceof Error && e.name === 'NotAllowedError' ? 'Permiso de micrófono denegado.' : 'No se pudo usar el micrófono.')
    } finally { setMicBusy(false) }
  }

  const pool = buildPool({ playlist: [], favorites: [], favoritesOnly: false })
  const outputValue = `${profile.output.width}x${profile.output.height}`

  return (
    <main className="scroll-y safe-t flex-1 space-y-8 px-4 pb-8">
      <header className="pt-2"><h1 className="font-display text-3xl">Ajustes</h1></header>

      <Section title="Perfiles de mapping">
        <div className="space-y-2">
          {profiles.map((p) => (
            <div key={p.id} className={`flex items-center gap-2 rounded-card border p-2 pl-4 ${p.id === profile.id ? 'border-ember-500' : 'border-ink-700'} bg-ink-900`}>
              <button type="button" className="press min-h-11 min-w-0 flex-1 text-left" onClick={() => st.selectProfile(p.id)} aria-pressed={p.id === profile.id}>
                <div className="truncate">{p.name}</div>
                <div className="text-xs text-ink-300">{p.surfaces.length} superficies</div>
              </button>
              {profiles.length > 1 && <button type="button" aria-label={`Eliminar ${p.name}`} className="press flex size-11 items-center justify-center text-ink-300 hover:text-danger" onClick={() => st.removeProfile(p.id)}><Trash2 size={18} /></button>}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo perfil (Cocina, Living…)" aria-label="Nombre del nuevo perfil" maxLength={40} className="min-h-11 min-w-0 flex-1 rounded-control border border-ink-700 bg-ink-800 px-3" />
          <Button variant="primary" onClick={() => { st.newProfile(name || 'Nuevo perfil'); setName('') }}>Crear</Button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => st.duplicateProfile()}>Duplicar</Button>
          <Button icon={<Download size={16} />} onClick={download}>Exportar</Button>
          <Button icon={<Upload size={16} />} onClick={() => fileRef.current?.click()}>Importar</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Importar perfil JSON" data-testid="import-input" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} />
      </Section>

      <Section title="Salida de proyección">
        <Segmented label="Relación de aspecto de salida" value={outputValue} options={OUTPUTS} onChange={(v) => { const [w, h] = v.split('x').map(Number); st.patchProfile({ output: { width: w!, height: h! } }) }} />
        <p className="text-sm text-ink-300">Se guarda en el perfil y no cambia durante la reproducción. El HY320 Mini proyecta 1280×720 (16:9).</p>
        <Segmented label="Modo de visuales" value={profile.mode} options={[{ value: 'span', label: 'Continuo' }, { value: 'independent', label: 'Independiente' }]} onChange={(v) => st.patchProfile({ mode: v })} />
        <p className="text-sm text-ink-300">{profile.mode === 'span' ? 'Un mismo visual cruza todas las superficies sin costuras.' : 'Cada superficie puede tener su propio visual (se elige en Mapping).'}</p>
      </Section>

      <Section title="Superficie oscura">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Preset de superficie">
          {GRADE_PRESETS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={profile.gradePreset === p.id} onClick={() => st.setGradePreset(p.id)} className={`press min-h-11 rounded-full border px-4 text-sm ${profile.gradePreset === p.id ? 'border-ember-500 bg-ember-500 text-ink-950' : 'border-ink-700 bg-ink-800'}`}>{p.name}</button>
          ))}
        </div>
        <p className="text-sm text-ink-300">{PRESET_BY_ID.get(profile.gradePreset as never)?.hint ?? 'Ajuste personalizado.'}</p>
        <Slider label="Exposición" value={profile.grade.exposure} min={0.4} max={2.2} step={0.05} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, exposure: v } })} />
        <Slider label="Gamma" value={profile.grade.gamma} min={0.5} max={1.6} step={0.02} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, gamma: v } })} />
        <Slider label="Contraste" value={profile.grade.contrast} min={0.6} max={2} step={0.05} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, contrast: v } })} />
        {(['Rojo', 'Verde', 'Azul'] as const).map((label, i) => (
          <Slider key={label} label={`Corrección ${label}`} value={profile.grade.rgb[i]!} min={0.5} max={1.5} step={0.02} onChange={(v) => { const rgb = [...profile.grade.rgb] as [number, number, number]; rgb[i] = v; st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, rgb } }) }} />
        ))}
        <p className="rounded-control bg-ink-800 p-3 text-sm text-ink-300">{LUMEN_NOTE}</p>
      </Section>

      <Section title="Reproducción">
        <Toggle label="Reproducción automática" hint="Cambia de visual cada cierto tiempo" checked={profile.playback.autoplay} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, autoplay: v } })} />
        {profile.playback.autoplay && (
          <>
            <Slider label="Cambiar cada" value={profile.playback.intervalSec} min={10} max={600} step={5} format={(v) => `${Math.round(v)} s`} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, intervalSec: v } })} />
            <Toggle label="Orden aleatorio" checked={profile.playback.shuffle} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, shuffle: v } })} />
            <Toggle label="Solo favoritos" checked={settings.favoritesOnly} onChange={(v) => st.patchSettings({ favoritesOnly: v })} />
          </>
        )}
        <Slider label="Transición entre visuales" value={profile.playback.crossfadeSec} min={0} max={8} step={0.5} format={(v) => `${v.toFixed(1)} s`} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, crossfadeSec: v } })} />
        <div className="space-y-2">
          <div className="text-sm text-ink-300">Temporizador de apagado</div>
          <Segmented<number> label="Temporizador de apagado" value={st.sleepMinutes} options={[{ value: 0, label: 'No' }, { value: 15, label: '15 min' }, { value: 30, label: '30 min' }, { value: 60, label: '1 h' }, { value: 120, label: '2 h' }]} onChange={(v) => st.startSleep(v || null)} />
        </div>
        <div className="space-y-2">
          <div className="text-sm text-ink-300">Playlist ({profile.playback.playlist.length ? `${profile.playback.playlist.length} visuales` : 'todos'})</div>
          <div className="flex flex-wrap gap-2">
            {pool.map((id) => {
              const on = profile.playback.playlist.includes(id)
              return <button key={id} type="button" aria-pressed={on} onClick={() => st.patchProfile({ playback: { ...profile.playback, playlist: on ? profile.playback.playlist.filter((x) => x !== id) : [...profile.playback.playlist, id] } })} className={`press min-h-11 rounded-full border px-3 text-sm ${on ? 'border-ember-500 bg-ember-500 text-ink-950' : 'border-ink-700 bg-ink-800'}`}>{VISUAL_BY_ID.get(id)?.name}</button>
            })}
          </div>
        </div>
      </Section>

      <Section title="Rendimiento">
        <Segmented<Quality> label="Calidad gráfica" value={settings.quality} options={[{ value: 'auto', label: 'Auto' }, { value: 'low', label: 'Baja' }, { value: 'medium', label: 'Media' }, { value: 'high', label: 'Alta' }]} onChange={(v) => st.patchSettings({ quality: v })} />
        <Segmented<number> label="Cuadros por segundo" value={settings.fps} options={[{ value: 30, label: '30 FPS' }, { value: 60, label: '60 FPS' }]} onChange={(v) => st.patchSettings({ fps: v as 30 | 60 })} />
        <Toggle label="Modo de bajo consumo" hint="30 FPS y menor resolución" checked={settings.lowPower} onChange={(v) => st.patchSettings({ lowPower: v })} />
        <Toggle label="Mostrar FPS" checked={settings.showFps} onChange={(v) => st.patchSettings({ showFps: v })} />
        <Toggle label="Reactivo al audio" hint="Usa el micrófono; no se graba nada" checked={settings.audioReactive} onChange={(v) => void toggleAudio(v)} />
        {micBusy && <p className="text-sm text-ink-300"><Mic size={14} className="inline" /> Esperando permiso…</p>}
      </Section>

      <Section title="Conexión y ayuda">
        <Button block onClick={() => st.go('receiver')}>Abrir receptor en este dispositivo</Button>
        <Button block icon={<PlayCircle size={18} />} onClick={() => { st.patchSettings({ onboardingDone: false }); st.go('onboarding') }} data-testid="restart-onboarding">Reiniciar tutorial</Button>
      </Section>
    </main>
  )
}
