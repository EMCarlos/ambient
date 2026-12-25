/** The two ways to start, drawn as the light lands: one sheet over everything, or one gel per piece of furniture. */
export function WholeScreenIllustration() {
  return (
    <svg viewBox="0 0 96 60" aria-hidden className="h-15 w-24 shrink-0 rounded-[6px] bg-bg">
      <rect x="6" y="6" width="84" height="48" rx="2" fill="var(--color-accent)" opacity="0.75" />
    </svg>
  )
}

export function FurnitureIllustration() {
  return (
    <svg viewBox="0 0 96 60" aria-hidden className="h-15 w-24 shrink-0 rounded-[6px] bg-bg">
      <rect x="6" y="6" width="24" height="24" rx="2" fill="var(--color-accent)" opacity="0.75" />
      <rect x="35" y="6" width="24" height="24" rx="2" fill="var(--color-steel)" opacity="0.75" />
      <polygon points="64,8 90,5 90,33 64,30" fill="var(--color-magenta)" opacity="0.75" />
      <rect x="6" y="40" width="84" height="14" rx="2" fill="var(--color-cyan)" opacity="0.6" />
    </svg>
  )
}
