/** Original illustration of a dark kitchen, aligned to the Kitchen Demo surfaces (normalized 16:9 frame). */
export function KitchenBackdrop({ variant = 'kitchen' }: { variant?: 'kitchen' | 'art' }) {
  if (variant === 'art') return <ArtBackdrop />
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden data-testid="backdrop">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1714" />
          <stop offset="1" stopColor="#120d0a" />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1d16" />
          <stop offset="1" stopColor="#1b130f" />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill="url(#wall)" />
      {[{ x: 11.2, y: 11.7 }, { x: 48, y: 11.7 }, { x: 84.8, y: 11.7 }].map(({ x, y }) => (
        <g key={x}>
          <rect x={x} y={y} width="32" height="30.6" rx="0.8" fill="url(#wood)" stroke="#0a0706" strokeWidth="0.5" />
          <rect x={x + 3} y={y + 3} width="26" height="24.6" rx="0.5" fill="none" stroke="#3a2a20" strokeWidth="0.3" />
          <rect x={x + 28} y={y + 13} width="1" height="5" fill="#6b5a4c" />
        </g>
      ))}
      <path d="M124.8 14.4 L152 12.6 L152 36 L124.8 39.6 Z" fill="#241a14" stroke="#0a0706" strokeWidth="0.5" />
      <path d="M12.8 50.4 L48 46.8 L88 46.8 L131.2 50.4 L128 63 L16 63 Z" fill="#1b1511" stroke="#0a0706" strokeWidth="0.5" />
      <rect x="0" y="63" width="160" height="4" fill="#2b221c" />
      <rect x="16" y="70.2" width="112" height="10.8" rx="0.8" fill="url(#wood)" stroke="#0a0706" strokeWidth="0.5" />
      <rect x="68" y="74" width="12" height="1" fill="#6b5a4c" />
      <rect x="0" y="81" width="160" height="9" fill="#0d0907" />
    </svg>
  )
}

/** Dark wall with three frames that line up with the Kitchen Art surfaces. */
function ArtBackdrop() {
  const panels = ['32,19.8 54.4,18 56,66.6 33.6,69.3', '64,10.8 96,9 97.6,72 65.6,73.8', '107.2,25.2 140.8,23.4 142.4,46.8 108.8,48.6']
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden data-testid="backdrop">
      <rect width="160" height="90" fill="#100b09" />
      <rect y="78" width="160" height="12" fill="#070504" />
      {panels.map((points) => (
        <polygon key={points} points={points} fill="#1b1511" stroke="#2e251f" strokeWidth="0.5" />
      ))}
    </svg>
  )
}
