import * as ort from 'onnxruntime-web/wasm'

type InitMessage = { type: 'init'; modelUrl: string; wasmPaths: string }
type InferMessage = { type: 'infer'; id: number; tiles: ArrayBuffer }
type WorkerRequest = InitMessage | InferMessage

type WorkerScope = {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
  postMessage: (message: unknown, transfer?: Transferable[]) => void
}

const scope = globalThis as unknown as WorkerScope
let sessionPromise: Promise<ort.InferenceSession> | null = null

scope.onmessage = async event => {
  const message = event.data
  if (message.type === 'init') {
    try {
      ort.env.wasm.wasmPaths = message.wasmPaths
      sessionPromise = ort.InferenceSession.create(message.modelUrl, { executionProviders: ['wasm'] })
      await sessionPromise
      scope.postMessage({ type: 'ready' })
    } catch (error) {
      sessionPromise = null
      scope.postMessage({ type: 'init-error', error: error instanceof Error ? error.message : 'Falha ao iniciar ONNX no worker.' })
    }
    return
  }

  if (message.type === 'infer') {
    try {
      if (!sessionPromise) throw new Error('Worker de inferência ainda não foi inicializado.')
      const tiles = new Float32Array(message.tiles)
      const session = await sessionPromise
      const output = await session.run({ tiles: new ort.Tensor('float32', tiles, [64, 1024]) })
      const probabilities = (output.probs.data as Float32Array).slice()
      scope.postMessage({ type: 'result', id: message.id, probabilities: probabilities.buffer }, [probabilities.buffer])
    } catch (error) {
      scope.postMessage({ type: 'error', id: message.id, error: error instanceof Error ? error.message : 'Falha na inferência ONNX.' })
    }
  }
}
