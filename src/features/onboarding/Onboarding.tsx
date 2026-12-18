import { ChevronLeft, ChevronRight, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { previewHub } from '@/engine/renderer/preview'
import { VISUAL_BY_ID } from '@/engine/visuals/meta'
import { StageOverlay } from '@/features/studio/StageOverlay'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { EngineView } from '@/ui/EngineView'
import { ConnectionIllustration, MappingIllustration, ProjectorIllustration, SurfacesIllustration } from './Illustrations'

const TOTAL = 9
const AMBIENCES = ['lily-bloom', 'golden-hour', 'aurora', 'nebula', 'ocean-waves', 'bioluminescence']

function Check({ children }: { children: ReactNode }) {
  return <li className="flex gap-2 text-[15px] text-ink-100"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ember-500" />{children}</li>
}

function Stage({ overlay }: { overlay?: boolean }) {
  const [vertex, setVertex] = useState<number | null>(null)
  return (
    <EngineView className="rounded-card border border-ink-700">
      {overlay && <StageOverlay selectedVertex={vertex} onSelectVertex={setVertex} />}
    </EngineView>
  )
}

function WelcomeBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current ? previewHub.register(ref.current, 'lily-bloom') : undefined), [])
  return (
    <>
      <canvas ref={ref} aria-hidden className="absolute inset-0 size-full object-cover opacity-55" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-transparent" />
    </>
  )
}

