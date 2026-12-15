import { describe, expect, it } from 'vitest'
import { summarizePostGame } from './PostGameReport'

describe('resumo de relatório pós-partida', () => {
  const sample = [
    { ply: 0, san: 'Início', color: 'w' as const, score: 0, grade: 'Sem avaliação' as const, loss: null },
    { ply: 1, san: 'e4', color: 'w' as const, score: 0.2, grade: 'Melhor lance' as const, loss: 0 },
    { ply: 2, san: 'e5', color: 'b' as const, score: 0.8, grade: 'Erro' as const, loss: 1.2 },
    { ply: 3, san: 'Nf3', color: 'w' as const, score: 0.7, grade: 'Excelente' as const, loss: 0.1 },
    { ply: 4, san: 'Nc6', color: 'b' as const, score: 3.2, grade: 'Blunder' as const, loss: 2.5 },
  ]
  it('separa métricas por cor e ignora a posição inicial', () => {
    const result = summarizePostGame(sample)
    expect(result.totalMoves).toBe(4)
    expect(result.white.moves).toBe(2)
    expect(result.white.blunders).toBe(0)
    expect(result.black.errors).toBe(1)
    expect(result.black.blunders).toBe(1)
  })
  it('calcula um índice interno limitado de 0 a 100', () => {
    const result = summarizePostGame(sample)
    expect(result.black.estimatedIndex).toBe(67)
    expect(result.white.estimatedIndex).toBe(99)
  })
  it('não inventa índice quando não há avaliações', () => {
    const result = summarizePostGame([{ ...sample[1], loss: null }])
    expect(result.white.estimatedIndex).toBeNull()
  })
})
