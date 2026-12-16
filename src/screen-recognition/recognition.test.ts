import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { advancePosition, boardSignature, boardToFenPlacement, createSeedGame, locateBoard, type CellCode } from './recognition'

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
  it('locates a high-contrast 8 by 8 board in a captured frame', () => {
    const image = { width: 320, height: 320, data: new Uint8ClampedArray(320 * 320 * 4) } as ImageData
    for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) {
      const offset = (y * 320 + x) * 4
      image.data[offset] = 28; image.data[offset + 1] = 32; image.data[offset + 2] = 40; image.data[offset + 3] = 255
    }
    const originX = 64, originY = 64, boardSize = 192, cell = boardSize / 8
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const value = (row + col) % 2 === 0 ? 225 : 65
      for (let y = Math.floor(originY + row * cell); y < originY + (row + 1) * cell; y++) {
        for (let x = Math.floor(originX + col * cell); x < originX + (col + 1) * cell; x++) {
          const offset = (y * 320 + x) * 4
          image.data[offset] = value; image.data[offset + 1] = value; image.data[offset + 2] = value; image.data[offset + 3] = 255
        }
      }
    }
    const found = locateBoard(image)
    expect(found).not.toBeNull()
    expect(Math.abs((found?.x ?? 0) - originX)).toBeLessThan(20)
    expect(Math.abs((found?.y ?? 0) - originY)).toBeLessThan(20)
    expect(Math.abs((found?.size ?? 0) - boardSize)).toBeLessThan(20)
  })

  it('does not treat a repeated board as a new move', () => {
    const game=new Chess()
    const board=game.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(advancePosition(game,board).status).toBe('unchanged')
    expect(boardSignature(board)).toHaveLength(64)
  })
})
