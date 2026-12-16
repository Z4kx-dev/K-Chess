import { extractTiles, probsToPlacement, rgbaToGray, type BoardCorners, type GrayImage } from '@scoriiu/fenshot'
import * as ort from 'onnxruntime-web/wasm'

const BASE = import.meta.env.BASE_URL
const MODEL_URL = `${BASE}vision/chess-tiles-v2.onnx`
const WASM_PATHS = `${BASE}vision/ort/`
const MAX_DIM = 1600
let sessionPromise: Promise<ort.InferenceSession> | null = null

function getSession() {
  if (!sessionPromise) {
    ort.env.wasm.wasmPaths = WASM_PATHS
    sessionPromise = ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] })
  }
  return sessionPromise
}

type InferenceWorkerMessage =
  | { type: 'ready' }
  | { type: 'init-error'; error: string }
  | { type: 'result'; id: number; probabilities: ArrayBuffer }
  | { type: 'error'; id: number; error: string }

type PendingInference = { resolve: (value: Float32Array) => void; reject: (error: Error) => void; timer: number }

class InferenceWorkerClient {
  private readonly worker: Worker | null
  private readonly ready: Promise<boolean>
  private resolveReady!: (ready: boolean) => void
  private pending = new Map<number, PendingInference>()
  private nextId = 0
  private failed = false

  constructor() {
    this.ready = new Promise(resolve => { this.resolveReady = resolve })
    try {
      const worker = new Worker(new URL('./vision-inference.worker.ts', import.meta.url), { type: 'module' })
      this.worker = worker
      worker.onmessage = event => this.handleMessage(event.data as InferenceWorkerMessage)
      worker.onerror = () => this.fail(new Error('Worker de inferência indisponível.'))
      worker.postMessage({ type: 'init', modelUrl: MODEL_URL, wasmPaths: WASM_PATHS })
    } catch {
      this.worker = null
      this.failed = true
      this.resolveReady(false)
    }
  }

  private handleMessage(message: InferenceWorkerMessage) {
    if (message.type === 'ready') {
      this.resolveReady(true)
      return
    }
    if (message.type === 'init-error') {
      this.resolveReady(false)
      this.failed = true
      this.worker?.terminate()
      return
    }
    const pending = this.pending.get(message.id)
    if (!pending) return
    window.clearTimeout(pending.timer)
    this.pending.delete(message.id)
    if (message.type === 'result') pending.resolve(new Float32Array(message.probabilities))
    else pending.reject(new Error(message.error))
  }

  private fail(error: Error) {
    if (this.failed) return
    this.failed = true
    this.resolveReady(false)
    this.worker?.terminate()
    for (const [id, pending] of this.pending) {
      window.clearTimeout(pending.timer)
      pending.reject(error)
      this.pending.delete(id)
    }
  }

  async infer(tiles: Float32Array): Promise<Float32Array | null> {
    if (this.failed || !this.worker || !(await this.ready)) return null
    const worker = this.worker
    if (!worker || this.failed) return null
    const id = ++this.nextId
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id)
        this.fail(new Error('Tempo limite do worker de inferência excedido.'))
        reject(new Error('Tempo limite do worker de inferência excedido.'))
      }, 15000)
      this.pending.set(id, { resolve, reject, timer })
      const transferable = tiles.slice()
      try {
        worker.postMessage({ type: 'infer', id, tiles: transferable.buffer }, [transferable.buffer])
      } catch (error) {
        window.clearTimeout(timer)
        this.pending.delete(id)
        reject(error instanceof Error ? error : new Error('Falha ao enviar tiles ao worker.'))
      }
    })
  }
}

class FrameGrayscale {
  private readonly canvas = document.createElement('canvas')
  private readonly context = this.canvas.getContext('2d', { willReadFrequently: true })

  read(source: ImageBitmap | HTMLVideoElement, region?: { x: number; y: number; width: number; height: number }): GrayImage {
    if (!this.context) throw new Error('Canvas 2D indisponível.')
    const sourceWidth = 'videoWidth' in source ? source.videoWidth : source.width
    const sourceHeight = 'videoHeight' in source ? source.videoHeight : source.height
    const cropWidth = region?.width ?? sourceWidth
    const cropHeight = region?.height ?? sourceHeight
    const scale = Math.min(1, MAX_DIM / Math.max(cropWidth, cropHeight))
    const width = Math.max(1, Math.round(cropWidth * scale))
    const height = Math.max(1, Math.round(cropHeight * scale))
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    if (region) this.context.drawImage(source, region.x, region.y, region.width, region.height, 0, 0, width, height)
    else this.context.drawImage(source, 0, 0, width, height)
    const pixels = this.context.getImageData(0, 0, width, height)
    return rgbaToGray(pixels.data, width, height)
  }
}

export class FixedBoardScanner {
  private readonly grayscale = new FrameGrayscale()
  private readonly inferenceWorker = new InferenceWorkerClient()

  constructor(private readonly corners: BoardCorners) {}

  scan(source: ImageBitmap) {
    return this.scanGray(this.grayscale.read(source))
  }

  scanVideo(video: HTMLVideoElement, region: { x: number; y: number; width: number; height: number }) {
    return this.scanGray(this.grayscale.read(video, region))
  }

  private async scanGray(gray: GrayImage) {
    const tiles = extractTiles(gray, this.corners)
    let probabilities: Float32Array | null = null
    try {
      probabilities = await this.inferenceWorker.infer(tiles)
    } catch {
      // Fallback para inferência no thread principal se o worker falhar.
    }
    if (!probabilities) {
      const session = await getSession()
      const output = await session.run({ tiles: new ort.Tensor('float32', tiles, [64, 1024]) })
      probabilities = output.probs.data as Float32Array
    }
    const recognition = probsToPlacement(probabilities)
    const whiteKings = [...recognition.placement].filter(piece => piece === 'K').length
    const blackKings = [...recognition.placement].filter(piece => piece === 'k').length
    return {
      ...recognition,
      corners: this.corners,
      reliable: recognition.minConfidence >= 0.7,
      plausible: whiteKings === 1 && blackKings === 1,
      frame: { width: gray.width, height: gray.height },
    }
  }
}
