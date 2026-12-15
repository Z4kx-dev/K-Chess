import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { exportFen, exportPgn, gameStatus, importFen, importPgn, playMove, undoMove } from './game'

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
  it('preserva histórico completo e permite desfazer',()=>{
    const game=new Chess()
    ;['e4','e5','Nf3','Nc6'].forEach(move=>game.move(move))
    expect(game.history()).toEqual(['e4','e5','Nf3','Nc6'])
    expect(undoMove(game)?.san).toBe('Nc6')
    expect(game.history()).toEqual(['e4','e5','Nf3'])
    expect(game.history({verbose:true})).toHaveLength(3)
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
  it('detecta afogamento',()=>{
    const game=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
    expect(game.isStalemate()).toBe(true)
    expect(gameStatus(game)).toContain('afogamento')
  })
  it('detecta promoção',()=>{
    const game=new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1')
    expect(game.move({from:'a7',to:'a8',promotion:'n'}).promotion).toBe('n')
  })
  it('detecta roque e en passant',()=>{
    const castle=new Chess();['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O'].forEach(m=>castle.move(m))
    expect(castle.history()).toContain('O-O')
    const ep=new Chess();['e4','a6','e5','d5','exd6'].forEach(m=>ep.move(m))
    expect(ep.history().at(-1)).toBe('exd6')
  })
  it('detecta repetição tripla',()=>{
    const game=new Chess()
    ;['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'].forEach(m=>game.move(m))
    expect(game.isThreefoldRepetition()).toBe(true)
    expect(gameStatus(game)).toContain('repetição')
  })

  it('distingue xeque, mate, afogamento e material insuficiente',()=>{
    const check=new Chess('7k/8/6K1/8/8/8/8/7R b - - 0 1')
    expect(check.isCheck()).toBe(true)
    expect(gameStatus(check)).toBe('Xeque!')
    const mate=new Chess('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1')
    expect(gameStatus(mate)).toContain('Xeque-mate')
    const draw=new Chess('7k/8/6K1/8/8/8/8/8 w - - 0 1')
    expect(draw.isInsufficientMaterial()).toBe(true)
    expect(gameStatus(draw)).toContain('material insuficiente')
  })
  it('preserva FEN e SAN após sequência com captura',()=>{
    const game=new Chess()
    ;['e4','d5','exd5','Qxd5'].forEach(m=>game.move(m))
    const restored=importPgn(exportPgn(game))
    expect(restored.history()).toEqual(['e4','d5','exd5','Qxd5'])
    expect(importFen(game.fen()).fen()).toBe(game.fen())
  })
  it('rejeita FEN e PGN estruturalmente inválidos',()=>{
    expect(()=>importFen('not a fen')).toThrow()
    expect(()=>importPgn('[Event "broken"]\n\n1. e4 e5 2. this-is-not-a-move')).toThrow()
  })

  it('recusa entradas muito grandes',()=>{
    expect(()=>importPgn('x'.repeat(100001))).toThrow()
    expect(()=>importFen('x'.repeat(201))).toThrow()
  })
})