import type { BoardRect, RecognitionResult } from './recognition'

type Pending = { resolve: (result: RecognitionResult) => void; reject: (error: Error) => void }
type WorkerMessage =
  | { type: 'ready'; backend: 'webgpu' | 'wasm' }
  | { type: 'unavailable'; message: string }
  | { type: 'result'; id: number; result: RecognitionResult; backend: 'webgpu' | 'wasm' }
  | { type: 'failed'; id: number; message: string }

/** Optional local ONNX recognizer. The calibrated template classifier remains the fallback. */
export class OnnxScreenRecognizer {
  private worker: Worker
  private sequence = 0
  private pending = new Map<number, Pending>()
  private readyPromise: Promise<'webgpu' | 'wasm'>
  private readyResolve!: (backend: 'webgpu' | 'wasm') => void
  private readyReject!: (error: Error) => void
  private disposed = false

  constructor(modelUrl: string) {
    this.worker = new Worker(new URL('./onnx-recognition.worker.ts', import.meta.url), { type: 'module', name: 'korczak-vision' })
    this.readyPromise = new Promise((resolve, reject) => {
      this.readyResolve = resolve
      this.readyReject = reject
    })
    this.worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const message = event.data
      if (message.type === 'ready') this.readyResolve(message.backend)
      else if (message.type === 'unavailable') this.readyReject(new Error(message.message))
      else {
        const pending = this.pending.get(message.id)
        if (!pending) return
        this.pending.delete(message.id)
        if (message.type === 'result') pending.resolve(message.result)
        else pending.reject(new Error(message.message))
      }
    }
    this.worker.onerror = event => {
      const error = new Error(event.message || 'Worker ONNX encerrou inesperadamente.')
      this.readyReject(error)
      for (const item of this.pending.values()) item.reject(error)
      this.pending.clear()
    }
    this.worker.postMessage({ type: 'init', modelUrl })
  }

  ready() { return this.readyPromise }

  recognize(image: ImageData, rect: BoardRect, flipped: boolean): Promise<RecognitionResult> {
    if (this.disposed) return Promise.reject(new Error('O reconhecedor ONNX foi encerrado.'))
    const id = ++this.sequence
    const pixels = new Uint8ClampedArray(image.data)
    return this.readyPromise.then(() => new Promise<RecognitionResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.worker.postMessage({ type: 'infer', id, width: image.width, height: image.height, pixels, rect, flipped }, [pixels.buffer as ArrayBuffer])
    }))
  }

  dispose() {
    this.disposed = true
    this.worker.terminate()
    const error = new Error('O reconhecedor ONNX foi encerrado.')
    for (const item of this.pending.values()) item.reject(error)
    this.pending.clear()
  }
}
