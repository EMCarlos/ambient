import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'motion/react'
import { Box, Rows3 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useConnection } from '@/connection/store'
import { engine } from '@/engine/renderer/engine'
import { gelNumber, gelTint } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { accentOf } from '@/ui/accent'
import { EngineView } from '@/ui/EngineView'
import { visualName } from '@/ui/format'

/** Share of the scene's width that a slow swipe has to cover. */
const COMMIT = 0.25
/** Speed in px/s that changes the visual whatever the distance. */
const FLICK = 400

/** The gel being pulled in: 1 comes from the right and brings the next visual, -1 the previous one. */
interface Gel { id: string; side: 1 | -1 }

/** The scene on Inicio. Swiping it slides the next gel in front of the lamp and leaves its visual on the wall. */
export function HomeScene() {
  const homeView = useStore((s) => s.settings.homeView)
  const fps = useStore((s) => s.fps)
  const showFps = useStore((s) => s.settings.showFps)
  const hasProjector = useConnection((c) => c.role === 'controller')
  const s = useStore.getState
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const pulled = useRef<Gel | null>(null)
  const [gel, setGel] = useState<Gel | null>(null)
  /** Finger travel in widths of the scene. At -1 or 1 the gel covers it, at -2 or 2 it has left. */
  const travel = useMotionValue(0)

  const pull = (next: Gel | null) => { pulled.current = next; setGel(next) }
  const settle = (to: number, transition: object) => {
    const mine = pulled.current
    animate(travel, to, { ...transition, onComplete: () => { if (pulled.current === mine) { pull(null); travel.set(0) } } })
  }

  const onPan = (_e: PointerEvent, { offset }: PanInfo) => {
    if (!pulled.current && Math.abs(offset.y) >= Math.abs(offset.x)) return
    const share = Math.max(-1, Math.min(1, offset.x / box.current!.clientWidth))
    const side = share < 0 ? 1 : -1
    if (share && pulled.current?.side !== side) pull({ id: s().peekVisual(side), side })
    travel.set(share)
    engine.turnRoom(share)
  }
  const onPanEnd = (e: PointerEvent, { velocity }: PanInfo) => {
    engine.turnRoom(null)
    const next = pulled.current
    if (!next) return
    const away = -next.side
    // Safari cancels the touch when it turns out to be a scroll.
    const pulledThrough = Math.abs(travel.get()) >= COMMIT || velocity.x * away >= FLICK
    if (e.type === 'pointercancel' || !pulledThrough) { settle(0, { type: 'spring', stiffness: 500, damping: 40 }); return }
    s().chooseVisual(next.id)
    settle(away * 2, { duration: 0.42, ease: [0.3, 0.7, 0.3, 1] })
  }

  return (
    <motion.div ref={box} className="touch-pan-y select-none" onPanStart={() => { travel.stop(); travel.set(0); pull(null) }} onPan={onPan} onPanEnd={onPanEnd} data-testid="home-scene">
      <EngineView view={homeView} fit="fill" className={`rounded-card border border-line ${hasProjector ? 'h-[clamp(200px,26dvh,320px)]' : 'h-[min(34dvh,320px)]'}`}>
        {gel && !reduced && <PulledGel key={gel.id + gel.side} gel={gel} travel={travel} />}
        <p className="pointer-events-none absolute bottom-14 left-3 rounded-full bg-bg/90 px-2.5 py-1 text-xs text-text-2">
          Desliza para cambiar de ambiente{showFps && <span className="tabular"> · {fps} FPS</span>}
        </p>
        <div role="radiogroup" aria-label="Vista de la escena" className="absolute top-2 right-2 flex rounded-full border border-line bg-bg/80 p-0.5">
          {([['room', '3D', Box], ['flat', 'Plano', Rows3]] as const).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={homeView === v}
              onClick={() => s().patchSettings({ homeView: v })}
              className={`press flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold ${homeView === v ? 'bg-accent-tint text-accent-soft' : 'text-text-2'}`}
            >
              <Icon size={14} aria-hidden />{label}
            </button>
          ))}
        </div>
      </EngineView>
    </motion.div>
  )
}

function PulledGel({ gel: { id, side }, travel }: { gel: Gel; travel: ReturnType<typeof useMotionValue<number>> }) {
  const x = useTransform(travel, (t) => `${(side + t) * 100}%`)
  const { accent, ink } = accentOf(gelTint(id))
  const name = useStore((s) => visualName(id, s.media))
  return (
    <motion.div aria-hidden style={{ x }} className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 opacity-60" style={{ background: accent }} />
      <div className={`absolute inset-y-0 flex w-28 flex-col justify-center gap-1 px-3 ${side === 1 ? 'left-0' : 'right-0'}`} style={{ background: accent, color: ink }}>
        <span className="font-display text-[34px] leading-none tabular">{gelNumber(id)}</span>
        <span className="text-sm leading-tight font-semibold">{name}</span>
      </div>
    </motion.div>
  )
}
