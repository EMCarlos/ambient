import * as THREE from 'three'
import { boundingBox, isValidQuad } from '@/engine/mapping/geometry'
import { quadToSquare } from '@/engine/mapping/homography'
import { triangulate } from '@/engine/mapping/triangulate'
import type { Mat3, Surface } from '@/engine/mapping/types'
import type { Pattern } from '@/store/types'
import { GRADE_GLSL } from './colorPipeline'
import type { Renderer } from './gl1'

const VERT = /* glsl */ `
in vec3 position;
out vec2 vOut;
void main() {
  vOut = position.xy;
  gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
}`

const FRAG = /* glsl */ `
precision highp float;
in vec2 vOut;
out vec4 fragColor;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uMode;      // 0 = span (sample in output space), 1 = surface space
uniform vec2 uCrop;       // part of the picture used in surface space
uniform float uShape;     // 0 = quad homography, 1 = bbox (polygon)
uniform mat3 uInvH;
uniform vec4 uBBox;       // minx, miny, w, h
uniform float uOpacity;
uniform float uBright;
uniform float uSat;
uniform vec3 uTint;
uniform float uMask;
uniform float uPattern;   // 0 none 1 grid 2 red 3 green 4 blue 5 white
uniform float uBorders;
uniform float uAspect;
${GRADE_GLSL}

void main() {
  if (uMask > 0.5) { fragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 suv;
  if (uShape < 0.5) {
    vec3 h = uInvH * vec3(vOut, 1.0);
    suv = h.xy / h.z;
  } else {
    suv = (vOut - uBBox.xy) / uBBox.zw;
  }
  vec2 uv = uMode < 0.5 ? vOut : (suv - 0.5) * uCrop + 0.5;
  vec2 tuv = vec2(uv.x, 1.0 - uv.y);
  vec3 col = mix(texture(uTexA, tuv).rgb, texture(uTexB, tuv).rgb, uMix);
  col *= uBright;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat) * uTint;
  col = applyGrade(col);

  if (uPattern > 0.5) {
    vec3 pc = vec3(0.0);
    if (uPattern < 1.5) {
      vec2 g = suv * vec2(8.0 * uAspect, 8.0);
      vec2 f = abs(fract(g) - 0.5);
      float line = 1.0 - smoothstep(0.0, 0.05, 0.5 - max(f.x, f.y));
      pc = vec3(0.05) + vec3(line);
      pc.g += line * 0.15;
    } else if (uPattern < 2.5) pc = vec3(1.0, 0.0, 0.0);
    else if (uPattern < 3.5) pc = vec3(0.0, 1.0, 0.0);
    else if (uPattern < 4.5) pc = vec3(0.0, 0.0, 1.0);
    else pc = vec3(1.0);
    col = pc;
  }
  fragColor = vec4(col, uOpacity);
}`

const BORDER_FRAG = /* glsl */ `
precision highp float;
out vec4 fragColor;
void main() { fragColor = vec4(1.0); }`

interface SurfaceDraw {
  mesh: THREE.Mesh
  material: THREE.RawShaderMaterial
  border: THREE.LineLoop
  signature: string
}

export interface ProjectionFrame {
  surfaces: readonly Surface[]
  aspect: number
  grade: { gamma: number; exposure: number; contrast: number; rgb: [number, number, number] }
  /** `crop` is for a picture of the surface's own. Null samples the one that crosses all of them. */
  texFor: (surface: Surface) => { a: THREE.Texture | null; b: THREE.Texture | null; mix: number; crop: [number, number] | null }
  pattern: Pattern
  borders: boolean
  blackout: boolean
}

const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]
const PATTERN_ID: Record<Pattern, number> = { none: 0, grid: 1, red: 2, green: 3, blue: 4, white: 5 }
const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
BLACK.needsUpdate = true

