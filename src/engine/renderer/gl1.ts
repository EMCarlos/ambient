import * as THREE from 'three'
import { toGlsl1 } from './glsl1'

/** The part of THREE.WebGLRenderer that the visuals and the flat projection need. */
export interface Renderer {
  /** `program` is `never` because three.js types its own wrapper there but passes the plain WebGL object. */
  readonly debug: { onShaderError: ((gl: WebGLRenderingContext, program: never, vs: WebGLShader, fs: WebGLShader) => void) | null }
  setSize(width: number, height: number, updateStyle?: boolean): void
  setRenderTarget(target: THREE.WebGLRenderTarget | null): void
  setViewport(x: number, y: number, width: number, height: number): void
  setScissor(x: number, y: number, width: number, height: number): void
  setScissorTest(on: boolean): void
  setClearColor(color: number, alpha?: number): void
  clear(): void
  render(scene: THREE.Scene, camera: THREE.Camera): void
  /** Resolves when drawing the scene no longer has to wait for the shader compiler. */
  compileAsync(scene: THREE.Scene, camera: THREE.Camera): Promise<unknown>
}

type Drawable = THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>
interface Program { handle: WebGLProgram; position: number; uniforms: { name: string; type: number; at: WebGLUniformLocation }[] }
interface Linking { handle: WebGLProgram; vs: WebGLShader; fs: WebGLShader }
interface Geometry { position: WebGLBuffer; index: WebGLBuffer | null; indexType: number; count: number }
interface Uploaded { handle: WebGLTexture; version: number }
interface Target { framebuffer: WebGLFramebuffer; texture: WebGLTexture }

const sourceOf = (m: THREE.RawShaderMaterial) => m.vertexShader + m.fragmentShader

/** GPU objects of one context. A restored context starts with none of them. */
class Resources {
  programs = new Map<string, Program | null>()
  linking = new Map<string, Linking>()
  geometries = new WeakMap<THREE.BufferGeometry, Geometry>()
  textures = new WeakMap<THREE.Texture, Uploaded>()
  targets = new WeakMap<THREE.Texture, Target>()
}

/**
 * Draws RawShaderMaterial meshes with WebGL 1, which three.js no longer supports.
 * Positions reach the vertex shader as they are: our shaders do not use the camera.
 */
