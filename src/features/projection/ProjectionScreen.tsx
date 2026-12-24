import { ChevronLeft, Moon, ScanLine, SkipBack, SkipForward, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '@/store'
import type { Pattern } from '@/store/types'
import { IconButton } from '@/ui/Button'
import { EngineView } from '@/ui/EngineView'

const PATTERNS: Pattern[] = ['none', 'grid', 'red', 'green', 'blue', 'white']

/**
 * Clean projection mode: black, no UI. Anything visible here is also mirrored to the wall,
 * so controls only appear after a deliberate long press and hide on their own.
 */
export function ProjectionScreen() {
  const [controls, setControls] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastTwoTap = useRef(0)
  const blackout = useStore((s) => s.blackout)
  const pattern = useStore((s) => s.calibration.pattern)
  const s = useStore.getState

  const showControls = useCallback(() => {
    setControls(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setControls(false), 3000)
  }, [])

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    s().setPattern('none')
    s().go('home')
  }, [s])

  useEffect(() => {
    const el = document.documentElement
    if (el.requestFullscreen && !document.fullscreenElement) void el.requestFullscreen().catch(() => undefined)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit()
      if (e.key.toLowerCase() === 'b') s().setBlackout(!s().blackout)
      if (e.key === ' ') { e.preventDefault(); showControls() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(hideTimer.current); clearTimeout(pressTimer.current) }
  }, [exit, s, showControls])

  const onPointerDown = () => {
    clearTimeout(pressTimer.current)
    pressTimer.current = setTimeout(showControls, 600)
  }
  const onPointerEnd = () => clearTimeout(pressTimer.current)
  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const now = Date.now()
      if (now - lastTwoTap.current < 450) s().setBlackout(!s().blackout)
      lastTwoTap.current = now
    }
  }

  const cyclePattern = () => s().setPattern(PATTERNS[(PATTERNS.indexOf(pattern) + 1) % PATTERNS.length]!)

  return (
    <div
      className="fixed inset-0 z-30 bg-black"
      data-testid="projection-root"
      style={{ touchAction: 'none', cursor: controls ? 'default' : 'none' }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerEnd}
      onPointerLeave={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onTouchStart={onTouchStart}
    >
      <EngineView fit="fill" onWall className="size-full" />
      {controls && (
        <div className="safe-b safe-t absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 p-4" onPointerDown={(e) => { e.stopPropagation(); showControls() }}>
          <IconButton label="Salir de proyección" onClick={exit}><ChevronLeft size={22} /></IconButton>
          <IconButton label="Visual anterior" onClick={() => s().nextVisual(-1)}><SkipBack size={20} /></IconButton>
          <IconButton label={blackout ? 'Encender' : 'Blackout'} active={blackout} onClick={() => s().setBlackout(!blackout)}>{blackout ? <Sun size={20} /> : <Moon size={20} />}</IconButton>
          <IconButton label="Visual siguiente" onClick={() => s().nextVisual(1)}><SkipForward size={20} /></IconButton>
          <IconButton label="Patrón de calibración" active={pattern !== 'none'} onClick={cyclePattern}><ScanLine size={20} /></IconButton>
          <IconButton label="Ocultar controles" onClick={() => setControls(false)}><X size={20} /></IconButton>
        </div>
      )}
    </div>
  )
}
