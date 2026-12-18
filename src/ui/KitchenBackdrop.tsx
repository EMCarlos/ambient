/** Original illustration of a dark kitchen, aligned to the Kitchen Demo surfaces (normalized 16:9 frame). */
export function KitchenBackdrop() {
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1a1d" />
          <stop offset="1" stopColor="#101012" />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1d16" />
          <stop offset="1" stopColor="#1b130f" />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill="url(#wall)" />
      {[{ x: 11.2, y: 11.7 }, { x: 48, y: 11.7 }, { x: 84.8, y: 11.7 }].map(({ x, y }) => (
        <g key={x}>
          <rect x={x} y={y} width="32" height="30.6" rx="0.8" fill="url(#wood)" stroke="#0a0a0b" strokeWidth="0.5" />
          <rect x={x + 3} y={y + 3} width="26" height="24.6" rx="0.5" fill="none" stroke="#3a2a20" strokeWidth="0.3" />
          <rect x={x + 28} y={y + 13} width="1" height="5" fill="#6b5a4c" />
        </g>
      ))}
      <path d="M124.8 14.4 L152 12.6 L152 36 L124.8 39.6 Z" fill="#241a14" stroke="#0a0a0b" strokeWidth="0.5" />
      <path d="M12.8 50.4 L48 46.8 L88 46.8 L131.2 50.4 L128 63 L16 63 Z" fill="#161618" stroke="#0a0a0b" strokeWidth="0.5" />
      <rect x="0" y="63" width="160" height="4" fill="#26262a" />
      <rect x="16" y="70.2" width="112" height="10.8" rx="0.8" fill="url(#wood)" stroke="#0a0a0b" strokeWidth="0.5" />
      <rect x="68" y="74" width="12" height="1" fill="#6b5a4c" />
      <rect x="0" y="81" width="160" height="9" fill="#0c0c0e" />
    </svg>
  )
}
