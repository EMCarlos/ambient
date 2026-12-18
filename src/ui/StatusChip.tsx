import type { ReactNode } from 'react'

const TONES = { ok: 'text-ok', warn: 'text-warn', danger: 'text-danger', idle: 'text-ink-300' } as const

export function StatusChip({ tone = 'idle', children, onClick }: { tone?: keyof typeof TONES; children: ReactNode; onClick?: () => void }) {
  const cls = `inline-flex min-h-9 items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-3 text-sm ${TONES[tone]}`
  return onClick ? (
    <button type="button" onClick={onClick} className={`press ${cls}`}>{children}</button>
  ) : (
    <span className={cls}>{children}</span>
  )
}
