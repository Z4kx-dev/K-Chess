import { describe, expect, it } from 'vitest'
import { classifyMove, scoreLabel } from './classify'

describe('classificação de lances', () => {
  it('mede a perda pela perspectiva do jogador que moveu', () => {
    expect(classifyMove(0.4, 0.1, 'w').loss).toBeCloseTo(0.3)
    expect(classifyMove(0.4, 0.1, 'b').loss).toBe(0)
    expect(classifyMove(-0.5, 0.6, 'b').loss).toBeCloseTo(1.1)
  })
  it('classifica faixas de perda de avaliação', () => {
    expect(classifyMove(0, 0, 'w').grade).toBe('Melhor lance')
    expect(classifyMove(0, -0.3, 'w').grade).toBe('Bom')
    expect(classifyMove(0, -0.7, 'w').grade).toBe('Imprecisão')
    expect(classifyMove(0, -1.2, 'w').grade).toBe('Erro')
    expect(classifyMove(0, -2.5, 'w').grade).toBe('Blunder')
  })
  it('respeita os limites das categorias de perda', () => {
    expect(classifyMove(0.05, 0, 'w').grade).toBe('Melhor lance')
    expect(classifyMove(0.2, 0, 'w').grade).toBe('Excelente')
    expect(classifyMove(0.49, 0, 'w').grade).toBe('Bom')
    expect(classifyMove(0.5, 0, 'w').grade).toBe('Imprecisão')
    expect(classifyMove(1, 0, 'w').grade).toBe('Erro')
    expect(classifyMove(2, 0, 'w').grade).toBe('Blunder')
  })
  it('não inventa avaliação quando faltam dados', () => {
    expect(classifyMove(null, 0.4, 'w')).toEqual({ grade: 'Sem avaliação', loss: null })
  })
  it('formata avaliações e mate', () => {
    expect(scoreLabel(0.35, null)).toBe('+0.35')
    expect(scoreLabel(-0.2, null)).toBe('-0.20')
    expect(scoreLabel(null, 3)).toBe('M+3')
    expect(scoreLabel(null, -2)).toBe('M-2')
  })
})
