import { AnimatePresence, motion } from 'motion/react'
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
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-control border border-line-strong bg-surface-3 py-1 pr-1 pl-4 text-sm text-text-1 shadow-toast"
          >
            <span className="py-2">{toast}</span>
            {action && (
              <button
                type="button"
                className="press min-h-11 shrink-0 rounded-[11px] px-3 font-semibold text-accent hover:bg-accent-tint"
                onClick={() => { action.run(); useStore.getState().setToast(null) }}
              >
                {action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
