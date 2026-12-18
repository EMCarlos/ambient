import type { ReactNode } from 'react'

function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={label} className="h-auto w-full">
      <rect width="320" height="150" rx="16" fill="#0e0e10" />
      {children}
    </svg>
  )
}

export function ProjectorIllustration() {
  return (
    <Frame label="Proyector apuntando a una pared a la distancia recomendada">
      <rect x="196" y="18" width="104" height="104" rx="6" fill="#17171a" stroke="#232328" />
      <polygon points="92,86 196,34 196,106" fill="#ff7a45" opacity="0.18" />
      <rect x="205" y="30" width="86" height="84" rx="3" fill="#ff7a45" opacity="0.55" />
      <rect x="40" y="76" width="52" height="24" rx="6" fill="#ededf0" />
      <circle cx="92" cy="88" r="7" fill="#17171a" stroke="#ffb27a" strokeWidth="2" />
      <line x1="40" y1="128" x2="196" y2="128" stroke="#5d5d66" strokeDasharray="4 4" />
      <text x="118" y="145" fill="#a3a3ad" fontSize="11" textAnchor="middle">≈ 2 a 3 m</text>
    </Frame>
  )
}

export function ConnectionIllustration() {
  return (
    <Frame label="iPhone enviando imagen al proyector por AirPlay o HDMI">
      <rect x="40" y="30" width="46" height="90" rx="10" fill="#17171a" stroke="#ededf0" strokeWidth="2" />
      <rect x="48" y="42" width="30" height="50" rx="3" fill="#ff7a45" opacity="0.7" />
      <path d="M96 75 C 140 40, 180 40, 224 75" stroke="#ffb27a" strokeWidth="2" fill="none" strokeDasharray="5 5" />
      <path d="M96 85 C 140 120, 180 120, 224 85" stroke="#5d5d66" strokeWidth="2" fill="none" />
      <text x="160" y="36" fill="#ffb27a" fontSize="10" textAnchor="middle">AirPlay</text>
      <text x="160" y="138" fill="#a3a3ad" fontSize="10" textAnchor="middle">Cable HDMI</text>
      <rect x="226" y="58" width="56" height="34" rx="8" fill="#ededf0" />
      <circle cx="254" cy="75" r="8" fill="#17171a" />
    </Frame>
  )
}

export function MappingIllustration() {
  return (
    <Frame label="Cuatro esquinas ajustadas sobre una superficie">
      <polygon points="76,34 244,24 252,116 68,106" fill="#ff7a45" opacity="0.25" stroke="#ff7a45" strokeWidth="2" />
      {[
        [76, 34],
        [244, 24],
        [252, 116],
        [68, 106],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="8" fill="#0e0e10" stroke="#ffd56b" strokeWidth="3" />
      ))}
    </Frame>
  )
}

export function SurfacesIllustration() {
  return (
    <Frame label="Varias superficies mapeadas en una cocina">
      <rect x="34" y="26" width="64" height="50" rx="3" fill="#ff7a45" opacity="0.6" />
      <rect x="108" y="26" width="64" height="50" rx="3" fill="#ffb27a" opacity="0.6" />
      <polygon points="190,28 286,24 286,74 190,78" fill="#ffd56b" opacity="0.55" />
      <rect x="44" y="92" width="232" height="30" rx="3" fill="#5fd39a" opacity="0.45" />
    </Frame>
  )
}
