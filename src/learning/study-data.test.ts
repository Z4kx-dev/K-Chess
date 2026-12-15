import { describe, expect, it } from 'vitest'
import { replayStudyLine, STUDY_LINES, validateStudyLines } from './study-data'

describe('opening study lines', () => {
  it('contains a meaningful set of replayable branches', () => {
    expect(STUDY_LINES.length).toBeGreaterThanOrEqual(10)
    expect(new Set(STUDY_LINES.map(line => line.id)).size).toBe(STUDY_LINES.length)
  })

  it('validates every SAN move with chess.js', () => {
    expect(validateStudyLines().filter(line => !line.valid)).toEqual([])
  })

  it('replays, steps backward and clamps the requested ply', () => {
    const line = STUDY_LINES[0]
    expect(replayStudyLine(line, 0).ply).toBe(0)
    expect(replayStudyLine(line, 4).ply).toBe(4)
    expect(replayStudyLine(line, 999).ply).toBe(line.moves.length)
    expect(replayStudyLine(line, -4).ply).toBe(0)
  })
})
