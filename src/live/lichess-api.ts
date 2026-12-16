import { acquireLichessRequest, getLichessCooldownSeconds, registerLichessRateLimit, releaseLichessRequest } from './public-games'

export type LichessPlayer = {
  user?: { name?: string; id?: string; title?: string }
  name?: string
  rating?: number
}

export type LichessCurrentGame = {
  id: string
  status: string
  moves?: string
  pgn?: string
  initialFen?: string
  players?: { white?: LichessPlayer; black?: LichessPlayer }
  speed?: string
  rated?: boolean
  createdAt?: number
}

export type LichessPositionUpdate = {
  fen: string
  lastMove?: string
  whiteClock?: number
  blackClock?: number
}

export type LichessStreamResult = { finished: boolean; status: string }

const FINAL_STATUSES = new Set([
  'aborted', 'mate', 'resign', 'stalemate', 'timeout', 'draw',
  'outoftime', 'cheat', 'noStart', 'unknownFinish',
  'insufficientMaterialClaim', 'variantEnd',
])

function cleanUsername(value: string) {
  const username = value.trim()
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(username)) {
    throw new Error('Informe um usuário Lichess válido (2 a 30 caracteres).')
  }
  return username
}

function statusName(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'name' in value && typeof value.name === 'string') return value.name
  return 'started'
}

function acquireOrThrow() {
  if (!acquireLichessRequest()) {
    throw new Error('Já existe uma consulta ou transmissão Lichess em andamento. Aguarde ou pare a transmissão atual.')
  }
}

async function checkedResponse(url: string, accept: string, signal?: AbortSignal) {
  const cooldown = getLichessCooldownSeconds()
  if (cooldown > 0) throw new Error(`Aguarde ${cooldown} segundos antes de consultar o Lichess novamente.`)
  const response = await fetch(url, { signal, headers: { Accept: accept } })
  if (response.status === 404) throw new Error('Nenhuma partida pública encontrada para esse usuário (HTTP 404).')
  if (response.status === 429) {
    registerLichessRateLimit()
    throw new Error('O Lichess limitou as consultas. Aguarde um minuto antes de tentar novamente.')
  }
  if (!response.ok) throw new Error(`Falha na API pública do Lichess (HTTP ${response.status}).`)
  return response
}

/** Public, unauthenticated endpoint. Ongoing games are intentionally delayed by three moves. */
export async function fetchLichessCurrentGame(usernameInput: string, signal?: AbortSignal): Promise<LichessCurrentGame> {
  const username = cleanUsername(usernameInput)
  acquireOrThrow()
  try {
    const response = await checkedResponse(
      `https://lichess.org/api/user/${encodeURIComponent(username)}/current-game?moves=true&tags=true&clocks=true&opening=true`,
      'application/json',
      signal,
    )
    const game = await response.json() as LichessCurrentGame
    if (!game.id || !game.status) throw new Error('A API retornou dados incompletos para a partida.')
    return game
  } finally {
    releaseLichessRequest()
  }
}

/** Streams public game positions. The official endpoint applies a three-move anti-cheat delay. */
export async function streamLichessGame(
  gameId: string,
  onPosition: (position: LichessPositionUpdate) => void,
  signal: AbortSignal,
): Promise<LichessStreamResult> {
  if (!/^[a-zA-Z0-9]{8}$/.test(gameId)) throw new Error('Identificador de partida Lichess inválido.')
  acquireOrThrow()
  try {
    const response = await checkedResponse(
      `https://lichess.org/api/stream/game/${encodeURIComponent(gameId)}`,
      'application/x-ndjson',
      signal,
    )
    if (!response.body) throw new Error('Este navegador não oferece leitura de transmissão HTTP.')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let status = 'started'
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const raw of lines) {
          if (!raw.trim()) continue
          let event: Record<string, unknown>
          try { event = JSON.parse(raw) as Record<string, unknown> } catch { continue }
          if ('status' in event) status = statusName(event.status)
          if (typeof event.fen === 'string') {
            onPosition({
              fen: event.fen,
              lastMove: typeof event.lm === 'string' ? event.lm : undefined,
              whiteClock: typeof event.wc === 'number' ? event.wc : undefined,
              blackClock: typeof event.bc === 'number' ? event.bc : undefined,
            })
          }
        }
        if (signal.aborted) break
      }
      if (buffer.trim() && !signal.aborted) {
        try {
          const event = JSON.parse(buffer) as Record<string, unknown>
          if ('status' in event) status = statusName(event.status)
          if (typeof event.fen === 'string') onPosition({ fen: event.fen, lastMove: typeof event.lm === 'string' ? event.lm : undefined })
        } catch { /* Ignore an incomplete final NDJSON record. */ }
      }
    } finally {
      reader.releaseLock()
    }
    return { finished: FINAL_STATUSES.has(status), status }
  } finally {
    releaseLichessRequest()
  }
}

export async function fetchLichessGamePgn(gameId: string, signal?: AbortSignal): Promise<string> {
  if (!/^[a-zA-Z0-9]{8}$/.test(gameId)) throw new Error('Identificador de partida Lichess inválido.')
  acquireOrThrow()
  try {
    const response = await checkedResponse(
      `https://lichess.org/game/export/${encodeURIComponent(gameId)}`,
      'application/x-chess-pgn',
      signal,
    )
    const pgn = await response.text()
    if (!pgn.includes('[Result "') || pgn.includes('[Result "*"]')) {
      throw new Error('A partida ainda não possui um PGN finalizado para análise.')
    }
    return pgn
  } finally {
    releaseLichessRequest()
  }
}
