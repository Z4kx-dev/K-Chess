import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { advancePosition, boardSignature, boardToFenPlacement, createSeedGame, type CellCode } from './recognition'

describe('screen recognition position model', () => {
  it('starts from a legal standard chess position', () => {
    const game=createSeedGame()
    expect(game.fen()).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  })
  it('serializes a recognized board into FEN placement', () => {
    const game=new Chess()
    const board=game.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(boardToFenPlacement(board)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')
  })
  it('tracks a single legal move from successive frames', () => {
    const game=new Chess()
    const after=new Chess()
    after.move('e4')
    const board=after.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    const result=advancePosition(game,board)
    expect(result.status).toBe('advanced')
    expect(result.game.fen()).toBe(after.fen())
  })
  it('reconstructs two legal plies when two moves occur between sampled frames', () => {
    const game=new Chess()
    const after=new Chess()
    after.move('e4'); after.move('e5')
    const board=after.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    const result=advancePosition(game,board)
    expect(result.status).toBe('advanced')
    expect(result.game.fen()).toBe(after.fen())
  })
  it('refuses to guess when a frame jumps beyond the supported inference window', () => {
    const game=new Chess()
    const later=new Chess()
    later.move('e4'); later.move('e5'); later.move('Nf3')
    const board=later.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(advancePosition(game,board).status).toBe('ambiguous')
  })
  it('does not treat a repeated board as a new move', () => {
    const game=new Chess()
    const board=game.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(advancePosition(game,board).status).toBe('unchanged')
    expect(boardSignature(board)).toHaveLength(64)
  })
})
