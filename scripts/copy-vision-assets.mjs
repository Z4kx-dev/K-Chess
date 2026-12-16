import { copyFile, mkdir, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const modelSource = resolve('node_modules/@scoriiu/fenshot/model/chess-tiles-v2.onnx')
const ortSource = resolve('node_modules/onnxruntime-web/dist')
const modelTarget = resolve('public/vision')
const ortTarget = resolve('public/vision/ort')

await mkdir(modelTarget, { recursive: true })
await mkdir(ortTarget, { recursive: true })
await copyFile(modelSource, resolve(modelTarget, 'chess-tiles-v2.onnx'))

const files = await readdir(ortSource)
for (const name of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  if (!files.includes(name)) throw new Error(`Missing ONNX Runtime Web asset: ${name}`)
  await copyFile(resolve(ortSource, name), resolve(ortTarget, name))
}
console.log('Verified and copied Fenshot ONNX model and ONNX Runtime Web WASM assets.')
