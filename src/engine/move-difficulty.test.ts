import { describe, expect, it } from 'vitest'
import { classifyMoveDifficulty } from './move-difficulty'
import type { EngineLine } from './uci'

function line(multipv: number, score: number, pv: string[] = ['e2e4'], depth = 12): Extract<EngineLine, { type: 'info' }> {
  return { type: 'info', depth, score, mate: null, pv, nodes: 10000, nps: 100000, timeMs: 100, multipv }
}

describe('best-move difficulty estimation', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  it('does not call an opening choice complex when several moves are practically equivalent', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 0.25), line(2, 0.15), line(3, 0.1), line(4, 0.05), line(5, 0),
    ])
    expect(result?.level).toBe('obvious')
    expect(result?.explanation).toContain('não há um único lance difícil')
  })

  it('marks a clearly superior best move as obvious', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 1.8), line(2, 0.2), line(3, 0.1), line(4, 0), line(5, -0.1),
    ])
    expect(result?.level).toBe('obvious')
    expect(result?.confidence).toBe('high')
  })

  it('marks a narrow choice without concrete tactical evidence as difficult', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 0.35), line(2, 0.05), line(3, -0.8),
    ])
    expect(result?.level).toBe('difficult')
  })

  it('requires concrete calculation before assigning complex', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 0.3, ['e2e4', 'd7d5', 'e4d5', 'd8d5'], 18),
      line(2, -0.1, ['d2d4'], 18),
      line(3, -0.6, ['g1f3'], 18),
    ])
    expect(result?.level).toBe('complex')
    expect(result?.tacticalEvents).toBeGreaterThanOrEqual(2)
  })

  it('waits for at least two scored MultiPV candidates', () => {
    expect(classifyMoveDifficulty(startFen, [line(1, 0.2)])).toBeNull()
  })

  it('does not compare candidates reported at different search depths', () => {
    const shallow = { ...line(2, 0.1), depth: 10 }
    expect(classifyMoveDifficulty(startFen, [line(1, 0.2), shallow])).toBeNull()
  })
})
