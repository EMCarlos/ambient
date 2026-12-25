import { useLayoutEffect } from 'react'
import { gelTint } from '@/engine/visuals/meta'
import { useStore } from '@/store'
import { accentOf } from './accent'

/** Tints the interface with the gel that is on the wall. The projector keeps amber: its own screen is the wall. */
export function useAccent() {
  const visualId = useStore((s) => s.profile.visualId)
  const onWall = useStore((s) => s.screen === 'receiver')
  useLayoutEffect(() => {
    if (onWall) return
    const { style } = document.documentElement
    const { accent, ...parts } = accentOf(gelTint(visualId))
    style.setProperty('--color-accent', accent)
    for (const [part, color] of Object.entries(parts)) style.setProperty(`--color-accent-${part}`, color)
  }, [visualId, onWall])
}
