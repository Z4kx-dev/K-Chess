import { describe, expect, it } from 'vitest'
import { categorizePuzzleThemes, TACTIC_CATEGORIES } from './tactics'

describe('tactical theme taxonomy', () => {
  it('covers distinct training competencies', () => {
    expect(TACTIC_CATEGORIES.length).toBeGreaterThanOrEqual(8)
    expect(new Set(TACTIC_CATEGORIES.map(category => category.id)).size).toBe(TACTIC_CATEGORIES.length)
  })

  it('maps Lichess themes to readable categories without inventing tags', () => {
    expect(categorizePuzzleThemes(['fork', 'mateIn2']).map(category => category.id)).toEqual(['mate', 'fork'])
    expect(categorizePuzzleThemes(['unknownTheme'])).toEqual([])
  })
})
