import { useEffect, useState, type ComponentType } from 'react'
import { useStore } from '@/store'
import type { Screen } from '@/store/types'

/** Left to right as in the tab bar, with the tutorial before everything and the projection after. */
const ORDER: Screen[] = ['onboarding', 'home', 'library', 'studio', 'settings', 'projection', 'receiver']

/** Side a screen comes in from. The first one and the projected picture just appear. */
export function sideOf(screen: Screen, previous: Screen | undefined): 'left' | 'right' | undefined {
  if (!previous || screen === 'projection') return undefined
  return ORDER.indexOf(screen) < ORDER.indexOf(previous) ? 'left' : 'right'
}

export type Loaders = Record<Screen, () => ComponentType | Promise<ComponentType>>
interface Shown { screen: Screen; View: ComponentType; from: 'left' | 'right' | undefined }

/** The screen to draw, or null until `ready`. The last one stays until the code of the next has arrived. */
export function useShownScreen(loaders: Loaders, ready: boolean): Shown | null {
  const screen = useStore((s) => s.screen)
  const [shown, setShown] = useState<Shown | null>(null)

  useEffect(() => {
    if (!ready || shown?.screen === screen) return
    let stale = false
    const load = async () => {
      const View = await loaders[screen]()
      if (stale || useStore.getState().screen !== screen) return
      setShown({ screen, View, from: browserAnimated ? undefined : sideOf(screen, shown?.screen) })
      browserAnimated = false
    }
    load().catch(() => {
      if (stale) return
      const { go, setToast } = useStore.getState()
      setToast('No se pudo abrir esa pantalla. Revisa la conexión.')
      if (shown) go(shown.screen)
    })
    return () => { stale = true }
  }, [screen, shown, loaders, ready])

  return shown
}

/** Safari already slides the page when you go back from the edge of the screen. */
let browserAnimated = false
if (typeof window !== 'undefined') window.addEventListener('popstate', (e) => { browserAnimated = e.hasUAVisualTransition })
