export interface Accent {
  /** Fills, edges and text on the booth. */
  accent: string
  /** Highlights, and text on `tint`. */
  soft: string
  /** Text on `accent` and `soft`. */
  ink: string
  /** Wash behind whatever is selected. */
  tint: string
}

type Hsl = [hue: number, saturation: number, lightness: number]

/** The lightest ground that carries accent text (`--color-surface-3`). */
const WELL = '#2b221c'
const BOOTH = '#120d0a'
const CREAM = '#f4ede4'
/** WCAG AA for normal text, and for the big catalog numbers. */
const AA = 4.5
const LARGE_AA = 3
/** Light left where the name is printed. The film fades to 60 % at the bottom edge. */
const NAME_FALLOFF = 0.7
/** Above this a pale visual would turn the main button into a lamp in a dark room. */
const MAX_LIGHTNESS = 0.84

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

function toHsl(hex: string): Hsl {
  const [r, g, b] = channels(hex)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min
  const l = (max + min) / 2
  if (!range) return [0, 0, l]
  const h = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4
  return [h * 60, range / (1 - Math.abs(2 * l - 1)), l]
}

function toHex([h, s, l]: Hsl) {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return `#${[0, 8, 4].map((n) => channel(n).toString(16).padStart(2, '0')).join('')}`
}

/** How much of a gel is lit when it is on the wall. A pale one stays dimmer, so the cream number on it still reads. */
export function litShare(gel: string) {
  const [film, dark] = [channels(gel), channels(BOOTH)]
  const through = (share: number) => `#${film.map((c, i) => Math.round((c * share + dark[i]! * (1 - share)) * 255).toString(16).padStart(2, '0')).join('')}`
  let share = 0.7
  while (contrast(CREAM, through(share)) < LARGE_AA || contrast(CREAM, through(share * NAME_FALLOFF)) < AA) share -= 0.01
  return share
}

/** Raises the light of a colour until it reads on `ground`. */
function readable([h, s, from]: Hsl, ground: string) {
  let l = from
  while (l < 1 && contrast(toHex([h, s, l]), ground) < AA) l += 0.01
  return toHex([h, s, l])
}

/** The interface colours for the visual on the wall. Every pair that carries text meets AA. */
export function accentOf(gel: string): Accent {
  const [h, s, l] = toHsl(gel)
  const tint = toHex([h, s * 0.7, 0.13])
  const accent = readable([h, s, Math.min(l, MAX_LIGHTNESS)], WELL)
  const lit = toHsl(accent)
  return { accent, soft: readable([h, s, Math.min(0.9, lit[2] + 0.1)], tint), ink: toHex([h, s * 0.8, 0.05]), tint }
}
