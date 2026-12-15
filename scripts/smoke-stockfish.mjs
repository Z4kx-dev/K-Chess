import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const engineUrl = new URL('../public/engines/sf_dev.js', import.meta.url)
const engineDirectory = new URL('../public/engines/', import.meta.url)
const output = []
const waiters = []

function waitForLine(predicate, timeoutMs = 120000) {
  const existing = output.find(predicate)
  if (existing) return Promise.resolve(existing)
  return new Promise((resolve, reject) => {
    const waiter = { predicate, resolve, reject }
    waiters.push(waiter)
    const timer = setTimeout(() => {
      const index = waiters.indexOf(waiter)
      if (index >= 0) waiters.splice(index, 1)
      reject(new Error('Timeout aguardando resposta UCI da engine.'))
    }, timeoutMs)
    waiter.resolve = value => {
      clearTimeout(timer)
      resolve(value)
    }
  })
}

let engine
try {
  const { default: createStockfish } = await import(engineUrl.href)
  engine = await createStockfish({
    locateFile: path => fileURLToPath(new URL(path, engineUrl)),
    listen: line => {
      const text = String(line)
      output.push(text)
      for (const waiter of [...waiters]) {
        if (waiter.predicate(text)) {
          waiters.splice(waiters.indexOf(waiter), 1)
          waiter.resolve(text)
        }
      }
    },
    onError: message => {
      for (const waiter of [...waiters]) waiter.reject(new Error(String(message)))
      waiters.length = 0
    },
  })

  const networkName = engine.getRecommendedNnue(0)
  if (!networkName) throw new Error('Stockfish não informou a rede NNUE padrão.')
  const network = await readFile(new URL(networkName, engineDirectory))
  engine.setNnueBuffer(new Uint8Array(network), 0)

  const uciReady = waitForLine(line => line === 'uciok')
  engine.uci('uci')
  await uciReady

  const ready = waitForLine(line => line === 'readyok')
  engine.uci('isready')
  await ready

  const bestMove = waitForLine(line => line.startsWith('bestmove '))
  engine.uci('position startpos')
  engine.uci('go depth 1')
  const result = await bestMove
  if (!/^bestmove [a-h][1-8][a-h][1-8][qrbn]?/.test(result)) {
    throw new Error('Stockfish respondeu com bestmove inválido: ' + result)
  }

  engine.uci('quit')
  console.log('Stockfish dev-20261213-84eda064 UCI smoke test: ' + result)
  process.exit(0)
} catch (error) {
  try { engine?.uci('quit') } catch { /* worker may already be gone */ }
  console.error(error)
  process.exit(1)
}
