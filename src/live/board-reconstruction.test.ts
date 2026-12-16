import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { BoardReconstructor, STANDARD_START_FEN } from './board-reconstruction'

const after = (fen: string, uci: string) => {
  const game = new Chess(fen)
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  return game.fen().split(' ')[0]
}

describe('BoardReconstructor', () => {
  it('requires the first visual position to match the supplied baseline', () => {
    const reader = new BoardReconstructor({ fen: STANDARD_START_FEN })
    expect(reader.accept(STANDARD_START_FEN.split(' ')[0]).kind).toBe('baseline')
  })

  it('reconstructs alternating white and black turns from legal moves', () => {
    const reader = new BoardReconstructor({ fen: STANDARD_START_FEN })
    reader.accept(STANDARD_START_FEN.split(' ')[0])
    expect(reader.accept(after(STANDARD_START_FEN, 'e2e4'))).toMatchObject({ kind: 'move', move: 'e2e4', san: 'e4' })
    const blackFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    expect(reader.accept(after(blackFen, 'e7e5'))).toMatchObject({ kind: 'move', move: 'e7e5', san: 'e5' })
  })

  it('rejects a visual change that is not a legal next move', () => {
    const reader = new BoardReconstructor({ fen: STANDARD_START_FEN })
    reader.accept(STANDARD_START_FEN.split(' ')[0])
    expect(reader.accept('rnbqkbnr/pppppppp/8/8/8/1N6/PPPPPPPP/R1BQKBNR').kind).toBe('desync')
  })

  it('detects a rotated board by matching the legal next position', () => {
    const reader = new BoardReconstructor({ fen: STANDARD_START_FEN })
    reader.accept(STANDARD_START_FEN.split(' ')[0])
    const moved = after(STANDARD_START_FEN, 'e2e4')
    const rotated = moved.split('/').reverse().map(rank => rank.split('').reverse().join('')).join('/')
    expect(reader.accept(rotated)).toMatchObject({ kind: 'move', move: 'e2e4', orientation: 'rotated' })
  })

  it('keeps promotion choices distinct and validates promotion legality', () => {
    const fen = '7k/P7/8/8/8/8/8/7K w - - 0 1'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    const queen = after(fen, 'a7a8q')
    expect(reader.accept(queen)).toMatchObject({ kind: 'move', move: 'a7a8q', san: 'a8=Q+' })
  })

  it('recognizes en passant only when the FEN history permits it', () => {
    const fen = 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    expect(reader.accept(after(fen, 'e5d6'))).toMatchObject({ kind: 'move', move: 'e5d6', san: 'exd6' })
  })

  it('rejects a move that exposes its own king to check', () => {
    const fen = '4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    expect(reader.accept('4r1k1/8/8/8/8/8/3R4/4K3')).toMatchObject({ kind: 'desync' })
  })

  it('applies the automatic 75-move draw rule', () => {
    const fen = 'k7/8/8/8/8/8/8/4K2R w - - 149 75'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    expect(reader.accept(after(fen, 'h1h2'))).toMatchObject({ kind: 'move', move: 'h1h2', terminal: 'Empate automático pela regra dos 75 lances' })
  })

  it('tracks fivefold repetition while exposing threefold as claimable', () => {
    const fen = '4k1n1/8/8/8/8/8/8/4K1N1 w - - 0 1'
    const reader = new BoardReconstructor({ fen })
    const game = new Chess(fen)
    reader.accept(fen.split(' ')[0])
    let last: ReturnType<typeof reader.accept> | null = null
    for (let cycle = 0; cycle < 4; cycle++) {
      for (const uci of ['g1f3', 'g8f6', 'f3g1', 'f6g8']) {
        game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) })
        last = reader.accept(game.fen().split(' ')[0])
      }
      if (cycle === 1) expect(last).toMatchObject({ kind: 'move', claimable: expect.arrayContaining(['Repetição tripla']) })
    }
    expect(last).toMatchObject({ kind: 'move', terminal: 'Empate automático por repetição quíntupla' })
  })

  it('preserves castling rights from the baseline instead of guessing from pixels', () => {
    const fen = 'k6r/8/8/8/8/8/8/R3K2R w KQ - 0 1'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    expect(reader.accept(after(fen, 'e1g1'))).toMatchObject({ kind: 'move', move: 'e1g1', san: 'O-O+' })
  })
})
