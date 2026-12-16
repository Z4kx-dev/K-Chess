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

function toGray(source: ImageBitmap): GrayImage {
  const scale = Math.min(1, MAX_DIM / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas 2D indisponível.')
  context.drawImage(source, 0, 0, width, height)
  const pixels = context.getImageData(0, 0, width, height)
  return rgbaToGray(pixels.data, width, height)
}

export class FixedBoardScanner {
  constructor(private readonly corners: BoardCorners) {
    void getSession().catch(() => { sessionPromise = null })
  }

  async scan(source: ImageBitmap) {
    const gray = toGray(source)
    const session = await getSession()
    const tiles = extractTiles(gray, this.corners)
    const output = await session.run({ tiles: new ort.Tensor('float32', tiles, [64, 1024]) })
    const recognition = probsToPlacement(output.probs.data as Float32Array)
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
