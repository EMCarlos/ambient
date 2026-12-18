import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'danger' | 'quiet' | 'connect'

const STYLES: Record<Variant, string> = {
  primary: 'bg-amber text-amber-ink font-bold hover:bg-amber-soft',
  ghost: 'bg-surface-2 text-text-1 border border-line hover:border-line-strong',
  quiet: 'bg-transparent text-text-2 hover:text-text-1 hover:bg-surface-2',
  danger: 'bg-danger text-amber-ink font-bold hover:opacity-90',
  connect: 'bg-cyan-tint text-text-1 [&_svg]:text-cyan border border-cyan/45 font-semibold hover:border-cyan',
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
      className={`press inline-flex size-11 items-center justify-center rounded-control border disabled:opacity-40 disabled:pointer-events-none ${active ? 'border-amber bg-amber-tint text-amber-soft' : 'border-line bg-surface-2 text-text-1 hover:border-line-strong'} ${className}`}
    >
      {children}
    </button>
  )
}
