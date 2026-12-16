import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchLichessCurrentGame, fetchLichessGamePgn, streamLichessGame } from './lichess-api'

afterEach(() => vi.restoreAllMocks())

describe('API pública Lichess sem autenticação', () => {
  it('consulta a partida atual com endpoint público e sem token', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({
      id: 'AbCd1234',
      status: 'started',
      initialFen: 'startpos',
      moves: 'e2e4 e7e5',
      players: { white: { user: { name: 'alpha' } }, black: { user: { name: 'beta' } } },
    }), { status: 200 }))
    const game = await fetchLichessCurrentGame('alpha')
    expect(game.id).toBe('AbCd1234')
    expect(fetchMock).toHaveBeenCalledWith(
      'https://lichess.org/api/user/alpha/current-game?moves=true&tags=true&clocks=true&opening=true',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
    const options = fetchMock.mock.calls[0][1]
    expect(options?.headers).not.toHaveProperty('Authorization')
  })

  it('reconstrói posições NDJSON e identifica o encerramento da partida', async () => {
    const records = [
      { id: 'AbCd1234', status: { id: 20, name: 'started' } },
      { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', lm: 'e2e4', wc: 29000, bc: 30000 },
      { status: { id: 30, name: 'mate' } },
    ].map(value => JSON.stringify(value)).join('\n') + '\n'
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(records, { status: 200 }))
    const updates: Array<{ fen: string; lastMove?: string }> = []
    const result = await streamLichessGame('AbCd1234', update => updates.push(update), new AbortController().signal)
    expect(updates).toHaveLength(1)
    expect(updates[0].lastMove).toBe('e2e4')
    expect(result).toEqual({ finished: true, status: 'mate' })
  })

  it('obtém o PGN final pelo endpoint público', async () => {
    const pgn = '[Event "Rated Blitz"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 *'
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(pgn, { status: 200 }))
    await expect(fetchLichessGamePgn('AbCd1234')).resolves.toBe(pgn)
    expect(fetchMock).toHaveBeenCalledWith('https://lichess.org/game/export/AbCd1234', expect.objectContaining({
      headers: { Accept: 'application/x-chess-pgn' },
    }))
  })

  it('rejeita usuário e identificador inválidos antes de chamar a API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    await expect(fetchLichessCurrentGame('usuário inválido!')).rejects.toThrow('usuário Lichess válido')
    await expect(streamLichessGame('bad-id', () => undefined, new AbortController().signal)).rejects.toThrow('Identificador')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
