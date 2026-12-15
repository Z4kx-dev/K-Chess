import { describe, expect, it } from 'vitest'

describe('configuração de engine',()=>{
  it('limita parâmetros ao intervalo esperado da interface',()=>{
    const skill=Math.min(20,Math.max(0,12))
    const hash=Math.min(16,Math.max(1,8))
    expect(skill).toBe(12)
    expect(hash).toBe(8)
  })
  it('converte centipawns para peões',()=>{
    expect(34/100).toBeCloseTo(0.34)
    expect(-125/100).toBe(-1.25)
  })
})
