import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const pieces = ['wk','wq','wr','wb','wn','wp','bk','bq','br','bb','bn','bp']
const output = join(process.cwd(), 'public', 'pieces', 'neo')
await mkdir(output, { recursive: true })

for (const piece of pieces) {
  const sources = [
    `https://images.chesscomfiles.com/chess-themes/pieces/neo/300/${piece}.png`,
    `https://assets-themes.chess.com/image/ejgfv/300/${piece}.png`,
  ]
  let image = null
  let failure = ''
  for (const source of sources) {
    try {
      const response = await fetch(source, { signal: AbortSignal.timeout(20000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.length < 1000 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) throw new Error('Resposta não é um PNG válido')
      image = bytes
      break
    } catch (error) { failure = error instanceof Error ? error.message : String(error) }
  }
  if (!image) throw new Error(`Não foi possível obter a peça Neo ${piece}: ${failure}`)
  await writeFile(join(output, `${piece}.png`), image)
  console.log(`Neo ${piece}: ${image.length} bytes`)
}
