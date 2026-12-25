import * as THREE from 'three'
import { getMedia } from '@/profiles/repository'
import { Pass } from './pass'
import type { VisualInstance } from './runtime'
import { buildFragment } from './prelude'

const BODY = /* glsl */ `
uniform sampler2D uMedia;
uniform float uMediaAspect;
vec3 render(vec2 p, float t) {
  float a = uRes.x / uRes.y;
  vec2 s = a > uMediaAspect ? vec2(1.0, uMediaAspect / a) : vec2(a / uMediaAspect, 1.0);
  vec2 uv = (vUv - 0.5) * s / uScale + 0.5;
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture(uMedia, uv).rgb * inside.x * inside.y * uIntensity;
}`

/** Visual that plays a user image or video stored in IndexedDB with the same grading controls. */
export async function createMediaVisual(mediaId: string): Promise<VisualInstance> {
  const rec = await getMedia(mediaId)
  if (!rec) throw new Error('Archivo no encontrado')
  const url = URL.createObjectURL(rec.blob)
  let texture: THREE.Texture
  let video: HTMLVideoElement | null = null
  let aspect: number

  if (rec.type === 'video') {
    video = document.createElement('video')
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.src = url
    await new Promise<void>((res, rej) => {
      video!.onloadedmetadata = () => res()
      video!.onerror = () => rej(new Error('No se pudo leer el video'))
    })
    aspect = video.videoWidth / Math.max(1, video.videoHeight)
    texture = new THREE.VideoTexture(video)
    void video.play().catch(() => undefined)
  } else {
    const img = new Image()
    img.src = url
    await img.decode()
    aspect = img.naturalWidth / Math.max(1, img.naturalHeight)
    texture = new THREE.Texture(img)
    texture.needsUpdate = true
  }
  texture.colorSpace = THREE.NoColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.generateMipmaps = false

  const pass = new Pass(buildFragment(BODY), { uMedia: { value: texture }, uMediaAspect: { value: aspect } })
  return {
    prepare: (renderer) => pass.prepare(renderer),
    render(renderer, target, frame, w, h) {
      if (video && video.paused) void video.play().catch(() => undefined)
      pass.setFrame(frame, w, h)
      pass.render(renderer, target)
    },
    dispose() {
      pass.dispose()
      texture.dispose()
      video?.pause()
      if (video) video.src = ''
      URL.revokeObjectURL(url)
    },
  }
}
