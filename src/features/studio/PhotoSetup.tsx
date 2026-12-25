import { Camera, ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useConnection } from '@/connection/store'
import { MARKS, photoToOutput } from '@/engine/mapping/photo'
import type { Vec2 } from '@/engine/mapping/types'
import { shrinkPhoto, type WallPhoto } from '@/profiles/photos'
import { useStore } from '@/store'
import { Button, IconButton } from '@/ui/Button'
import type { OpenPhoto } from './WallPicture'
import { ZoomStage } from './ZoomStage'

type Shot = Omit<WallPhoto, 'profileId'> & { url: string; /** Pins still where they started, so nobody has put them on their mark. */ loose: number[] }

/** A first guess in the middle of the photo, so the four pins are in view and in order. */
const START = MARKS.map((m) => ({ x: 0.5 + (m.x - 0.5) * 0.7, y: 0.5 + (m.y - 0.5) * 0.5 }))
const LIST = new Intl.ListFormat('es', { type: 'conjunction' })
const pct = (n: number) => `${n * 100}%`

/** Lines a photo of the wall up with the projector: four marks on the wall, four pins on the photo. */
export function PhotoSetup({ known, onClose, onDone }: { /** The photo already in use, to adjust it again. */ known: OpenPhoto | null; onClose: () => void; onDone: (photo: WallPhoto) => void }) {
  const [shot, setShot] = useState<Shot | null>(() => known && { ...known, loose: [] })
  const [busy, setBusy] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const profileId = useStore((s) => s.profile.id)
  const onWall = useConnection((c) => c.role === 'controller' && c.status === 'connected')
  const st = useStore.getState
  const taken = shot !== null

  useEffect(() => {
    st().setCalibration({ marks: !taken })
    title.current?.focus()
    return () => st().setCalibration({ marks: false })
  }, [taken, st])

  const url = shot?.url
  const lent = known?.url
  useEffect(() => () => { if (url && url !== lent) URL.revokeObjectURL(url) }, [url, lent])

  const read = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const photo = await shrinkPhoto(file)
      setShot({ ...photo, pins: START, loose: [0, 1, 2, 3], url: URL.createObjectURL(photo.blob) })
    } catch {
      st().setToast('No se pudo leer la foto. Prueba con otra.')
    }
    setBusy(false)
  }

  return (
    <main className="safe-t flex min-h-0 flex-1 flex-col" data-testid="photo-setup">
      <header className="flex items-center gap-2 px-3 pt-2 pb-2">
        <IconButton label="Volver al estudio" onClick={onClose}><ChevronLeft size={22} /></IconButton>
        <h1 ref={title} tabIndex={-1} className="font-display truncate text-[22px] leading-tight outline-none">{shot ? 'Ajusta las 4 marcas' : 'Foto de la pared'}</h1>
      </header>
      {shot
        ? <Pins shot={shot} onChange={(change) => setShot({ ...shot, ...change })} onRetake={() => setShot(null)} onDone={() => onDone({ profileId, blob: shot.blob, width: shot.width, height: shot.height, pins: shot.pins })} />
        : <Shoot busy={busy} onWall={onWall} onFile={(f) => void read(f)} />}
    </main>
  )
}

function Shoot({ busy, onWall, onFile }: { busy: boolean; onWall: boolean; onFile: (f?: File) => void }) {
  const camera = useRef<HTMLInputElement>(null)
  const library = useRef<HTMLInputElement>(null)
  const input = { type: 'file', accept: 'image/*', className: 'sr-only', tabIndex: -1, onChange: (e: ChangeEvent<HTMLInputElement>) => { onFile(e.target.files?.[0]); e.target.value = '' } } as const
  return (
    <div className="scroll-y safe-b flex flex-1 flex-col gap-5 px-4 pb-4">
      <MarksPreview />
      {onWall ? (
        <div className="space-y-2">
          <p className="text-[15px] text-text-1">En la pared hay 4 marcas numeradas. Toma una foto donde se vean las cuatro y todos los muebles que quieres iluminar.</p>
          <p className="text-sm text-text-2">Si no ves las marcas, cierra AMBIENT en el proyector y ábrela otra vez: así se actualiza.</p>
        </div>
      ) : (
        <div role="status" className="space-y-1 rounded-control border border-warn/50 p-3">
          <p className="text-[15px] font-semibold text-warn">El proyector no está conectado</p>
          <p className="text-sm text-text-2">Sin él no hay marcas en la pared. Conéctalo desde Inicio y vuelve aquí.</p>
        </div>
      )}
      <input ref={camera} {...input} capture="environment" aria-label="Tomar foto" data-testid="photo-camera" />
      <input ref={library} {...input} aria-label="Elegir una foto" data-testid="photo-library" />
      <div className="mt-auto space-y-2">
        {onWall
          ? <Button variant="primary" block className="min-h-14 text-base" icon={<Camera size={20} />} disabled={busy} onClick={() => camera.current?.click()}>{busy ? 'Leyendo la foto…' : 'Tomar foto'}</Button>
          : <Button variant="connect" block className="min-h-14 text-base" onClick={() => useStore.getState().go('home')}>Ir a Inicio</Button>}
        <Button variant="quiet" block disabled={busy} onClick={() => library.current?.click()}>Elegir una foto que ya tomé</Button>
      </div>
    </div>
  )
}

