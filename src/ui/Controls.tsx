import type { CSSProperties, ReactNode } from 'react'

export function Slider({ label, value, min, max, step, onChange, onCommit, format }: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  onCommit?: () => void
  format?: (v: number) => string
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm text-text-2">
        <span>{label}</span>
        <span className="font-mono text-xs text-text-1 tabular">{format ? format(value) : value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': fill } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerDown={onCommit}
        onKeyDown={onCommit}
      />
    </label>
  )
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block text-[15px] text-text-1">{label}</span>
        {hint && <span className="block text-sm text-text-2">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`press relative h-8 w-14 shrink-0 rounded-full ${checked ? 'bg-accent' : 'bg-surface-3'}`}
      >
        <span className={`absolute top-1 size-6 rounded-full transition-transform duration-[90ms] motion-reduce:transition-none ${checked ? 'translate-x-7 bg-accent-ink' : 'translate-x-1 bg-text-2'}`} />
      </button>
    </div>
  )
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-control border border-line bg-surface-1 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`press min-h-11 flex-1 rounded-[11px] border px-2 text-sm ${o.value === value ? 'border-accent bg-accent-tint font-semibold text-accent-soft' : 'border-transparent text-text-2'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-text-1">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
