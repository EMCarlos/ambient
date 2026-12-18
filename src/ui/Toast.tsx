import { useEffect } from 'react'
import { useStore } from '@/store'

export function Toast() {
  const toast = useStore((s) => s.toast)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useStore.getState().setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])
  if (!toast) return null
  return (
    <div role="status" className="safe-t pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-2">
      <div className="pointer-events-auto rounded-control border border-ink-700 bg-ink-800 px-4 py-3 text-sm shadow-xl">{toast}</div>
    </div>
  )
}
