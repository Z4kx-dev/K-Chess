import { describe, expect, it } from 'vitest'
import { clampEngineSettings, parseInfoLine } from './uci'

describe('configuração UCI', () => {
  it('limita força, Elo e memória aos intervalos suportados pela interface', () => {
    expect(clampEngineSettings({ skillLevel: 25, limitStrength: true, elo: 900, hashMb: 128, multiPv: 9, threads: 20 })).toEqual({
      skillLevel: 20, limitStrength: true, elo: 1320, hashMb: 64, multiPv: 5, threads: 8,
    })
  })

  it('converte centipawns para peões e mantém a avaliação do ponto de vista das brancas', () => {
    const white = parseInfoLine('info depth 12 score cp 34 nodes 1200 nps 50000 time 24 pv e2e4 e7e5', 'w')
    const black = parseInfoLine('info depth 12 score cp 34 nodes 1200 nps 50000 time 24 pv e7e5', 'b')
    expect(white?.type).toBe('info')
    if (white?.type === 'info') expect(white.score).toBeCloseTo(0.34)
    if (black?.type === 'info') expect(black.score).toBeCloseTo(-0.34)
  })

  it('interpreta mate, MultiPV e variação principal', () => {
    const line = parseInfoLine('info depth 18 multipv 2 score mate -3 nodes 900 pv g8f6')
    expect(line?.type).toBe('info')
    if (line?.type === 'info') {
      expect(line.mate).toBe(-3)
      expect(line.multipv).toBe(2)
      expect(line.pv).toEqual(['g8f6'])
    }
  })

  it('ignora mensagens que não são linhas info', () => {
    expect(parseInfoLine('bestmove e2e4')).toBeNull()
  })
})
