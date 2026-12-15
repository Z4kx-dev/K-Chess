let lichessCooldownUntil = 0
let lichessLiveStreamActive = false
let lichessRequestActive = false

export function setLichessLiveStreamActive(active: boolean) {
  lichessLiveStreamActive = active
}

export function isLichessLiveStreamActive() {
  return lichessLiveStreamActive
}

export function acquireLichessRequest() {
  if (lichessLiveStreamActive || lichessRequestActive) return false
  lichessRequestActive = true
  return true
}

export function releaseLichessRequest() {
  lichessRequestActive = false
}

export function getLichessCooldownSeconds() {
  return Math.max(0, Math.ceil((lichessCooldownUntil - Date.now()) / 1000))
}

export function registerLichessRateLimit() {
  lichessCooldownUntil = Date.now() + 60_000
}

export type PublicGame = {
  id: string
  provider: 'Chess.com' | 'Lichess'
  url: string
  date: string
  white: string
  black: string
  result: string
  timeControl: string
  pgn: string
}

function cleanUsername(value: string) {
  const username = value.trim()
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(username)) throw new Error('Informe um usuário válido (2 a 30 caracteres).')
  return username
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (response.status === 429) throw new Error('O provedor limitou as consultas. Aguarde antes de tentar novamente.')
  if (response.status === 404) throw new Error('Usuário ou dados públicos não encontrados.')
  if (!response.ok) throw new Error(`Falha no provedor externo (HTTP ${response.status}).`)
  return response.json() as Promise<T>
}

function tag(pgn: string, name: string) {
  return pgn.match(new RegExp(`^\\[${name} "([^"]*)"\\]`, 'm'))?.[1] ?? ''
}

export async function fetchChessComGames(input: string, signal?: AbortSignal): Promise<PublicGame[]> {
  const username = cleanUsername(input)
  const profile = await requestJson<{ username?: string }>(`https://api.chess.com/pub/player/${encodeURIComponent(username)}`, signal)
  if (!profile.username) throw new Error('Perfil público do Chess.com não encontrado.')
  const archives = await requestJson<{ archives?: string[] }>(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`, signal)
  const latest = archives.archives?.at(-1)
  if (!latest) return []
  const archive = await requestJson<{ games?: Array<{ url?: string; pgn?: string; end_time?: number; time_class?: string; white?: { username?: string }; black?: { username?: string }; [key: string]: unknown }> }>(latest, signal)
  return (archive.games ?? []).slice(-10).reverse().map((game, index) => {
    const pgn = game.pgn ?? ''
    return {
      id: game.url ?? `${username}-${game.end_time ?? index}`,
      provider: 'Chess.com',
      url: game.url ?? `https://www.chess.com/member/${encodeURIComponent(username)}`,
      date: game.end_time ? new Date(game.end_time * 1000).toISOString() : tag(pgn, 'Date'),
      white: game.white?.username ?? tag(pgn, 'White') ?? 'Brancas',
      black: game.black?.username ?? tag(pgn, 'Black') ?? 'Pretas',
      result: tag(pgn, 'Result') || '*',
      timeControl: game.time_class ?? tag(pgn, 'TimeControl') ?? '—',
      pgn,
    }
  })
}

export async function fetchLichessGames(input: string, signal?: AbortSignal): Promise<PublicGame[]> {
  const username = cleanUsername(input)
  if (getLichessCooldownSeconds() > 0) {
    const seconds = getLichessCooldownSeconds()
    throw new Error(`Aguarde ${seconds} segundos antes de consultar o Lichess novamente.`)
  }
  if (!acquireLichessRequest()) throw new Error('Já existe uma consulta Lichess em andamento ou a Engine Live está ativa.')
  try {
    const response = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(username)}?max=10&moves=true`, {
      signal,
      headers: { Accept: 'application/x-chess-pgn' },
    })
    if (response.status === 429) {
      registerLichessRateLimit()
      throw new Error('O Lichess limitou as consultas. Aguarde um minuto antes de tentar novamente.')
    }
    if (response.status === 404) throw new Error('Usuário ou partidas públicas não encontrados no Lichess.')
    if (!response.ok) throw new Error(`Falha no Lichess (HTTP ${response.status}).`)
    const body = await response.text()
    const chunks = body.split(/(?=^\[Event )/m).filter(chunk => chunk.trim())
    return chunks.slice(0, 10).map((pgn, index) => ({
      id: tag(pgn, 'Site') || `${username}-${index}`,
      provider: 'Lichess',
      url: tag(pgn, 'Site') || `https://lichess.org/@/${encodeURIComponent(username)}/`,
      date: tag(pgn, 'UTCDate') || tag(pgn, 'Date'),
      white: tag(pgn, 'White') || 'Brancas',
      black: tag(pgn, 'Black') || 'Pretas',
      result: tag(pgn, 'Result') || '*',
      timeControl: tag(pgn, 'TimeControl') || tag(pgn, 'Time') || '—',
      pgn,
    }))
  } finally {
    releaseLichessRequest()
  }
}
