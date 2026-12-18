/** Microphone-driven bands (bass, mid, treble) in 0..1. Requires an explicit user gesture to start. */
class AudioReactive {
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private stream: MediaStream | null = null
  private data = new Uint8Array(0)
  private smooth: [number, number, number] = [0, 0, 0]
  active = false

  async start(): Promise<void> {
    if (this.active) return
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite acceder al micrófono.')
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    this.ctx = new Ctor()
    await this.ctx.resume()
    const src = this.ctx.createMediaStreamSource(this.stream)
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 256
    this.analyser.smoothingTimeConstant = 0.7
    src.connect(this.analyser)
    this.data = new Uint8Array(this.analyser.frequencyBinCount)
    this.active = true
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close()
    this.ctx = null
    this.analyser = null
    this.stream = null
    this.active = false
    this.smooth = [0, 0, 0]
  }

  levels(): [number, number, number] {
    if (!this.active || !this.analyser) return [0, 0, 0]
    this.analyser.getByteFrequencyData(this.data)
    const n = this.data.length
    const avg = (a: number, b: number) => {
      let s = 0
      for (let i = a; i < b; i++) s += this.data[i]!
      return s / Math.max(1, b - a) / 255
    }
    const raw: [number, number, number] = [avg(0, Math.floor(n * 0.12)), avg(Math.floor(n * 0.12), Math.floor(n * 0.5)), avg(Math.floor(n * 0.5), n)]
    this.smooth = this.smooth.map((v, i) => v + (raw[i]! - v) * 0.35) as [number, number, number]
    return this.smooth
  }
}

export const audioReactive = new AudioReactive()
