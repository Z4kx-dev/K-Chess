import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { exportFen, exportPgn, gameStatus, importFen, importPgn, playMove } from './game'

describe('núcleo de xadrez',()=>{
  it('inicia na posição padrão e executa lances legais',()=>{
    const game=new Chess()
    expect(game.fen()).toContain('rnbqkbnr')
    expect(playMove(game,'e2','e4').san).toBe('e4')
    expect(game.history()).toEqual(['e4'])
  })
  it('rejeita lance ilegal',()=>{
    const game=new Chess()
    expect(()=>playMove(game,'e2','e5')).toThrow()
  })
  it('exporta e importa FEN',()=>{
    const game=new Chess();game.move('e4');game.move('c5')
    expect(importFen(exportFen(game)).fen()).toBe(game.fen())
  })
  it('exporta e importa PGN preservando lances',()=>{
    const game=new Chess();game.move('e4');game.move('e5');game.move('Nf3')
    expect(importPgn(exportPgn(game)).history()).toEqual(game.history())
  })
  it('detecta xeque-mate',()=>{
    const game=new Chess();['f3','e5','g4','Qh4#'].forEach(m=>game.move(m))
    expect(gameStatus(game)).toContain('Xeque-mate')
  })
  it('detecta promoção',()=>{
    const game=new Chess('8/P7/8/8/8/8/7k/7K w - - 0 1')
    expect(game.move({from:'a7',to:'a8',promotion:'n'}).promotion).toBe('n')
  })
  it('detecta roque e en passant',()=>{
    const castle=new Chess();['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O'].forEach(m=>castle.move(m))
    expect(castle.history()).toContain('O-O')
    const ep=new Chess();['e4','a6','e5','d5','exd6'].forEach(m=>ep.move(m))
    expect(ep.history().at(-1)).toBe('exd6')
  })
  it('recusa entradas muito grandes',()=>{
    expect(()=>importPgn('x'.repeat(100001))).toThrow()
    expect(()=>importFen('x'.repeat(201))).toThrow()
  })
})