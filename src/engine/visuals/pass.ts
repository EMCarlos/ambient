import * as THREE from 'three'
import type { Renderer } from '@/engine/renderer/gl1'
import { VERT } from './prelude'
import type { VisualParams } from './types'

const triangle = new THREE.BufferGeometry()
triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

export interface FrameInputs {
  time: number
  params: VisualParams
  audio: [number, number, number]
}

/** Full-screen GLSL3 pass that renders into a target (or the canvas when target is null). */
export class Pass {
  readonly material: THREE.RawShaderMaterial
  private readonly mesh: THREE.Mesh
  private readonly scene = new THREE.Scene()

  constructor(fragment: string, extraUniforms: Record<string, THREE.IUniform> = {}) {
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERT,
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uBrightness: { value: 1 },
        uContrast: { value: 1 },
        uSaturation: { value: 1 },
        uScale: { value: 1 },
        uIntensity: { value: 1 },
        uComplexity: { value: 0.5 },
        uPalette: { value: 0 },
        uDir: { value: new THREE.Vector2(1, 0) },
        uAudio: { value: new THREE.Vector3() },
        ...extraUniforms,
      },
    })
    this.mesh = new THREE.Mesh(triangle, this.material)
    this.mesh.frustumCulled = false
    this.scene.add(this.mesh)
  }

  setFrame(f: FrameInputs, width: number, height: number) {
    const u = this.material.uniforms as Record<string, THREE.IUniform>
    u.uTime!.value = f.time
    ;(u.uRes!.value as THREE.Vector2).set(width, height)
    u.uBrightness!.value = f.params.brightness
    u.uContrast!.value = f.params.contrast
    u.uSaturation!.value = f.params.saturation
    u.uScale!.value = f.params.scale
    u.uIntensity!.value = f.params.intensity
    u.uComplexity!.value = f.params.complexity
    u.uPalette!.value = f.params.palette
    const a = (f.params.direction * Math.PI) / 180
    ;(u.uDir!.value as THREE.Vector2).set(Math.cos(a), Math.sin(a))
    ;(u.uAudio!.value as THREE.Vector3).set(...f.audio)
  }

  render(renderer: Renderer, target: THREE.WebGLRenderTarget | null) {
    renderer.setRenderTarget(target)
    renderer.render(this.scene, camera)
  }

  prepare(renderer: Renderer) {
    return renderer.compileAsync(this.scene, camera)
  }

  dispose() {
    this.material.dispose()
  }
}
