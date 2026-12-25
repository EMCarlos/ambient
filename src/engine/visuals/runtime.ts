import type * as THREE from 'three'
import type { Renderer } from '@/engine/renderer/gl1'
import { buildFragment } from './prelude'
import { Pass, type FrameInputs } from './pass'

export interface VisualInstance {
  /** Compiles the shaders without freezing the page. */
  prepare(renderer: Renderer): Promise<unknown>
  /** Renders one frame into `target`. `width`/`height` are the target size. */
  render(renderer: Renderer, target: THREE.WebGLRenderTarget | null, frame: FrameInputs, width: number, height: number): void
  dispose(): void
}

export type VisualFactory = () => VisualInstance | Promise<VisualInstance>

/** Single-pass visual defined by a `vec3 render(vec2 p, float t)` GLSL body. */
export function shaderVisual(body: string): VisualFactory {
  return () => {
    const pass = new Pass(buildFragment(body))
    return {
      prepare: (renderer) => pass.prepare(renderer),
      render(renderer, target, frame, w, h) {
        pass.setFrame(frame, w, h)
        pass.render(renderer, target)
      },
      dispose: () => pass.dispose(),
    }
  }
}

export const FALLBACK_BODY = /* glsl */ `
vec3 render(vec2 p, float t) {
  float v = 0.5 + 0.5 * sin(length(p) * 3.0 - t * 0.5);
  return mix(vec3(0.05, 0.02, 0.0), vec3(1.0, 0.45, 0.15), v) * 0.8 * uIntensity;
}`
