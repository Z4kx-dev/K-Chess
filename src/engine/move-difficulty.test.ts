import { describe, expect, it } from 'vitest'
import { classifyMoveDifficulty } from './move-difficulty'
import type { EngineLine } from './uci'

function line(multipv: number, score: number, pv: string[] = ['e2e4']): Extract<EngineLine, { type: 'info' }> {
  return { type: 'info', depth: 12, score, mate: null, pv, nodes: 10000, nps: 100000, timeMs: 100, multipv }
}

describe('best-move difficulty estimation', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  it('marks a clearly superior best move as obvious', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 1.8), line(2, 0.2), line(3, 0.1), line(4, 0), line(5, -0.1),
    ])
    expect(result?.level).toBe('obvious')
    expect(result?.confidence).toBe('high')
  })

  it('marks close alternatives without strong tactical evidence as difficult', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 0.35), line(2, 0.05), line(3, -0.2),
    ])
    expect(result?.level).toBe('difficult')
  })

  it('marks many close alternatives in a branching position as complex', () => {
    const result = classifyMoveDifficulty(startFen, [
      line(1, 0.25), line(2, 0.15), line(3, 0.1), line(4, 0.05), line(5, 0),
    ])
    expect(result?.level).toBe('complex')
  })

  it('waits for at least two scored MultiPV candidates', () => {
    expect(classifyMoveDifficulty(startFen, [line(1, 0.2)])).toBeNull()
  })

  it('does not compare candidates reported at different search depths', () => {
    const shallow = { ...line(2, 0.1), depth: 10 }
    expect(classifyMoveDifficulty(startFen, [line(1, 0.2), shallow])).toBeNull()
  })
})
