import { describe, expect, it } from 'vitest'
import { OPENINGS, LESSONS, validateOpeningLines } from './data'

describe('enciclopédia e academia', () => {
  it('contém aberturas com código ECO e linhas legais', () => {
    expect(OPENINGS.length).toBeGreaterThanOrEqual(20)
    expect(OPENINGS.every(opening => /^[A-E][0-9]{2}$/.test(opening.eco))).toBe(true)
    expect(validateOpeningLines().filter(line => !line.valid)).toEqual([])
  })
  it('mantém aulas com questionário completo', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(8)
    for (const lesson of LESSONS) {
      expect(lesson.options.length).toBeGreaterThanOrEqual(3)
      expect(lesson.answer).toBeGreaterThanOrEqual(0)
      expect(lesson.answer).toBeLessThan(lesson.options.length)
      expect(lesson.body.length).toBeGreaterThan(0)
    }
  })
})
