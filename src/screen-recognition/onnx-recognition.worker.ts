import * as ort from 'onnxruntime-web/webgpu'

type InitMessage = { type: 'init'; modelUrl: string }
type InferMessage = { type: 'infer'; id: number; width: number; height: number; pixels: Uint8ClampedArray; rect: { x: number; y: number; size: number }; flipped: boolean }
type Incoming = InitMessage | InferMessage

const classes = ['empty', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'] as const
let session: ort.InferenceSession | null = null
let backend: 'webgpu' | 'wasm' | null = null

function softmax(values: number[]) {
  const max = Math.max(...values)
  const exponents = values.map(value => Math.exp(value - max))
  const sum = exponents.reduce((total, value) => total + value, 0)
  return exponents.map(value => value / sum)
}

function makeBatch(message: InferMessage) {
  const batch = new Float32Array(64 * 64 * 64)
  const cell = message.rect.size / 8
  let offset = 0
  for (let visualRow = 0; visualRow < 8; visualRow++) {
    for (let visualCol = 0; visualCol < 8; visualCol++) {
      const inset = cell * 0.12
      const span = cell - inset * 2
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          const px = Math.max(0, Math.min(message.width - 1, Math.floor(message.rect.x + visualCol * cell + inset + (x + .5) * span / 64)))
          const py = Math.max(0, Math.min(message.height - 1, Math.floor(message.rect.y + visualRow * cell + inset + (y + .5) * span / 64)))
          const index = (py * message.width + px) * 4
          const luminance = (message.pixels[index] * .299 + message.pixels[index + 1] * .587 + message.pixels[index + 2] * .114) / 255
          batch[offset++] = luminance
        }
      }
    }
  }
  return batch
}

const workerScope = self as unknown as { onmessage: ((event: MessageEvent<Incoming>) => void) | null; postMessage: (message: unknown) => void; crossOriginIsolated: boolean }

workerScope.onmessage = async (event: MessageEvent<Incoming>) => {
  const message = event.data
  if (message.type === 'init') {
    try {
      ort.env.wasm.numThreads = workerScope.crossOriginIsolated ? Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2)) : 1
      try {
        session = await ort.InferenceSession.create(message.modelUrl, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' })
        backend = 'webgpu'
      } catch {
        session = await ort.InferenceSession.create(message.modelUrl, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
        backend = 'wasm'
      }
      workerScope.postMessage({ type: 'ready', backend })
    } catch (error) {
      workerScope.postMessage({ type: 'unavailable', message: error instanceof Error ? error.message : 'Modelo ONNX indisponível.' })
    }
    return
  }
  if (message.type !== 'infer' || !session) return
  try {
    const inputName = session.inputNames[0]
    const outputName = session.outputNames[0]
    const tensor = new ort.Tensor('float32', makeBatch(message), [64, 1, 64, 64])
    const output = await session.run({ [inputName]: tensor })
    const logits = output[outputName].data as Float32Array
    const board: (string | null)[] = Array(64).fill(null)
    const evidence: Record<string, number>[] = Array(64).fill(null).map(() => ({}))
    const uncertain: number[] = []
    let confidence = 0
    for (let visualIndex = 0; visualIndex < 64; visualIndex++) {
      const start = visualIndex * classes.length
      const probabilities = softmax(Array.from(logits.slice(start, start + classes.length)))
      const ranked = probabilities.map((probability, index) => ({ probability, code: classes[index] })).sort((a, b) => b.probability - a.probability)
      const best = ranked[0]
      const margin = best.probability - (ranked[1]?.probability ?? 0)
      const canonicalIndex = message.flipped ? 63 - visualIndex : visualIndex
      const squareEvidence: Record<string, number> = {}
      classes.forEach((code, index) => { squareEvidence[code === 'empty' ? 'empty' : code] = probabilities[index] })
      evidence[canonicalIndex] = squareEvidence
      if (best.code !== 'empty' && best.probability >= .5 && margin >= .12) board[canonicalIndex] = best.code
      else if (best.code === 'empty' && best.probability >= .72) board[canonicalIndex] = null
      else uncertain.push(canonicalIndex)
      confidence += best.probability
    }
    workerScope.postMessage({ type: 'result', id: message.id, result: { board, evidence, uncertain, confidence: confidence / 64 }, backend })
  } catch (error) {
    workerScope.postMessage({ type: 'failed', id: message.id, message: error instanceof Error ? error.message : 'Falha na inferência ONNX.' })
  }
}
