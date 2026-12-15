import { beforeEach, describe, expect, it } from 'vitest'
import { loadLearningProgress, saveLearningProgress } from './storage'

describe('persistência de aprendizagem', () => {
  beforeEach(() => localStorage.clear())
  it('carrega defaults e persiste progresso no navegador', () => {
    const initial = loadLearningProgress()
    expect(initial.puzzleRating).toBe(800)
    const updated = { ...initial, puzzleRating: 915, puzzlesSolved: 7, completedLessons: ['center'] }
    expect(saveLearningProgress(updated)).toBe(true)
    expect(loadLearningProgress()).toEqual(updated)
  })
  it('recupera de dados corrompidos sem quebrar a aplicação', () => {
    localStorage.setItem('korczak-chess.learning.v1', '{')
    expect(loadLearningProgress().puzzleRating).toBe(800)
  })
})
