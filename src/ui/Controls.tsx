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
      <span className="flex items-baseline justify-between text-sm text-ink-300">
        <span>{label}</span>
        <span className="font-mono text-xs text-ink-100 tabular">{format ? format(value) : value.toFixed(2)}</span>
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
        <span className="block text-[15px] text-ink-100">{label}</span>
        {hint && <span className="block text-sm text-ink-300">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`press relative h-8 w-14 shrink-0 rounded-full ${checked ? 'bg-ember-500' : 'bg-ink-700'}`}
      >
        <span className={`absolute top-1 size-6 rounded-full bg-ink-100 transition-transform duration-200 ${checked ? 'translate-x-7' : 'translate-x-1'}`} />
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
    <div role="radiogroup" aria-label={label} className="flex rounded-control bg-ink-800 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`press min-h-10 flex-1 rounded-[11px] px-2 text-sm ${o.value === value ? 'bg-ink-100 text-ink-950 font-medium' : 'text-ink-300'}`}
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
        <h2 className="text-sm font-medium text-ink-300">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
