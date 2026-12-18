import { useEffect } from 'react'
import { useStore } from '@/store'
import type { Screen } from '@/store/types'

const SCREENS: Screen[] = ['home', 'library', 'studio', 'settings', 'projection', 'receiver', 'onboarding']

export const screenFromHash = (hash: string): Screen => {
  const name = hash.replace(/^#\/?/, '').split('?')[0] as Screen
  return SCREENS.includes(name) ? name : 'home'
}

/** Two-way sync between location.hash and the store screen (hash routing keeps GitHub Pages happy). */
export function useHashRouter() {
  useEffect(() => {
    const apply = () => {
      const next = screenFromHash(window.location.hash)
      if (useStore.getState().screen !== next) useStore.getState().go(next)
    }
    apply()
    window.addEventListener('hashchange', apply)
    const unsub = useStore.subscribe((s, prev) => {
      if (s.screen !== prev.screen) {
        const want = `#/${s.screen}`
        if (window.location.hash !== want) window.location.hash = want
      }
    })
    return () => { window.removeEventListener('hashchange', apply); unsub() }
  }, [])
}
