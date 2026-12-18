import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { IconButton } from './Button'

/** Bottom sheet; on wide screens it floats centered. */
export function Sheet({ open, title, onClose, children, tall = false }: { open: boolean; title: string; onClose: () => void; children: ReactNode; tall?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative z-10 flex w-full max-w-xl flex-col rounded-t-[22px] border border-ink-700 bg-ink-900 ${tall ? 'h-[88dvh]' : 'max-h-[88dvh]'}`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'tween', duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="font-display text-xl">{title}</h2>
              <IconButton label="Cerrar" onClick={onClose} className="bg-transparent"><X size={20} /></IconButton>
            </div>
            <div className="scroll-y safe-b flex-1 space-y-5 px-5 pb-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
