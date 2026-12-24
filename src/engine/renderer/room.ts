import * as THREE from 'three'
import { boundingBox } from '@/engine/mapping/geometry'
import type { Surface } from '@/engine/mapping/types'

const RT_H = 540
const WALL_W = 3.6
const WALL_H = 1.9
const FLOOR_Y = -0.78
const PROJECTOR_Z = 1.9
const DUST = 420

const PROJECTED_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const PROJECTED_FRAG = /* glsl */ `
uniform sampler2D uFrame;
uniform mat4 uProjVP;
uniform vec3 uProjPos;
uniform vec3 uBase;
uniform float uOn;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 c = uProjVP * vec4(vWorld, 1.0);
  vec2 uv = c.xy / c.w * 0.5 + 0.5;
  float inside = step(0.0, c.w) * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  vec3 n = normalize(vNormal);
  vec3 toP = uProjPos - vWorld;
  float facing = abs(dot(n, normalize(toP)));
  float falloff = 1.0 / (0.6 + 0.12 * dot(toP, toP));
  vec3 light = texture2D(uFrame, uv).rgb * inside * facing * falloff * uOn * 2.4;
  float key = abs(dot(n, normalize(vec3(-0.35, 0.85, 0.5))));
  vec3 ambient = uBase * (0.55 + 0.6 * key);
  gl_FragColor = vec4(ambient + uBase * light * 2.2 + light * 0.35, 1.0);
}`

const BEAM_VERT = /* glsl */ `
attribute vec2 frameUv;
attribute float along;
varying vec2 vUv;
varying float vAlong;
void main() {
  vUv = frameUv;
  vAlong = along;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const BEAM_FRAG = /* glsl */ `
