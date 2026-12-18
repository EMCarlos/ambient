import { useEffect } from 'react'
import { useStore } from '@/store'

export function Toast() {
  const toast = useStore((s) => s.toast)
  const action = useStore((s) => s.toastAction)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useStore.getState().setToast(null), action ? 6000 : 4500)
    return () => clearTimeout(t)
  }, [toast, action])
  if (!toast) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <div role="status" className="pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-control border border-line-strong bg-surface-3 py-1 pr-1 pl-4 text-sm text-text-1 shadow-toast">
        <span className="py-2">{toast}</span>
        {action && (
          <button
            type="button"
            className="press min-h-11 shrink-0 rounded-[11px] px-3 font-semibold text-amber hover:bg-amber-tint"
            onClick={() => { action.run(); useStore.getState().setToast(null) }}
          >
            {action.label}
          </button>
        )}
      </div>
    </div>
  )
}