function Pins({ shot, onChange, onRetake, onDone }: { shot: Shot; onChange: (change: Partial<Shot>) => void; onRetake: () => void; onDone: () => void }) {
  const [held, setHeld] = useState<number | null>(null)
  const drag = useRef<{ index: number; offset: Vec2; before: Vec2[] } | null>(null)
  const aspect = shot.width / shot.height
  const { loose } = shot
  const crossed = photoToOutput(shot.pins) === null
  const picture = <img src={shot.url} alt="" draggable={false} data-testid="photo-taken" className="pointer-events-none absolute inset-0 size-full" />
  const release = () => { const d = drag.current; drag.current = null; setHeld(null); return d }

  return (
    <div className="scroll-y safe-b flex flex-1 flex-col gap-4 px-3 pb-4">
      <ZoomStage
        aspect={aspect}
        maxHeight="54dvh"
        loupe={held === null ? null : shot.pins[held]!}
        magnified={() => picture}
        onDown={(p) => {
          const far = shot.pins.map((v) => Math.hypot((v.x - p.x) * aspect, v.y - p.y))
          const index = far.indexOf(Math.min(...far)), at = shot.pins[index]!
          drag.current = { index, offset: { x: at.x - p.x, y: at.y - p.y }, before: shot.pins }
          setHeld(index)
        }}
        onMove={(p) => {
          const d = drag.current
          if (!d) return
          const at = { x: Math.min(1, Math.max(0, p.x + d.offset.x)), y: Math.min(1, Math.max(0, p.y + d.offset.y)) }
          onChange({ pins: shot.pins.map((v, i) => (i === d.index ? at : v)) })
        }}
        onUp={() => { const d = release(); if (d) onChange({ loose: loose.filter((i) => i !== d.index) }) }}
        onCancel={() => { const d = release(); if (d) onChange({ pins: d.before }) }}
      >
        {(_, k) => (
          <>
            {picture}
            {shot.pins.map((v, i) => (
              <span
                key={i}
                data-testid={`pin-${i + 1}`}
                className="pointer-events-none absolute grid size-11 place-items-center rounded-full border-2 border-steel bg-bg/35"
                data-placed={!loose.includes(i)}
                style={{ left: pct(v.x), top: pct(v.y), transform: `translate(-50%, -50%) scale(${1 / k})` }}
              >
                <span className="absolute h-full w-px bg-text-1/80" />
                <span className="absolute h-px w-full bg-text-1/80" />
                <span className="absolute -top-3 -right-3 grid size-6 place-items-center rounded-full bg-steel text-sm font-bold text-bg tabular">{i + 1}</span>
              </span>
            ))}
          </>
        )}
      </ZoomStage>
      <p className="px-1 text-[15px] text-text-1">Arrastra cada número hasta el centro de la marca con ese mismo número. Con dos dedos acercas la foto.</p>
      <div className="mt-auto space-y-2 px-1">
        <p role="status" className={`text-sm ${crossed ? 'text-warn' : 'text-text-2'}`}>
          {crossed ? 'Las marcas están cruzadas. Revisa que cada número esté sobre el suyo.' : loose.length > 0 && `${loose.length === 1 ? 'Falta' : 'Faltan'} ${LIST.format(loose.map((i) => String(i + 1)))}. Si un número ya está en su sitio, tócalo.`}
        </p>
        <Button variant="primary" block className="min-h-14 text-base" disabled={crossed || loose.length > 0} onClick={onDone}>Usar esta foto</Button>
        <Button variant="quiet" block onClick={onRetake}>Tomar otra foto</Button>
      </div>
    </div>
  )
}

/** What to look for on the wall, drawn like the real thing. */
function MarksPreview() {
  return (
    <div aria-hidden className="relative mx-auto aspect-video w-full max-w-md rounded-card border border-line bg-surface-2">
      {MARKS.map((m, i) => (
        <span key={i} className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-bg bg-text-1" style={{ left: pct(m.x), top: pct(m.y) }}>
          <span className="font-display text-2xl leading-none text-bg tabular">{i + 1}</span>
        </span>
      ))}
    </div>
  )
}
