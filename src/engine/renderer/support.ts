let version: 0 | 1 | 2 | undefined
let gpu = ''

/** Best WebGL this browser gives, or 0. Some Android WebViews stop at 1 on hardware that could do 2. */
export function webglVersion(): 0 | 1 | 2 {
  if (version !== undefined) return version
  version = 0
  for (const [name, v] of [['webgl2', 2], ['webgl', 1]] as const) {
    try {
      const gl = document.createElement('canvas').getContext(name) as WebGLRenderingContext | null
      if (!gl) continue
      const names = gl.getExtension('WEBGL_debug_renderer_info')
      gpu = String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      version = v
      break
    } catch { /* same as not supported */ }
  }
  return version
}

/** One line to read out when the visuals fail on a device nobody can debug. */
export function graphicsInfo(): string {
  const v = webglVersion()
  const browser = navigator.userAgent.match(/(?:Chrome|Firefox|Version)\/\d+/)?.[0].replace('/', ' ').replace('Version', 'Safari') ?? 'Navegador desconocido'
  const android = navigator.userAgent.match(/Android [\d.]+/)?.[0]
  return [android, browser, v ? `WebGL ${v}` : 'sin WebGL', gpu].filter(Boolean).join(' · ')
}
