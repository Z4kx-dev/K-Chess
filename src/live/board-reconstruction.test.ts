import { describe, expect, it } from 'vitest'
import { BoardReconstructor, STANDARD_START_FEN } from './board-reconstruction'

const after = (fen: string, uci: string) => {
  const { Chess } = requireChess()
  const game = new Chess(fen)
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  return game.fen().split(' ')[0]
}
function requireChess() {
  // Kept local so the tests exercise the same public chess.js rules API.
  return { Chess: require('chess.js').Chess }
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
    expect(reader.accept('rnbqkbnr/pppppppp/8/8/4P3/8/PPPPPPPP/RNBQKBNR').kind).toBe('desync')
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

  it('preserves castling rights from the baseline instead of guessing from pixels', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'
    const reader = new BoardReconstructor({ fen })
    reader.accept(fen.split(' ')[0])
    expect(reader.accept(after(fen, 'e1g1'))).toMatchObject({ kind: 'move', move: 'e1g1', san: 'O-O' })
  })
})
