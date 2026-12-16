import { afterEach, describe, expect, it, vi } from 'vitest'
import { Chess } from 'chess.js'
import { fetchPuzzle, getOfflinePuzzle, parseLichessPuzzle } from './puzzles'
import { acquireLichessRequest, fetchLichessGames, releaseLichessRequest } from '../live/public-games'

afterEach(() => vi.restoreAllMocks())

describe('puzzles', () => {
  it('fornece puzzles offline com solução legal e mate', () => {
    for (let index = 0; index < 2; index++) {
      const puzzle = getOfflinePuzzle(index)
      const game = new Chess(puzzle.fen)
      const move = puzzle.solution[0]
      game.move({ from: move.slice(0,2), to: move.slice(2,4) })
      expect(game.isCheckmate()).toBe(true)
    }
  })
  it('reconstrói a posição inicial a partir do PGN da Lichess', () => {
    const puzzle = parseLichessPuzzle({
      game: { pgn: '1. e4 e5 2. Nf3 Nc6' },
      puzzle: { id: 'fixture', initialPly: 2, solution: ['g1f3'], rating: 1200, themes: ['opening'] },
    })
    expect(puzzle.id).toBe('fixture')
    expect(puzzle.fen).toBe(new Chess('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2').fen())
  })
  it('serializa consultas de puzzles quando outra requisição Lichess está ativa', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    expect(acquireLichessRequest()).toBe(true)
    await expect(fetchPuzzle('next')).rejects.toThrow('Já existe uma consulta ou transmissão Lichess em andamento')
    expect(fetchMock).not.toHaveBeenCalled()
    releaseLichessRequest()
  })
  it('aplica cooldown de 60 segundos após HTTP 429', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000)
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 429 }))
    await expect(fetchPuzzle('next')).rejects.toThrow('Aguarde um minuto')
    await expect(fetchPuzzle('next')).rejects.toThrow('Aguarde 60 segundos')
    await expect(fetchLichessGames('player')).rejects.toThrow('Aguarde 60 segundos')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    now.mockRestore()
  })
  it('rejeita solução ilegal', () => {
    expect(() => parseLichessPuzzle({
      game: { pgn: '' },
      puzzle: { initialPly: 0, solution: ['a1a8'] },
    })).toThrow()
  })
})
