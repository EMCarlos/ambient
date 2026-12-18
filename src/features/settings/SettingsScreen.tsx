import { ChevronDown, Copy, Download, Mic, PlayCircle, Trash2, Tv, Upload } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { audioReactive } from '@/engine/audio/audioReactive'
import { GRADE_PRESETS, LUMEN_NOTE, PRESET_BY_ID } from '@/profiles/presets'
import { useStore } from '@/store'
import type { Quality } from '@/store/types'
import { Button } from '@/ui/Button'
import { Section, Segmented, Slider, Toggle } from '@/ui/Controls'
import { buildPool } from '@/engine/visuals/selection'
import { gelNumber, gelTint, LICENSE_URL, VISUALS, VISUAL_BY_ID } from '@/engine/visuals/meta'

const OUTPUTS = [
  { value: '1280x720', label: '16:9' },
  { value: '1024x768', label: '4:3' },
  { value: '1920x804', label: '21:9' },
  { value: '1080x1080', label: '1:1' },
]

const chip = (on: boolean) => `press min-h-11 rounded-full border px-4 text-sm ${on ? 'border-amber bg-amber-tint font-semibold text-amber-soft' : 'border-line bg-surface-1 text-text-2'}`

function Advanced({ children }: { children: ReactNode }) {
  return (
    <details className="group rounded-card border border-line bg-surface-1">
      <summary className="press flex min-h-14 cursor-pointer list-none items-center justify-between px-4 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
        Avanzado
        <span className="flex items-center gap-2 text-sm font-normal text-text-3">Salida, color fino, rendimiento <ChevronDown size={18} className="group-open:rotate-180" /></span>
      </summary>
      <div className="space-y-8 border-t border-line px-4 pt-5 pb-6">{children}</div>
    </details>
  )
}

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
      st.setToast(e instanceof Error && e.name !== 'ZodError' ? e.message : 'Ese archivo no es un perfil de AMBIENT válido. Exporta uno desde Ajustes y vuelve a intentarlo.')
    }
  }

  const toggleAudio = async (on: boolean) => {
    if (!on) { audioReactive.stop(); st.patchSettings({ audioReactive: false }); return }
    setMicBusy(true)
    try {
      await audioReactive.start()
      st.patchSettings({ audioReactive: true })
    } catch (e) {
      st.setToast(e instanceof Error && e.name === 'NotAllowedError' ? 'Permiso de micrófono denegado. Actívalo en los ajustes del navegador.' : 'No se pudo usar el micrófono.')
    } finally { setMicBusy(false) }
  }

  const pool = buildPool({ playlist: [], favorites: [], favoritesOnly: false })
  const outputValue = `${profile.output.width}x${profile.output.height}`

  return (
    <main className="scroll-y safe-t flex-1 space-y-8 px-4 pb-10">
      <header className="pt-2"><h1 className="font-display text-[34px] leading-none">Ajustes</h1></header>

      <Section title="Perfiles de mapping">
        <ul className="space-y-2">
          {profiles.map((p) => {
            const on = p.id === profile.id
            return (
              <li key={p.id} className={`flex items-center gap-2 rounded-control border p-1 pl-4 ${on ? 'border-amber bg-amber-tint' : 'border-line bg-surface-1'}`}>
                <button type="button" className="press min-h-12 min-w-0 flex-1 text-left" onClick={() => st.selectProfile(p.id)} aria-pressed={on}>
                  <div className={`truncate font-semibold ${on ? 'text-amber-soft' : 'text-text-1'}`}>{p.name}</div>
                  <div className={`text-xs ${on ? 'text-amber-soft' : 'text-text-2'}`}>{p.surfaces.length} superficies{on ? ', en uso' : ''}</div>
                </button>
                {profiles.length > 1 && <button type="button" aria-label={`Eliminar ${p.name}`} className="press flex size-11 items-center justify-center rounded-[11px] text-text-2 hover:text-danger" onClick={() => st.removeProfile(p.id)}><Trash2 size={18} /></button>}
              </li>
            )
          })}
        </ul>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo perfil (Cocina, Living…)" aria-label="Nombre del nuevo perfil" maxLength={40} className="min-h-11 min-w-0 flex-1 rounded-control border border-line bg-surface-2 px-3" />
          <Button variant="primary" onClick={() => { st.newProfile(name || 'Nuevo perfil'); setName('') }}>Crear</Button>
        </div>
        <div className="space-y-2">
          <div className="text-sm text-text-2">Con el perfil en uso, {profile.name}:</div>
          <div className="grid grid-cols-3 gap-2">
            <Button icon={<Copy size={16} />} onClick={() => st.duplicateProfile()}>Duplicar</Button>
            <Button icon={<Download size={16} />} onClick={download}>Exportar</Button>
            <Button icon={<Upload size={16} />} onClick={() => fileRef.current?.click()}>Importar</Button>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Importar perfil JSON" data-testid="import-input" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} />
      </Section>

      <Section title="Material de la superficie">
        <p className="text-sm text-text-2">Elige el material de tus muebles; AMBIENT ajusta el color para que la luz se note.</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Preset de superficie">
          {GRADE_PRESETS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={profile.gradePreset === p.id} onClick={() => st.setGradePreset(p.id)} className={chip(profile.gradePreset === p.id)}>{p.name}</button>
          ))}
        </div>
        <p className="text-sm text-text-1">{PRESET_BY_ID.get(profile.gradePreset as never)?.hint ?? 'Ajuste personalizado desde Avanzado.'}</p>
        <p className="rounded-control border border-line bg-surface-1 p-3 text-sm text-text-2">{LUMEN_NOTE}</p>
      </Section>

      <Section title="Reproducción">
        <Toggle label="Reproducción automática" hint="Cambia de gelatina cada cierto tiempo" checked={profile.playback.autoplay} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, autoplay: v } })} />
        {profile.playback.autoplay && (
          <>
            <Slider label="Cambiar cada" value={profile.playback.intervalSec} min={10} max={600} step={5} format={(v) => (v >= 60 ? `${Math.floor(v / 60)} min ${Math.round(v % 60)} s` : `${Math.round(v)} s`)} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, intervalSec: v } })} />
            <Toggle label="Orden aleatorio" checked={profile.playback.shuffle} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, shuffle: v } })} />
            <Toggle label="Solo favoritos" checked={settings.favoritesOnly} onChange={(v) => st.patchSettings({ favoritesOnly: v })} />
          </>
        )}
        <Slider label="Transición entre visuales" value={profile.playback.crossfadeSec} min={0} max={8} step={0.5} format={(v) => `${v.toFixed(1).replace('.', ',')} s`} onChange={(v) => st.patchProfile({ playback: { ...profile.playback, crossfadeSec: v } })} />
        <div className="space-y-2">
          <div className="text-sm text-text-2">Apagar la pared después de</div>
          <Segmented<number> label="Temporizador de apagado" value={st.sleepMinutes} options={[{ value: 0, label: 'Nunca' }, { value: 15, label: '15 min' }, { value: 30, label: '30 min' }, { value: 60, label: '1 h' }, { value: 120, label: '2 h' }]} onChange={(v) => st.startSleep(v || null)} />
        </div>
        <div className="space-y-2">
          <div className="text-sm text-text-2">En la rotación: {profile.playback.playlist.length ? `${profile.playback.playlist.length} gelatinas` : 'todas'}</div>
          <div className="flex flex-wrap gap-2">
            {pool.map((id) => {
              const on = profile.playback.playlist.includes(id)
              return (
                <button key={id} type="button" aria-pressed={on} onClick={() => st.patchProfile({ playback: { ...profile.playback, playlist: on ? profile.playback.playlist.filter((x) => x !== id) : [...profile.playback.playlist, id] } })} className={`${chip(on)} flex items-center gap-2 pl-2.5`}>
                  <span aria-hidden className="size-3 rounded-full" style={{ background: gelTint(id) } as CSSProperties} />
                  {VISUAL_BY_ID.get(id)?.name}
                </button>
              )
            })}
          </div>
        </div>
        <Toggle label="Reactivo al audio" hint="Usa el micrófono; no se graba nada" checked={settings.audioReactive} onChange={(v) => void toggleAudio(v)} />
        {micBusy && <p className="text-sm text-text-2"><Mic size={14} className="inline" /> Esperando permiso…</p>}
      </Section>

      <Section title="Créditos de las gelatinas Pro">
        <p className="text-sm text-text-2">Estas gelatinas son adaptaciones de obras con licencia abierta. Se usan sin fines comerciales y con el crédito de sus autores.</p>
        <ul className="space-y-2" data-testid="pro-credits">
          {VISUALS.filter((v) => v.credit).map((v) => (
            <li key={v.id} className="rounded-control border border-line bg-surface-1 px-4 py-2 text-sm">
              <div className="text-text-1"><span className="font-display tabular" style={{ color: gelTint(v.id) }}>{gelNumber(v.id)}</span> {v.name}, adaptación de “{v.credit!.work}”, de {v.credit!.author}</div>
              <div className="flex flex-wrap gap-x-4">
                <a href={v.credit!.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-amber-soft underline-offset-4 hover:underline">Original en Shadertoy</a>
                <a href={LICENSE_URL[v.credit!.license]} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-text-2 underline-offset-4 hover:underline">{v.credit!.license}</a>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Conexión y ayuda">
        <Button block icon={<Tv size={18} />} onClick={() => st.go('receiver')}>Usar este dispositivo como receptor</Button>
        <Button block icon={<PlayCircle size={18} />} onClick={() => { st.patchSettings({ onboardingDone: false }); st.go('onboarding') }} data-testid="restart-onboarding">Ver el tutorial otra vez</Button>
      </Section>

      <Advanced>
        <Section title="Salida de proyección">
          <p className="text-sm text-warn">El HY320 Mini proyecta 1280×720 (16:9). Cambiar la relación vuelve a encuadrar todo tu mapping.</p>
          <Segmented label="Relación de aspecto de salida" value={outputValue} options={OUTPUTS} onChange={(v) => { const [w, h] = v.split('x').map(Number); st.patchProfile({ output: { width: w!, height: h! } }) }} />
          <Segmented label="Modo de visuales" value={profile.mode} options={[{ value: 'span', label: 'Uno para todo' }, { value: 'independent', label: 'Uno por superficie' }]} onChange={(v) => st.patchProfile({ mode: v })} />
          <p className="text-sm text-text-2">{profile.mode === 'span' ? 'Una misma gelatina cruza todas las superficies sin costuras.' : 'Cada superficie puede tener su propia gelatina (se elige en Mapping, Superficies).'}</p>
        </Section>

        <Section title="Color fino">
          <Slider label="Exposición" value={profile.grade.exposure} min={0.4} max={2.2} step={0.05} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, exposure: v } })} />
          <Slider label="Gamma" value={profile.grade.gamma} min={0.5} max={1.6} step={0.02} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, gamma: v } })} />
          <Slider label="Contraste" value={profile.grade.contrast} min={0.6} max={2} step={0.05} onChange={(v) => st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, contrast: v } })} />
          {(['Rojo', 'Verde', 'Azul'] as const).map((label, i) => (
            <Slider key={label} label={`Corrección ${label}`} value={profile.grade.rgb[i]!} min={0.5} max={1.5} step={0.02} onChange={(v) => { const rgb = [...profile.grade.rgb] as [number, number, number]; rgb[i] = v; st.patchProfile({ gradePreset: 'custom', grade: { ...profile.grade, rgb } }) }} />
          ))}
        </Section>

        <Section title="Rendimiento">
          <Segmented<Quality> label="Calidad gráfica" value={settings.quality} options={[{ value: 'auto', label: 'Auto' }, { value: 'low', label: 'Baja' }, { value: 'medium', label: 'Media' }, { value: 'high', label: 'Alta' }]} onChange={(v) => st.patchSettings({ quality: v })} />
          <Toggle label="Modo de bajo consumo" hint="30 FPS y menor resolución; ignora el límite de abajo" checked={settings.lowPower} onChange={(v) => st.patchSettings({ lowPower: v })} />
          {!settings.lowPower && <Segmented<number> label="Cuadros por segundo" value={settings.fps} options={[{ value: 30, label: '30 FPS' }, { value: 60, label: '60 FPS' }]} onChange={(v) => st.patchSettings({ fps: v as 30 | 60 })} />}
          <Toggle label="Mostrar FPS" checked={settings.showFps} onChange={(v) => st.patchSettings({ showFps: v })} />
        </Section>
      </Advanced>
    </main>
  )
}