uniform sampler2D uFrame;
uniform float uOn;
varying vec2 vUv;
varying float vAlong;
void main() {
  vec3 col = texture2D(uFrame, vUv).rgb;
  float a = (0.05 + 0.09 * vAlong) * (1.0 - smoothstep(0.82, 1.0, vAlong)) * uOn;
  gl_FragColor = vec4(col * a, 1.0);
}`

const DUST_VERT = /* glsl */ `
attribute vec3 seed;
uniform vec3 uLens;
uniform mat4 uFrameToWorld;
uniform float uTime;
uniform float uPx;
varying vec2 vUv;
varying float vTw;
void main() {
  float t = fract(seed.z + uTime * 0.008);
  vec2 uv = seed.xy + 0.012 * vec2(sin(uTime * 0.3 + seed.z * 40.0), cos(uTime * 0.23 + seed.x * 30.0));
  vec3 onWall = (uFrameToWorld * vec4(uv, 0.0, 1.0)).xyz;
  vec3 p = mix(uLens, onWall, 0.12 + 0.8 * t);
  vUv = uv;
  vTw = 0.5 + 0.5 * sin(uTime * 1.7 + seed.z * 90.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPx * (1.2 + 1.6 * seed.x) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`

const DUST_FRAG = /* glsl */ `
uniform sampler2D uFrame;
uniform float uOn;
varying vec2 vUv;
varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * (0.25 + 0.5 * vTw) * uOn;
  gl_FragColor = vec4(texture2D(uFrame, vec2(vUv.x, 1.0 - vUv.y)).rgb * a + vec3(0.04) * a, 1.0);
}`

/** Builds a quad list into a flat-shaded, non-indexed geometry. */
function quadsGeometry(quads: THREE.Vector3[][]): THREE.BufferGeometry {
  const pos: number[] = []
  for (const [a, b, c, d] of quads) for (const v of [a!, b!, c!, a!, c!, d!]) pos.push(v.x, v.y, v.z)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/** How far a surface stands out from the wall, guessed from its shape and position in the frame. */
function depthFor(s: Surface): number {
  if (s.kind === 'poly') return 0.015
  const bb = boundingBox(s.vertices)
  if (bb.width * bb.height > 0.12) return 0.04
  return bb.minY + bb.height / 2 > 0.75 ? 0.34 : 0.16
}

/**
 * Renders the mapped frame as it would land in a real room: a projector throws the live output
 * onto a wall with cabinets in relief, visible beam and dust included. Cabinet fronts are pulled
 * along the projector rays so the mapping still lines up exactly on them.
 */
export class RoomRenderer {
  readonly target = new THREE.WebGLRenderTarget(16, 9, { depthBuffer: false })
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(38, 1, 0.05, 30)
  private projector = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 10)
  private projVP = new THREE.Matrix4()
  private frameToWorld = new THREE.Matrix4()
  private lens = new THREE.Vector3(0, 0, PROJECTOR_Z)
  private boxes = new THREE.Group()
  private beam: THREE.Mesh
  private dust: THREE.Points
  private signature = ''
  private aspect = 16 / 9
  private yaw = 0.42
  private dragYaw = 0
  private dragging: { x: number; yaw: number } | null = null
  private reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  private shared = {
    uFrame: { value: this.target.texture as THREE.Texture },
    uProjVP: { value: this.projVP },
    uProjPos: { value: this.lens },
    uOn: { value: 1 },
  }

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.target.texture.generateMipmaps = false
    this.target.texture.minFilter = THREE.LinearFilter
    this.scene.background = new THREE.Color(0x0d0907)

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W, WALL_H), this.projected(0x3a2e26))
    wall.position.y = FLOOR_Y + WALL_H / 2
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(WALL_W, 4), this.projected(0x251c16))
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, FLOOR_Y, 2)
    const side = new THREE.Mesh(new THREE.PlaneGeometry(4, WALL_H), this.projected(0x2c231d))
    side.rotation.y = Math.PI / 2
    side.position.set(-WALL_W / 2, FLOOR_Y + WALL_H / 2, 2)
    this.scene.add(wall, floor, side, this.boxes)

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.2), new THREE.MeshBasicMaterial({ color: 0x6b5848 }))
    body.position.copy(this.lens).add(new THREE.Vector3(0, -0.015, 0.11))
    const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }))
    lensMesh.position.copy(this.lens).add(new THREE.Vector3(0, 0, 0.004))
    lensMesh.rotation.y = Math.PI
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.45), new THREE.MeshBasicMaterial({ color: 0x3d3128 }))
    stand.position.set(0, this.lens.y - 0.08, PROJECTOR_Z + 0.1)
    this.scene.add(body, lensMesh, stand)

    this.beam = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: this.shared,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }))
    const seeds = new Float32Array(DUST * 3)
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(DUST * 3), 3))
    dustGeo.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3))
    this.dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
      vertexShader: DUST_VERT, fragmentShader: DUST_FRAG,
      uniforms: { ...this.shared, uLens: { value: this.lens }, uFrameToWorld: { value: this.frameToWorld }, uTime: { value: 0 }, uPx: { value: 60 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }))
    this.dust.frustumCulled = false
    this.beam.frustumCulled = false
    this.scene.add(this.beam, this.dust)
  }

  private projected(color: number) {
    return new THREE.ShaderMaterial({
      vertexShader: PROJECTED_VERT,
      fragmentShader: PROJECTED_FRAG,
      uniforms: { ...this.shared, uBase: { value: new THREE.Color(color) } },
      side: THREE.DoubleSide,
    })
  }

  /** Output frame point (0..1, y down) to its world position on the wall plane. */
  private onWall(u: number, v: number) {
    return new THREE.Vector3((u - 0.5) * this.aspect, 0.5 - v, 0)
  }

  /** Moves a wall point toward the lens so it still receives the same frame pixel. */
  private towardLens(p: THREE.Vector3, depth: number) {
    return p.clone().lerp(this.lens, depth / this.lens.z)
  }

  sync(surfaces: readonly Surface[], aspect: number) {
    const sig = `${aspect.toFixed(3)}|${surfaces.map((s) => `${s.visible}${s.mask}${s.kind}${s.vertices.map((v) => `${v.x.toFixed(3)},${v.y.toFixed(3)}`).join(';')}`).join('|')}`
    if (sig === this.signature) return
    this.signature = sig
    this.aspect = aspect
    this.target.setSize(Math.round(RT_H * aspect), RT_H)

    const vFov = 2 * Math.atan(0.5 / this.lens.z)
    this.projector.fov = THREE.MathUtils.radToDeg(vFov)
    this.projector.aspect = aspect
    this.projector.position.copy(this.lens)
    this.projector.lookAt(0, 0, 0)
    this.projector.updateProjectionMatrix()
    this.projector.updateMatrixWorld()
    this.projVP.multiplyMatrices(this.projector.projectionMatrix, this.projector.matrixWorldInverse)
    this.frameToWorld.set(aspect, 0, 0, -aspect / 2, 0, -1, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1)

    for (const c of [...this.boxes.children]) { this.boxes.remove(c); (c as THREE.Mesh).geometry.dispose() }
    const mat = this.projected(0x4d3e33)
    for (const s of surfaces) {
      if (!s.visible || s.mask) continue
      const bb = boundingBox(s.vertices)
      const d = depthFor(s)
      const back = [this.onWall(bb.minX, bb.minY), this.onWall(bb.maxX, bb.minY), this.onWall(bb.maxX, bb.maxY), this.onWall(bb.minX, bb.maxY)]
      const front = back.map((p) => this.towardLens(p, d))
      const [b0, b1, b2, b3] = back as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
      const [f0, f1, f2, f3] = front as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
      const geo = quadsGeometry([
        [f3, f2, f1, f0],
        [b0, b1, f1, f0].reverse(),
        [b3, f3, f2, b2].reverse(),
        [b0, f0, f3, b3].reverse(),
        [b1, b2, f2, f1].reverse(),
      ])
      this.boxes.add(new THREE.Mesh(geo, mat))
    }

    const corners: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]
    const pos: number[] = [], uv: number[] = [], along: number[] = []
    for (let i = 0; i < 4; i++) {
      const [ua, va] = corners[i]!
      const [ub, vb] = corners[(i + 1) % 4]!
      const a = this.onWall(ua, va), b = this.onWall(ub, vb)
      for (const [p, u, v, t] of [[this.lens, 0.5, 0.5, 0], [a, ua, 1 - va, 1], [b, ub, 1 - vb, 1]] as const) {
        pos.push(p.x, p.y, p.z + (t ? 0.002 : 0)); uv.push(u, v); along.push(t)
      }
    }
    const beamGeo = new THREE.BufferGeometry()
    beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    beamGeo.setAttribute('frameUv', new THREE.Float32BufferAttribute(uv, 2))
    beamGeo.setAttribute('along', new THREE.Float32BufferAttribute(along, 1))
    this.beam.geometry.dispose()
    this.beam.geometry = beamGeo
  }

  pointerDown(x: number) { this.dragging = { x, yaw: this.dragYaw } }
  pointerMove(x: number, width: number) {
    if (!this.dragging) return
    this.dragYaw = THREE.MathUtils.clamp(this.dragging.yaw + ((x - this.dragging.x) / Math.max(1, width)) * 2.2, -1.25, 0.55)
  }
  pointerUp() { this.dragging = null }

  render(canvasW: number, canvasH: number, timeSec: number, on: boolean) {
    const r = this.renderer
    this.shared.uOn.value = on ? 1 : 0
    const dustU = (this.dust.material as THREE.ShaderMaterial).uniforms
    dustU.uTime!.value = this.reduced ? 0 : timeSec
    dustU.uPx!.value = (canvasH / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) * 0.0032

    const sway = this.reduced || this.dragging ? 0 : Math.sin(timeSec * 0.12) * 0.07
    const yaw = this.yaw + this.dragYaw + sway
    const radius = 3.6
    this.camera.aspect = canvasW / canvasH
    this.camera.fov = canvasW / canvasH < 1.2 ? 50 : 36
    this.camera.position.set(Math.sin(yaw) * radius, 0.5, Math.cos(yaw) * radius)
    this.camera.lookAt(0, 0.08, 0.35)
    this.camera.updateProjectionMatrix()

    r.setRenderTarget(null)
    r.setScissorTest(false)
    r.setViewport(0, 0, canvasW, canvasH)
    r.setClearColor(0x0d0907, 1)
    r.clear()
    r.render(this.scene, this.camera)
  }
}
