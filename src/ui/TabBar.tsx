import { Home, Layers, Settings, Sparkles } from 'lucide-react'
import { useStore } from '@/store'
import type { Screen } from '@/store/types'

const TABS: { screen: Screen; label: string; icon: typeof Home }[] = [
  { screen: 'home', label: 'Inicio', icon: Home },
  { screen: 'library', label: 'Visuales', icon: Sparkles },
  { screen: 'studio', label: 'Mapping', icon: Layers },
  { screen: 'settings', label: 'Ajustes', icon: Settings },
]

export function TabBar() {
  const screen = useStore((s) => s.screen)
  const go = useStore((s) => s.go)
  return (
    <nav aria-label="Principal" className="safe-b grid grid-cols-4 border-t border-ink-800 bg-ink-950 px-2 pt-1">
      {TABS.map(({ screen: id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => go(id)}
          aria-current={screen === id ? 'page' : undefined}
          className={`press flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-control text-xs ${screen === id ? 'text-ember-500' : 'text-ink-300'}`}
        >
          <Icon size={22} />
          {label}
        </button>
      ))}
    </nav>
  )
}
