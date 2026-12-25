import { motion } from 'motion/react'
import { Home, Layers, SlidersHorizontal, SwatchBook } from 'lucide-react'
import { useStore } from '@/store'
import type { Screen } from '@/store/types'

const TABS: { screen: Screen; label: string; icon: typeof Home }[] = [
  { screen: 'home', label: 'Inicio', icon: Home },
  { screen: 'library', label: 'Visuales', icon: SwatchBook },
  { screen: 'studio', label: 'Mapping', icon: Layers },
  { screen: 'settings', label: 'Ajustes', icon: SlidersHorizontal },
]

export function TabBar() {
  const screen = useStore((s) => s.screen)
  const go = useStore((s) => s.go)
  return (
    <nav aria-label="Principal" className="safe-b grid grid-cols-4 border-t border-line bg-surface-1 px-2 pt-1">
      {TABS.map(({ screen: id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => go(id)}
          aria-current={screen === id ? 'page' : undefined}
          className={`press relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-control text-xs ${screen === id ? 'font-semibold text-accent' : 'text-text-3'}`}
        >
          {screen === id && <motion.span layoutId="tab" aria-hidden transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />}
          <Icon size={22} strokeWidth={screen === id ? 2.2 : 1.8} />
          {label}
        </button>
      ))}
    </nav>
  )
}
