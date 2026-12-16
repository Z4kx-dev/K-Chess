let engine = null
let initialized = false
let initializationStage = 'preparar o Worker'

const errorMessage = error => error instanceof Error ? error.message : String(error)
const reportError = error => {
  const message = errorMessage(error)
  self.postMessage({ type: 'engine-error', message })
}

async function initialize() {
  if (!self.crossOriginIsolated) {
    throw new Error('O navegador não ativou o isolamento necessário para Stockfish multithread. Acesse por HTTPS, permita o Service Worker e recarregue a página.')
  }

  const baseUrl = new URL('./', self.location.href)
  const engineUrl = new URL('sf_dev.js', baseUrl)

  initializationStage = 'baixar o módulo Stockfish (' + engineUrl.href + ')'
  let module
  try {
    module = await import(engineUrl.href)
  } catch (error) {
    throw new Error('Não foi possível carregar sf_dev.js em ' + engineUrl.href + ': ' + errorMessage(error))
  }

  initializationStage = 'instanciar o WebAssembly Stockfish (sf_dev.wasm)'
  const createStockfish = module.default
  try {
    engine = await createStockfish({
      locateFile: path => new URL(path, engineUrl).href,
      listen: line => self.postMessage(String(line)),
      onError: message => self.postMessage({ type: 'engine-error', message: String(message) }),
      onExit: code => {
        if (code !== 0) reportError(new Error('Stockfish encerrou com código ' + code + '.'))
      },
    })
  } catch (error) {
    throw new Error('Falha ao instanciar sf_dev.wasm: ' + errorMessage(error))
  }

  initializationStage = 'identificar a rede neural NNUE'
  const networkName = engine.getRecommendedNnue(0)
  if (!networkName) throw new Error('A build Stockfish não informou sua rede NNUE.')
  const networkUrl = new URL(networkName, baseUrl)

  initializationStage = 'baixar a rede neural NNUE (' + networkUrl.href + ')'
  let networkResponse
  try {
    networkResponse = await fetch(networkUrl.href, { cache: 'force-cache' })
  } catch (error) {
    throw new Error('Falha de rede ao buscar a NNUE em ' + networkUrl.href + ': ' + errorMessage(error))
  }
  if (!networkResponse.ok) {
    throw new Error('A NNUE em ' + networkUrl.href + ' respondeu HTTP ' + networkResponse.status + '.')
  }

  initializationStage = 'validar a integridade da rede neural NNUE'
  const network = new Uint8Array(await networkResponse.arrayBuffer())
  const expectedHash = networkName.match(/^nn-([0-9a-f]{12})\\.nnue$/)?.[1]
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

initialize().catch(error => {
  reportError(new Error('Stockfish falhou durante a etapa "' + initializationStage + '": ' + errorMessage(error)))
})