/** Draws mapped surfaces in output space. Each quad uses a per-pixel inverse homography, so perspective is exact. */
export class ProjectionRenderer {
  private scene = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1)
  private draws = new Map<string, SurfaceDraw>()
  private borderMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: BORDER_FRAG, depthTest: false, depthWrite: false })

  constructor(private readonly renderer: Renderer) {}

  render(f: ProjectionFrame, canvasW: number, canvasH: number, target: THREE.WebGLRenderTarget | null = null) {
    const r = this.renderer
    r.setRenderTarget(target)
    r.setScissorTest(false)
    r.setViewport(0, 0, canvasW, canvasH)
    r.setClearColor(0x000000, 1)
    r.clear()
    if (f.blackout) return

    // letterbox the output frame inside the canvas
    const canvasAspect = canvasW / canvasH
    let vw = canvasW, vh = canvasH
    if (canvasAspect > f.aspect) vw = Math.round(canvasH * f.aspect)
    else vh = Math.round(canvasW / f.aspect)
    const vx = Math.round((canvasW - vw) / 2), vy = Math.round((canvasH - vh) / 2)
    r.setViewport(vx, vy, vw, vh)
    r.setScissor(vx, vy, vw, vh)
    r.setScissorTest(true)

    const live = new Set<string>()
    const order: THREE.Object3D[] = []
    f.surfaces.forEach((s, i) => {
      if (!s.visible) return
      const d = this.sync(s, f, i)
      if (!d) return
      live.add(s.id)
      order.push(d.mesh)
      if (f.borders && f.pattern !== 'none') order.push(d.border)
      else if (f.borders) order.push(d.border)
    })
    this.scene.children.slice().forEach((c) => { if (!order.includes(c)) this.scene.remove(c) })
    order.forEach((o, i) => { o.renderOrder = i; if (!o.parent) this.scene.add(o) })
    for (const [id, d] of this.draws) {
      if (!f.surfaces.some((s) => s.id === id)) this.drop(id, d)
    }
    r.render(this.scene, this.camera)
    r.setScissorTest(false)
    if (target) r.setRenderTarget(null)
  }

  private sync(s: Surface, f: ProjectionFrame, _index: number): SurfaceDraw | null {
    const sig = `${s.kind}|${s.vertices.map((v) => `${v.x.toFixed(5)},${v.y.toFixed(5)}`).join(';')}`
    if (s.kind !== 'poly' && !isValidQuad(s.vertices)) return null
    let d = this.draws.get(s.id)
    if (!d) {
      d = this.build()
      this.draws.set(s.id, d)
    }
    if (d.signature !== sig) this.shape(d, s, sig)
    const u = d.material.uniforms as Record<string, THREE.IUniform>
    const t = f.texFor(s)
    u.uTexA!.value = t.a ?? BLACK
    u.uTexB!.value = t.b ?? t.a ?? BLACK
    u.uMix!.value = t.mix
    u.uMode!.value = t.crop ? 1 : 0
    if (t.crop) (u.uCrop!.value as THREE.Vector2).set(...t.crop)
    u.uOpacity!.value = s.opacity
    u.uBright!.value = s.brightness
    u.uSat!.value = s.saturation
    ;(u.uTint!.value as THREE.Color).set(s.tint)
    u.uMask!.value = s.mask ? 1 : 0
    u.uPattern!.value = PATTERN_ID[f.pattern]
    u.uAspect!.value = f.aspect
    ;(u.uGrade!.value as THREE.Vector4).set(f.grade.gamma, f.grade.exposure, f.grade.contrast, 0)
    ;(u.uGradeRGB!.value as THREE.Vector3).set(...f.grade.rgb)
    d.border.visible = f.borders
    return d
  }

  /** Gives a surface its outline. The material stays, because compiling it again on every drag step would freeze the picture. */
  private shape(d: SurfaceDraw, s: Surface, signature: string) {
    const pos = new Float32Array(s.vertices.length * 3)
    s.vertices.forEach((v, i) => { pos[i * 3] = v.x; pos[i * 3 + 1] = v.y })
    d.mesh.geometry.dispose()
    d.border.geometry.dispose()
    d.mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3))
    d.mesh.geometry.setIndex(s.kind === 'poly' ? triangulate(s.vertices).flat() : [0, 1, 2, 0, 2, 3])
    d.border.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3))

    const u = d.material.uniforms as Record<string, THREE.IUniform>
    const bb = boundingBox(s.vertices)
    u.uShape!.value = s.kind === 'poly' ? 1 : 0
    ;(u.uInvH!.value as THREE.Matrix3).set(...((s.kind !== 'poly' && quadToSquare(s.vertices)) || IDENTITY))
    ;(u.uBBox!.value as THREE.Vector4).set(bb.minX, bb.minY, Math.max(bb.width, 1e-4), Math.max(bb.height, 1e-4))
    d.signature = signature
  }

  private build(): SurfaceDraw {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTexA: { value: BLACK }, uTexB: { value: BLACK }, uMix: { value: 0 }, uMode: { value: 0 }, uCrop: { value: new THREE.Vector2(1, 1) },
        uShape: { value: 0 },
        uInvH: { value: new THREE.Matrix3() },
        uBBox: { value: new THREE.Vector4() },
        uOpacity: { value: 1 }, uBright: { value: 1 }, uSat: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) },
        uMask: { value: 0 }, uPattern: { value: 0 }, uBorders: { value: 0 }, uAspect: { value: 1.78 },
        uGrade: { value: new THREE.Vector4(1, 1, 1, 0) }, uGradeRGB: { value: new THREE.Vector3(1, 1, 1) },
      },
    })
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material)
    mesh.frustumCulled = false
    const border = new THREE.LineLoop(new THREE.BufferGeometry(), this.borderMat)
    border.frustumCulled = false
    return { mesh, material, border, signature: '' }
  }

  private drop(id: string, d: SurfaceDraw) {
    this.scene.remove(d.mesh, d.border)
    d.mesh.geometry.dispose()
    d.border.geometry.dispose()
    d.material.dispose()
    this.draws.delete(id)
  }

  dispose() {
    for (const [id, d] of [...this.draws]) this.drop(id, d)
    this.borderMat.dispose()
  }
}
