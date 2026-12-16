export type CaptureStatus = 'idle' | 'requesting' | 'capturing' | 'ended' | 'error'

export type CapturedFrame = {
  image: ImageData
  capturedAt: number
}

export type ScreenCaptureOptions = {
  onFrame: (frame: CapturedFrame) => void
  onStatus?: (status: CaptureStatus, message?: string) => void
  intervalMs?: number
  previewVideo?: HTMLVideoElement
}

/**
 * Captures only the display surface explicitly selected in the browser's
 * native picker. Frames remain in memory and are never uploaded or persisted.
 */
export class ScreenCaptureController {
  private stream: MediaStream | null = null
  private video: HTMLVideoElement | null = null
  private canvas: HTMLCanvasElement | null = null
  private context: CanvasRenderingContext2D | null = null
  private timer: number | null = null
  private stopped = true
  private readonly intervalMs: number

  constructor(private readonly options: ScreenCaptureOptions) {
    this.intervalMs = Math.max(100, options.intervalMs ?? 250)
  }

  get active() {
    return !this.stopped && this.stream !== null
  }

  async start(): Promise<void> {
    if (this.active) return
    const mediaDevices = navigator.mediaDevices
    if (!window.isSecureContext || !mediaDevices?.getDisplayMedia) {
      this.options.onStatus?.('error', 'Este navegador não oferece captura de tela neste contexto. Use HTTPS e um navegador desktop compatível.')
      throw new Error('Captura de tela indisponível neste navegador.')
    }

    this.stopped = false
    this.options.onStatus?.('requesting')
    try {
      this.stream = await mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 120, max: 120 } },
        audio: false,
      })
      if (this.stopped) {
        this.release()
        return
      }

      const [track] = this.stream.getVideoTracks()
      if (!track) throw new Error('O navegador não forneceu uma faixa de vídeo.')
      track.addEventListener('ended', this.handleEnded, { once: true })

      this.video = this.options.previewVideo ?? document.createElement('video')
      this.video.muted = true
      this.video.playsInline = true
      this.video.autoplay = true
      this.video.srcObject = this.stream
      await this.video.play()

      this.canvas = document.createElement('canvas')
      this.context = this.canvas.getContext('2d', { willReadFrequently: true })
      if (!this.context) throw new Error('Não foi possível inicializar o leitor de quadros.')

      this.options.onStatus?.('capturing')
      this.timer = window.setInterval(() => this.sample(), this.intervalMs)
      this.sample()
    } catch (error) {
      this.release()
      const message = error instanceof Error ? error.message : 'Falha ao iniciar a captura.'
      this.options.onStatus?.('error', message)
      throw error
    }
  }

  stop(): void {
    if (this.stopped && !this.stream) return
    this.stopped = true
    this.release()
    this.options.onStatus?.('ended')
  }

  private readonly handleEnded = () => {
    this.stopped = true
    this.release()
    this.options.onStatus?.('ended', 'O compartilhamento de tela foi encerrado pelo navegador.')
  }

  private sample(): void {
    if (this.stopped || !this.video || !this.canvas || !this.context) return
    const width = this.video.videoWidth
    const height = this.video.videoHeight
    if (!width || !height) return

    // Downscale large desktop captures to cap memory and CPU use.
    const scale = Math.min(1, 1280 / width, 900 / height)
    const targetWidth = Math.max(1, Math.round(width * scale))
    const targetHeight = Math.max(1, Math.round(height * scale))
    if (this.canvas.width !== targetWidth) this.canvas.width = targetWidth
    if (this.canvas.height !== targetHeight) this.canvas.height = targetHeight

    this.context.drawImage(this.video, 0, 0, targetWidth, targetHeight)
    this.options.onFrame({
      image: this.context.getImageData(0, 0, targetWidth, targetHeight),
      capturedAt: performance.now(),
    })
  }

  private release(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    this.stream?.getTracks().forEach(track => {
      track.removeEventListener('ended', this.handleEnded)
      track.stop()
    })
    this.stream = null
    if (this.video) {
      this.video.pause()
      this.video.srcObject = null
      if (!this.options.previewVideo) this.video.remove()
      this.video = null
    }
    this.canvas = null
    this.context = null
  }
}
