import { readdir, access } from 'node:fs/promises'
import { resolve } from 'node:path'

const directory = resolve('public/engines')
const required = ['sf_dev.js', 'sf_dev.wasm', 'stockfish-web.worker.js', 'ENGINE-SOURCE.md', 'Stockfish-GPL-3.0.txt', 'Stockfish-Web-LICENSE.txt']

for (const file of required) {
  try {
    await access(resolve(directory, file))
  } catch {
    throw new Error(`Missing pinned Stockfish development asset: public/engines/${file}. Run the engine build workflow first.`)
  }
}

const nnue = (await readdir(directory)).find(file => /^nn-[0-9a-f]+\.nnue$/.test(file))
if (!nnue) throw new Error('The pinned Stockfish NNUE network is missing from public/engines.')

console.log(`Verified Stockfish dev-20261213-84eda064 assets and NNUE network: ${nnue}`)
