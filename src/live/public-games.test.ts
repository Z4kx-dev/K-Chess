import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchChessComGames, fetchLichessGames, setLichessLiveStreamActive } from './public-games'

afterEach(() => vi.restoreAllMocks())

describe('integrações públicas de partidas', () => {
  it('consulta sequencialmente perfil, arquivos e partidas Chess.com', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ username: 'hikaru' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ archives: ['https://api.chess.com/pub/player/hikaru/games/2026/12'] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ games: [{ url: 'https://www.chess.com/game/live/1', pgn: '[White "hikaru"]\n[Black "opponent"]\n[Result "1-0"]\n\n1. e4', end_time: 1, time_class: 'rapid' }] }), { status: 200 }))
    const games = await fetchChessComGames('hikaru')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(games[0]).toMatchObject({ provider: 'Chess.com', white: 'hikaru', black: 'opponent', result: '1-0', timeControl: 'rapid' })
  })

  it('importa partidas PGN públicas do Lichess', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('[Event "Rated Blitz"]\n[Site "https://lichess.org/abc"]\n[White "one"]\n[Black "two"]\n[Result "0-1"]\n\n1. e4 e5 *\n', { status: 200 }))
    const games = await fetchLichessGames('one')
    expect(games).toHaveLength(1)
    expect(games[0]).toMatchObject({ provider: 'Lichess', white: 'one', black: 'two', result: '0-1', url: 'https://lichess.org/abc' })
  })

  it('valida usuário antes de fazer requisição', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    await expect(fetchLichessGames('nome inválido!')).rejects.toThrow('usuário válido')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('serializa histórico Lichess enquanto o feed ao vivo está ativo', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    setLichessLiveStreamActive(true)
    await expect(fetchLichessGames('player')).rejects.toThrow('Engine Live está ativa')
    expect(fetchMock).not.toHaveBeenCalled()
    setLichessLiveStreamActive(false)
  })

  it('expõe e aplica pausa de 60 segundos após HTTP 429 no Lichess', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000)
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 429 }))
    await expect(fetchLichessGames('player')).rejects.toThrow('Aguarde um minuto')
    await expect(fetchLichessGames('player')).rejects.toThrow('Aguarde 60 segundos')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    now.mockRestore()
  })
})
