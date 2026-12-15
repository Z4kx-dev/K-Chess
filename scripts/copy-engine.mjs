import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root=resolve('node_modules/stockfish/bin')
const target=resolve('public/engines')
await mkdir(target,{recursive:true})
for(const file of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm']){
  await cp(resolve(root,file),resolve(target,file))
}
await cp(resolve('node_modules/stockfish/Copying.txt'),resolve(target,'Copying.txt'))
await writeFile(resolve(target,'ENGINE-SOURCE.md'),[
  '# Stockfish.js source and build information',
  '',
  'Package: stockfish@19.0.2',
  'Upstream: https://github.com/nmrugg/stockfish.js',
  'Release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2',
  'Corresponding source is available from the upstream repository and release source archive.',
  'License: GNU GPL version 3. See Copying.txt.',
  ''
].join('\\n'))
console.log('Stockfish 19.0.2 lite single-threaded assets copied.')
