import { isMediaId } from './meta'
import { FALLBACK_BODY, shaderVisual, type VisualFactory } from './runtime'

type Loader = () => Promise<VisualFactory>
const body = (load: () => Promise<{ default: string }>): Loader => async () => shaderVisual((await load()).default)

/** Lazy loaders: each visual's GLSL ships as its own chunk. */
const LOADERS: Record<string, Loader> = {
  'liquid-dreams': body(() => import('./shaders/liquidDreams')),
  'lava-flow': body(() => import('./shaders/lavaFlow')),
  'ocean-waves': body(() => import('./shaders/oceanWaves')),
  aurora: body(() => import('./shaders/aurora')),
  'neon-grid': body(() => import('./shaders/neonGrid')),
  kaleidoscope: body(() => import('./shaders/kaleidoscope')),
  hypnotic: body(() => import('./shaders/hypnotic')),
  'infinite-tunnel': body(() => import('./shaders/infiniteTunnel')),
  nebula: body(() => import('./shaders/nebula')),
  'golden-hour': body(() => import('./shaders/goldenHour')),
  'zen-garden': body(() => import('./shaders/zenGarden')),
  bioluminescence: body(() => import('./shaders/bioluminescence')),
  'lily-bloom': async () => (await import('./shaders/lilyBloom')).createLilyFactory(),
  'noche-buena': async () => (await import('./shaders/navidad')).createNavidadFactory(),
  'orejon-volador': async () => (await import('./shaders/elefante')).createElefanteFactory(),
  'lampara-de-lava': async () => (await import('./shaders/lampara')).createLamparaFactory(),
  danzantes: body(() => import('./shaders/danzantes')),
  'niebla-viva': body(() => import('./shaders/pro/proteanClouds')),
  eter: body(() => import('./shaders/pro/ether')),
  'nido-de-estrellas': body(() => import('./shaders/pro/starNest')),
  creacion: body(() => import('./shaders/pro/creation')),
  'fuji-neon': body(() => import('./shaders/pro/cyberFuji')),
  'mar-abierto': body(() => import('./shaders/pro/seascape')),
}

export async function loadVisualFactory(id: string): Promise<VisualFactory> {
  if (isMediaId(id)) {
    const { createMediaVisual } = await import('./media')
    return () => createMediaVisual(id.slice('media:'.length))
  }
  const loader = LOADERS[id]
  return loader ? loader() : shaderVisual(FALLBACK_BODY)
}

export const fallbackFactory = (): VisualFactory => shaderVisual(FALLBACK_BODY)
