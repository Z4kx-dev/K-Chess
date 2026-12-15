let engine = null
let initialized = false

const reportError = error => {
  const message = error instanceof Error ? error.message : String(error)
  self.postMessage({ type: 'engine-error', message })
}

async function initialize() {
  if (!self.crossOriginIsolated) {
    throw new Error('O navegador não ativou o isolamento necessário para Stockfish multithread. Acesse por HTTPS, permita o Service Worker e recarregue a página.')
  }

  const baseUrl = new URL('./', self.location.href)
  const engineUrl = new URL('sf_dev.js', baseUrl)
  const module = await import(engineUrl.href)
  const createStockfish = module.default

  engine = await createStockfish({
    locateFile: path => new URL(path, engineUrl).href,
    listen: line => self.postMessage(String(line)),
    onError: message => self.postMessage({ type: 'engine-error', message: String(message) }),
    onExit: code => {
      if (code !== 0) reportError(new Error('Stockfish encerrou com código ' + code + '.'))
    },
  })

  const networkName = engine.getRecommendedNnue(0)
  if (!networkName) throw new Error('A build Stockfish não informou sua rede NNUE.')
  const networkResponse = await fetch(new URL(networkName, baseUrl))
  if (!networkResponse.ok) throw new Error('Não foi possível carregar a rede NNUE (' + networkResponse.status + ').')

  const network = new Uint8Array(await networkResponse.arrayBuffer())
  const expectedHash = networkName.match(/^nn-([0-9a-f]{12})\.nnue$/)?.[1]
  if (!expectedHash) throw new Error('Nome da rede NNUE não reconhecido.')

  const digest = await crypto.subtle.digest('SHA-256', network)
  const actualHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('').slice(0, 12)
  if (actualHash !== expectedHash) throw new Error('A rede NNUE baixada não corresponde ao hash publicado.')

  engine.setNnueBuffer(network, 0)
  initialized = true
  self.postMessage({ type: 'engine-ready' })
}

self.addEventListener('message', event => {
  if (!initialized || !engine || typeof event.data !== 'string') return
  try {
    engine.uci(event.data)
  } catch (error) {
    reportError(error)
  }
})

initialize().catch(reportError)
