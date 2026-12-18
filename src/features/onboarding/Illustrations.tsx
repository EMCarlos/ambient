import type { ReactNode } from 'react'

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={label} className="h-auto w-full">
      <rect width="320" height="150" rx="16" fill="#1b1511" />
      {children}
    </svg>
  )
}

export function ConnectionIllustration() {
  return (
    <Frame label="iPhone enviando imagen al proyector por AirPlay o HDMI">
      <rect x="40" y="30" width="46" height="90" rx="10" fill="#231b16" stroke="#f4ede4" strokeWidth="2" />
      <rect x="48" y="42" width="30" height="50" rx="3" fill="#ffb000" opacity="0.7" />
      <path d="M96 75 C 140 40, 180 40, 224 75" stroke="#ffc94a" strokeWidth="2" fill="none" strokeDasharray="5 5" />
      <path d="M96 85 C 140 120, 180 120, 224 85" stroke="#5e544b" strokeWidth="2" fill="none" />
      <text x="160" y="36" fill="#ffc94a" fontSize="10" textAnchor="middle">AirPlay</text>
      <text x="160" y="138" fill="#b9ab9b" fontSize="10" textAnchor="middle">Cable HDMI</text>
      <rect x="226" y="58" width="56" height="34" rx="8" fill="#f4ede4" />
      <circle cx="254" cy="75" r="8" fill="#231b16" />
    </Frame>
  )
}

export function MappingIllustration() {
  return (
    <Frame label="Cuatro esquinas ajustadas sobre una superficie">
      <polygon points="76,34 244,24 252,116 68,106" fill="#ffb000" opacity="0.25" stroke="#ffb000" strokeWidth="2" />
      {[
        [76, 34],
        [244, 24],
        [252, 116],
        [68, 106],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="8" fill="#1b1511" stroke="#4a7dff" strokeWidth="3" />
      ))}
    </Frame>
  )
}

export function SurfacesIllustration() {
  return (
    <Frame label="Varias superficies mapeadas en una cocina">
      <rect x="34" y="26" width="64" height="50" rx="3" fill="#ffb000" opacity="0.6" />
      <rect x="108" y="26" width="64" height="50" rx="3" fill="#ffc94a" opacity="0.6" />
      <polygon points="190,28 286,24 286,74 190,78" fill="#4a7dff" opacity="0.55" />
      <rect x="44" y="92" width="232" height="30" rx="3" fill="#2bd4c4" opacity="0.45" />
    </Frame>
  )
}
