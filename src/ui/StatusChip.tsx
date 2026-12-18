import type { ReactNode } from 'react'

const TONES = { ok: 'text-cyan border-cyan/40', warn: 'text-warn border-warn/40', danger: 'text-danger border-danger/40', idle: 'text-text-2 border-line' } as const

export function StatusChip({ tone = 'idle', children, onClick }: { tone?: keyof typeof TONES; children: ReactNode; onClick?: () => void }) {
  const cls = `inline-flex min-h-11 items-center gap-2 rounded-full border bg-surface-1 px-3 text-sm ${TONES[tone]}`
  return onClick ? (
    <button type="button" onClick={onClick} className={`press ${cls}`}>{children}</button>
  ) : (
    <span className={cls}>{children}</span>
  )
}
