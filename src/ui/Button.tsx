import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'danger' | 'quiet'

const STYLES: Record<Variant, string> = {
  primary: 'bg-ember-500 text-ink-950 font-semibold hover:bg-ember-300',
  ghost: 'bg-ink-800 text-ink-100 border border-ink-700 hover:bg-ink-700',
  quiet: 'bg-transparent text-ink-300 hover:text-ink-100 hover:bg-ink-800',
  danger: 'bg-danger text-ink-950 font-semibold hover:opacity-90',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
  block?: boolean
}

export function Button({ variant = 'ghost', icon, block, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-[15px] disabled:opacity-40 disabled:pointer-events-none ${STYLES[variant]} ${block ? 'w-full' : ''} ${className}`}
    >
      {icon}
      {children}
    </button>
  )
}

interface IconProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  active?: boolean
  children: ReactNode
}

export function IconButton({ label, active, className = '', children, ...rest }: IconProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      {...rest}
      className={`press inline-flex size-11 items-center justify-center rounded-control disabled:opacity-35 disabled:pointer-events-none ${active ? 'bg-ember-500 text-ink-950' : 'bg-ink-800 text-ink-100 hover:bg-ink-700'} ${className}`}
    >
      {children}
    </button>
  )
}