/** Nine-step guided setup, restartable from Settings. */
export function Onboarding() {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('Mi primer mapping')
  const [saveName, setSaveName] = useState('')
  const [saved, setSaved] = useState(false)
  const surfaces = useStore((s) => s.profile.surfaces)
  const visualId = useStore((s) => s.profile.visualId)
  const profileName = useStore((s) => s.profile.name)
  const st = useStore.getState

  useEffect(() => {
    const s = useStore.getState()
    s.setStudioMode('edit')
    if (step === 5 || step === 6) {
      if (s.profile.surfaces.length === 0) s.addSurface('rect')
      s.setPattern('grid')
    } else {
      s.setPattern('none')
    }
  }, [step])

  useEffect(() => () => useStore.getState().setPattern('none'), [])

  const finish = (to: 'home' | 'projection') => {
    st().patchSettings({ onboardingDone: true })
    if (to === 'projection') st().setStudioMode('preview')
    st().go(to)
  }

  const next = () => setStep((n) => Math.min(TOTAL, n + 1))
  const back = () => setStep((n) => Math.max(1, n - 1))

  return (
    <main className="safe-t relative flex min-h-0 flex-1 flex-col" data-testid="onboarding">
      {step === 1 && <WelcomeBackdrop />}
      <header className="relative z-10 flex items-center justify-between px-4 pt-3">
        <div className="text-sm text-ink-300" aria-live="polite">Paso {step} de {TOTAL}</div>
        <button type="button" onClick={() => finish('home')} className="press min-h-11 px-2 text-sm text-ink-300 hover:text-ink-100">Saltar tutorial</button>
      </header>
      <div className="relative z-10 mx-4 mt-1 flex gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step}>
        {Array.from({ length: TOTAL }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-ember-500' : 'bg-ink-700'}`} />
        ))}
      </div>

      <section className="scroll-y relative z-10 flex-1 space-y-5 px-4 py-5" aria-live="polite">
        {step === 1 && (
          <div className="flex min-h-[60dvh] flex-col justify-end gap-4">
            <h1 className="font-display text-5xl leading-none">AMBIENT</h1>
            <p className="max-w-sm text-lg text-ink-100">Convierte paredes, puertas y muebles de tu cocina en lienzos de luz. Te guiamos en nueve pasos cortos.</p>
          </div>
        )}

        {step === 2 && (
          <>
            <h1 className="font-display text-3xl">Prepara el proyector</h1>
            <ProjectorIllustration />
            <ul className="space-y-3">
              <Check>Colócalo a unos 2–3 m de la pared, firme y a la altura del centro de la escena.</Check>
              <Check>Enciéndelo y espera a que termine de arrancar.</Check>
              <Check>En el HY320 desactiva el keystone automático: el mapping hace esa corrección por ti.</Check>
              <Check>Oscurece la habitación: el HY320 ronda los 200 ANSI lúmenes y rinde mejor con poca luz.</Check>
            </ul>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="font-display text-3xl">Conecta sin cables (o con uno)</h1>
            <ConnectionIllustration />
            <div className="space-y-3 text-[15px] text-ink-100">
              <p><strong>AirPlay:</strong> abre el Centro de control del iPhone, toca Duplicar pantalla y elige el proyector. Una web no puede iniciar el espejo por ti.</p>
              <p><strong>Modo Receptor:</strong> abre AMBIENT en el navegador del proyector, ve a Receptor y escanea el código desde aquí. Es la vía más estable.</p>
              <p><strong>HDMI:</strong> un adaptador USB-C a HDMI da imagen sin latencia. La web no puede detectarlo; verás la imagen en la pared.</p>
            </div>
            <details className="rounded-control border border-ink-700 bg-ink-900 p-3">
              <summary className="min-h-11 cursor-pointer py-2 text-[15px]">Si no conecta</summary>
              <ul className="mt-2 space-y-2 text-sm text-ink-300">
                <li>iPhone y proyector deben estar en la misma red Wi-Fi.</li>
                <li>Reinicia el proyector y vuelve a abrir Duplicar pantalla.</li>
                <li>Si AirPlay no aparece, usa el Modo Receptor o el cable HDMI.</li>
              </ul>
            </details>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="font-display text-3xl">Crea tu primer mapping</h1>
            <MappingIllustration />
            <p className="text-[15px] text-ink-100">Un mapping guarda dónde está cada superficie de tu escena. Dale un nombre para empezar.</p>
            <label className="block space-y-1">
              <span className="text-sm text-ink-300">Nombre del mapping</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 w-full rounded-control border border-ink-700 bg-ink-800 px-3" />
            </label>
            <Button
              variant="primary"
              block
              onClick={() => {
                st().newProfile(name)
                setSaveName(name)
                st().setToast('Mapping creado')
                next()
              }}
              data-testid="onboarding-create"
            >
              Crear mapping
            </Button>
          </>
        )}

        {step === 5 && (
          <>
            <h1 className="font-display text-3xl">Calibra las 4 esquinas</h1>
            <Stage overlay />
            <p className="text-[15px] text-ink-100">Con la rejilla luminosa, arrastra cada esquina hasta que coincida con la superficie real. Toca una esquina y mantén para ver la lupa.</p>
          </>
        )}

        {step === 6 && (
          <>
            <h1 className="font-display text-3xl">Agrega más superficies</h1>
            <Stage overlay />
            <SurfacesIllustration />
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-300" data-testid="onboarding-surface-count">{surfaces.length} {surfaces.length === 1 ? 'superficie' : 'superficies'}</span>
              <Button onClick={() => st().addSurface('quad')} data-testid="onboarding-add-surface">Agregar superficie</Button>
            </div>
          </>
        )}

        {step === 7 && (
          <>
            <h1 className="font-display text-3xl">Guarda tu perfil</h1>
            <p className="text-[15px] text-ink-100">Tu mapping se guarda en este dispositivo y puedes exportarlo desde Ajustes. Elige el nombre final.</p>
            <label className="block space-y-1">
              <span className="text-sm text-ink-300">Nombre del perfil</span>
              <input value={saveName || profileName} onChange={(e) => { setSaveName(e.target.value); setSaved(false) }} className="min-h-11 w-full rounded-control border border-ink-700 bg-ink-800 px-3" />
            </label>
            <Button variant="primary" block onClick={() => { st().renameProfile(saveName || profileName); setSaved(true); st().setToast('Perfil guardado') }} data-testid="onboarding-save">
              {saved ? 'Guardado' : 'Guardar perfil'}
            </Button>
          </>
        )}

        {step === 8 && (
          <>
            <h1 className="font-display text-3xl">Elige un ambiente</h1>
            <Stage />
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ambiente inicial">
              {AMBIENCES.map((id) => {
                const m = VISUAL_BY_ID.get(id)!
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={visualId === id}
                    onClick={() => st().setVisual(id)}
                    className={`press min-h-14 rounded-control border px-3 text-left text-[15px] ${visualId === id ? 'border-ember-500 bg-ink-800' : 'border-ink-700 bg-ink-900'}`}
                  >
                    <span className="mr-2 inline-block size-3 rounded-full align-middle" style={{ background: `linear-gradient(135deg, ${m.swatch[0]}, ${m.swatch[1]})` }} />
                    {m.name}
                  </button>
                )
              })}
            </div>
          </>
        )}

        {step === 9 && (
          <div className="flex min-h-[50dvh] flex-col justify-center gap-4">
            <h1 className="font-display text-3xl">Todo listo</h1>
            <p className="text-[15px] text-ink-100">Inicia la proyección: la pantalla se queda limpia, solo con la imagen. Mantén pulsado para ver los controles y toca dos dedos dos veces para un blackout inmediato.</p>
            <Button variant="primary" block icon={<Play size={20} />} onClick={() => finish('projection')} data-testid="onboarding-start">Iniciar proyección</Button>
            <Button block onClick={() => finish('home')}>Ir al inicio</Button>
          </div>
        )}
      </section>

      <footer className="safe-b relative z-10 flex items-center gap-2 border-t border-ink-800 bg-ink-950/90 px-4 py-3">
        <Button onClick={back} disabled={step === 1} icon={<ChevronLeft size={18} />} aria-label="Atrás">Atrás</Button>
        <Button onClick={() => setStep(1)} variant="quiet" aria-label="Reiniciar tutorial" icon={<RotateCcw size={18} />} className="px-3" />
        <div className="flex-1" />
        {step < TOTAL && (
          <Button variant="primary" onClick={next} aria-label="Siguiente">
            Siguiente <ChevronRight size={18} />
          </Button>
        )}
      </footer>
    </main>
  )
}
