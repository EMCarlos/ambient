import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useConnection } from '@/connection/store'
import { useWallNews } from '@/connection/wall'
import { gelNumber, VISUAL_BY_ID } from '@/engine/visuals/meta'
import { ConnectPanel } from '@/features/connect/ConnectPanel'
import { useStore } from '@/store'
import { Button } from '@/ui/Button'
import { EngineView } from '@/ui/EngineView'
import { surfaceCount } from '@/ui/format'
import { gelStyle } from '@/ui/gelStyle'
import { FurnitureIllustration, WholeScreenIllustration } from './Illustrations'

const TOTAL = 4
const AMBIENCES = ['lily-bloom', 'golden-hour', 'aurora', 'nebula', 'ocean-waves', 'bioluminescence']

/** `keep` leaves the surfaces of someone who repeats the tutorial. */
type Layout = 'screen' | 'furniture' | 'keep'

/** First run: connect, surfaces, ambience, done. Settings can start it again. */
export function Onboarding() {
  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const [own] = useState(() => {
    const { profile } = useStore.getState()
    return !profile.backdrop && profile.surfaces.length ? profile : null
  })
  const [layout, setLayout] = useState<Layout>(own ? 'keep' : 'screen')
  const [created, setCreated] = useState<string | null>(null)
  const visualId = useStore((s) => s.profile.visualId)
  const connected = useConnection((c) => c.role === 'controller' && c.status === 'connected')
  const wall = useWallNews()
  const st = useStore.getState

  const finish = (to: 'home' | 'studio') => {
    st().patchSettings({ onboardingDone: true })
    if (to === 'studio') st().setStudioMode('edit')
    st().go(to)
  }

  const applyLayout = () => {
    const id = layout === 'keep' ? own!.id : created
    if (id) st().selectProfile(id)
    else setCreated(st().newProfile('Mi espacio').id)
  }

  const move = (by: 1 | -1) => {
    if (step === 2 && by === 1) applyLayout()
    setDirection(by)
    setStep(step + by)
  }

  return (
    <main className="spill flex min-h-0 flex-1 flex-col" data-testid="onboarding">
      <div className="relative">
        <EngineView view="room" fit="fill" className="h-[30dvh]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/80 via-transparent to-bg" />
        <header className="safe-t absolute inset-x-0 top-0 flex items-center justify-between px-4">
          <p className="text-sm text-text-1" aria-live="polite">Paso {step} de {TOTAL}</p>
          <button type="button" onClick={() => finish('home')} className="press min-h-11 px-2 text-sm text-text-1">Saltar tutorial</button>
        </header>
        <div className="absolute inset-x-4 bottom-0 flex gap-1" role="progressbar" aria-label="Avance del tutorial" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step}>
          {Array.from({ length: TOTAL }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-accent' : 'bg-surface-3'}`} />)}
        </div>
      </div>

      <div className="scroll-y flex-1 overflow-x-hidden px-4 py-5">
        <motion.section key={step} initial={step === 1 && direction === 1 ? false : { opacity: 0, x: direction * 32 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="space-y-5">
          {step === 1 && (
            <>
              <Heading title="Conecta el proyector">El proyector dibuja los visuales por su cuenta y el iPhone queda como control remoto.</Heading>
              <ConnectPanel />
            </>
          )}

          {step === 2 && (
            <>
              <Heading title="¿Dónde quieres la luz?">Puedes cambiarlo cuando quieras en Mapping.</Heading>
              <div role="radiogroup" aria-label="Dónde proyectar" className="space-y-2">
                {own && <Choice on={layout === 'keep'} onPick={() => setLayout('keep')} art={<span className="grid h-15 w-24 shrink-0 place-items-center rounded-[6px] bg-bg text-steel-soft"><Layers aria-hidden /></span>} title={`Dejar ${own.name}`} text={surfaceCount(own.surfaces.length)} />}
                <Choice on={layout === 'screen'} onPick={() => setLayout('screen')} art={<WholeScreenIllustration />} title="Toda la pantalla" text="Una pared lisa. No hay nada que ajustar." />
                <Choice on={layout === 'furniture'} onPick={() => setLayout('furniture')} art={<FurnitureIllustration />} title="Muebles y paredes" text="Al terminar tomas una foto y tocas las esquinas de cada mueble." />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <Heading title="Elige un ambiente">Hay {VISUAL_BY_ID.size} en el muestrario. Empieza con uno de estos.</Heading>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ambiente inicial">
                {AMBIENCES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={visualId === id}
                    onClick={() => st().chooseVisual(id)}
                    data-on={visualId === id}
                    style={gelStyle(id)}
                    className="gel press flex min-h-16 items-end justify-between gap-2 px-3 pt-6 pb-2.5 text-left text-[15px]"
                  >
                    <span className="font-semibold">{VISUAL_BY_ID.get(id)!.name}</span>
                    <span className="font-display shrink-0 text-lg leading-none whitespace-nowrap tabular">{gelNumber(id)}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <Heading title={wall?.ready ? 'Ya está en la pared' : 'Todo listo'}>
                {wall?.ready
                  ? 'Puedes bloquear el iPhone o usar otras apps. La luz sigue sola.'
                  : wall
                    ? `${wall.title}. ${wall.detail}`
                    : 'Cuando tengas el proyector encendido, toca Conectar proyector en Inicio.'}
              </Heading>
              <ul className="space-y-3 text-[15px] text-text-1">
                <li>Desliza la escena de Inicio para cambiar de ambiente.</li>
                <li>En Mapping mueves las superficies y le das un visual a cada una.</li>
              </ul>
              <div className="space-y-2">
                {layout === 'furniture' && <Button variant="primary" block className="min-h-15 text-lg" onClick={() => finish('studio')} data-testid="onboarding-furniture">Marcar mis muebles</Button>}
                <Button variant={layout === 'furniture' ? 'ghost' : 'primary'} block className="min-h-15 text-lg" onClick={() => finish('home')} data-testid="onboarding-finish">Ir a Inicio</Button>
              </div>
            </>
          )}
        </motion.section>
      </div>

      <footer className="safe-b flex items-center justify-between gap-2 border-t border-line bg-bg px-4 py-3">
        <Button onClick={() => move(-1)} disabled={step === 1} icon={<ChevronLeft size={18} />}>Atrás</Button>
        {step < TOTAL && (
          <Button variant={step > 1 || connected ? 'primary' : 'ghost'} onClick={() => move(1)}>
            {step === 1 && !connected ? 'Seguir sin proyector' : 'Siguiente'} <ChevronRight size={18} />
          </Button>
        )}
      </footer>
    </main>
  )
}

const Heading = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="space-y-1.5">
    <h1 className="font-display text-3xl leading-tight">{title}</h1>
    <p className="text-[15px] text-text-2">{children}</p>
  </div>
)

function Choice({ on, onPick, art, title, text }: { on: boolean; onPick: () => void; art: ReactNode; title: string; text: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} className={`press flex w-full items-center gap-3 rounded-control border p-2.5 text-left ${on ? 'border-accent bg-accent-tint' : 'border-line bg-surface-1'}`}>
      {art}
      <span>
        <span className="block text-[15px] font-semibold text-text-1">{title}</span>
        <span className="block text-sm text-text-2">{text}</span>
      </span>
    </button>
  )
}