export class Gl1Renderer implements Renderer {
  readonly debug: Renderer['debug'] = { onShaderError: null }
  private readonly gl: WebGLRenderingContext
  private own = new Resources()
  private target: THREE.WebGLRenderTarget | null = null
  private viewport: [number, number, number, number] = [0, 0, 1, 1]
  private scissorTest = false

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL 1 no disponible')
    this.gl = gl
    canvas.addEventListener('webglcontextrestored', () => { this.own = new Resources() })
  }

  setSize(width: number, height: number) {
    this.canvas.width = width
    this.canvas.height = height
    this.setViewport(0, 0, width, height)
  }

  setRenderTarget(target: THREE.WebGLRenderTarget | null) {
    const { gl } = this
    this.target = target
    gl.bindFramebuffer(gl.FRAMEBUFFER, target && this.framebuffer(target).framebuffer)
    if (target) gl.viewport(0, 0, target.width, target.height)
    else gl.viewport(...this.viewport)
    this.toggle(gl.SCISSOR_TEST, !target && this.scissorTest)
  }

  setViewport(...box: [number, number, number, number]) {
    this.viewport = box
    if (!this.target) this.gl.viewport(...box)
  }

  setScissor(...box: [number, number, number, number]) { this.gl.scissor(...box) }

  setScissorTest(on: boolean) {
    this.scissorTest = on
    this.toggle(this.gl.SCISSOR_TEST, !this.target && on)
  }

  setClearColor(color: number, alpha = 1) {
    this.gl.clearColor(((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha)
  }

  clear() { this.gl.clear(this.gl.COLOR_BUFFER_BIT) }

  render(scene: THREE.Scene) {
    const items = (scene.children as Drawable[]).filter((o) => o.visible)
    // Same order as three.js: opaque first, then transparent, each by renderOrder.
    items.sort((a, b) => Number(a.material.transparent) - Number(b.material.transparent) || a.renderOrder - b.renderOrder)
    for (const o of items) this.draw(o)
  }

  private draw(o: Drawable) {
    const { gl } = this
    const program = this.program(o.material)
    if (!program) return
    const geometry = this.geometry(o.geometry)
    gl.useProgram(program.handle)
    gl.bindBuffer(gl.ARRAY_BUFFER, geometry.position)
    gl.enableVertexAttribArray(program.position)
    gl.vertexAttribPointer(program.position, 3, gl.FLOAT, false, 0, 0)
    this.setUniforms(program, o.material.uniforms)
    this.toggle(gl.BLEND, o.material.transparent)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const mode = 'isLineLoop' in o ? gl.LINE_LOOP : gl.TRIANGLES
    if (geometry.index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geometry.index)
      gl.drawElements(mode, geometry.count, geometry.indexType, 0)
    } else gl.drawArrays(mode, 0, geometry.count)
  }

  private setUniforms(program: Program, values: Record<string, THREE.IUniform>) {
    const { gl } = this
    let unit = 0
    for (const { name, type, at } of program.uniforms) {
      const value: unknown = values[name]?.value
      if (value == null) continue
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, this.texture(value as THREE.Texture))
        gl.uniform1i(at, unit++)
        continue
      }
      if (type === gl.FLOAT) { gl.uniform1f(at, value as number); continue }
      const v = (value as { toArray(): number[] }).toArray()
      if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v)
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v)
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, v)
      else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v)
    }
  }

  async compileAsync(scene: THREE.Scene) {
    const { gl, own } = this
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const pending = (scene.children as Drawable[]).flatMap((o) => (this.own.programs.has(sourceOf(o.material)) ? [] : [this.link(o.material)]))
    // Any other question about the program would wait for the compiler.
    // A lost context never answers, and the one that replaces it has other resources.
    while (parallel && this.own === own && pending.some((p) => !gl.getProgramParameter(p.handle, parallel.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 10))
  }

  /** Hands the shaders to the compiler without waiting for it. */
  private link(m: THREE.RawShaderMaterial): Linking {
    const known = this.own.linking.get(sourceOf(m))
    if (known) return known
    const { gl } = this
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }
    const vs = compile(gl.VERTEX_SHADER, toGlsl1(m.vertexShader, 'vertex'))
    const fs = compile(gl.FRAGMENT_SHADER, toGlsl1(m.fragmentShader, 'fragment'))
    const handle = gl.createProgram()
    gl.attachShader(handle, vs)
    gl.attachShader(handle, fs)
    gl.linkProgram(handle)
    const made = { handle, vs, fs }
    this.own.linking.set(sourceOf(m), made)
    return made
  }

  private program(m: THREE.RawShaderMaterial): Program | null {
    const key = sourceOf(m)
    const known = this.own.programs.get(key)
    if (known !== undefined) return known
    const { gl } = this
    const { handle, vs, fs } = this.link(m)
    this.own.linking.delete(key)
    let program: Program | null = null
    if (gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number
      const uniforms = Array.from({ length: count }, (_, i) => {
        const { name, type } = gl.getActiveUniform(handle, i)!
        return { name, type, at: gl.getUniformLocation(handle, name)! }
      })
      program = { handle, position: gl.getAttribLocation(handle, 'position'), uniforms }
    } else if (!gl.isContextLost()) this.debug.onShaderError?.(gl, handle as never, vs, fs)
    this.own.programs.set(key, program)
    return program
  }

  private geometry(g: THREE.BufferGeometry): Geometry {
    const known = this.own.geometries.get(g)
    if (known) return known
    const { gl } = this
    const upload = (bind: number, data: THREE.TypedArray) => {
      const buffer = gl.createBuffer()
      gl.bindBuffer(bind, buffer)
      gl.bufferData(bind, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW)
      return buffer
    }
    const position = g.getAttribute('position')
    const made: Geometry = {
      position: upload(gl.ARRAY_BUFFER, position.array),
      index: g.index && upload(gl.ELEMENT_ARRAY_BUFFER, g.index.array),
      indexType: gl.UNSIGNED_SHORT,
      count: g.index?.count ?? position.count,
    }
    this.own.geometries.set(g, made)
    this.onDispose(g, () => {
      gl.deleteBuffer(made.position)
      gl.deleteBuffer(made.index)
      this.own.geometries.delete(g)
    })
    return made
  }

  private newTexture() {
    const { gl } = this
    const handle = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, handle)
    // The only setup WebGL 1 allows for sizes that are not powers of two.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return handle
  }

  private texture(t: THREE.Texture): WebGLTexture | null {
    if (t.isRenderTargetTexture) return this.own.targets.get(t)?.texture ?? null
    const { gl } = this
    if (t instanceof THREE.VideoTexture) t.update()
    let made = this.own.textures.get(t)
    if (made?.version === t.version) return made.handle
    if (!made) {
      const handle = this.newTexture()
      made = { handle, version: 0 }
      this.own.textures.set(t, made)
      this.onDispose(t, () => { gl.deleteTexture(handle); this.own.textures.delete(t) })
    }
    if (t.version === 0) return made.handle
    made.version = t.version
    gl.bindTexture(gl.TEXTURE_2D, made.handle)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    if (t instanceof THREE.DataTexture) {
      const { data, width, height } = t.image
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data as Uint8Array<ArrayBuffer>)
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fit(t.image as TexImageSource))
    return made.handle
  }

  /** Photos can be larger than what the GPU accepts. */
  private fit(source: TexImageSource): TexImageSource {
    const max = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number
    if (!(source instanceof HTMLImageElement) || Math.max(source.naturalWidth, source.naturalHeight) <= max) return source
    const scale = max / Math.max(source.naturalWidth, source.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(source.naturalWidth * scale)
    canvas.height = Math.floor(source.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
    return canvas
  }

  private framebuffer(t: THREE.WebGLRenderTarget): Target {
    const known = this.own.targets.get(t.texture)
    if (known) return known
    const { gl } = this
    const texture = this.newTexture()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.width, t.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    const made = { framebuffer, texture }
    this.own.targets.set(t.texture, made)
    // Resizing a target also disposes it, so the next frame makes one of the new size.
    this.onDispose(t, () => {
      gl.deleteFramebuffer(framebuffer)
      gl.deleteTexture(texture)
      this.own.targets.delete(t.texture)
    })
    return made
  }

  private onDispose(o: THREE.EventDispatcher<{ dispose: object }>, free: () => void) {
    const once = () => { o.removeEventListener('dispose', once); free() }
    o.addEventListener('dispose', once)
  }

  private toggle(capability: number, on: boolean) {
    if (on) this.gl.enable(capability)
    else this.gl.disable(capability)
  }
}
