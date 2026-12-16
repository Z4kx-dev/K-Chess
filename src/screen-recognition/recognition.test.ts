import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { advancePosition, advancePositionFromEvidence, BoardPieceRecognizer, TemporalBoardConsensus, boardSignature, boardToFenPlacement, createSeedGame, locateBoard, refineBoardRect, type CellCode } from './recognition'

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
  it('recognizes the black reply after a white move and advances the turn back to white', () => {
    const game = new Chess()
    game.move('e4')
    const afterBlack = new Chess()
    afterBlack.move('e4')
    afterBlack.move('e5')
    const board = afterBlack.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const result = advancePosition(game, board)
    expect(result.status).toBe('advanced')
    expect(result.move).toBe('e5')
    expect(result.game.turn()).toBe('w')
    expect(result.game.history()).toEqual(['e4', 'e5'])
  })

  it.each([
    ['castling', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O'],
    ['en passant', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6'],
    ['promotion', '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a8=Q'],
    ['capture', '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'exd5'],
  ])('reconstructs a legal %s from visual board evidence', (_name, fen, san) => {
    const game = new Chess(fen)
    const expected = new Chess(fen)
    expected.move(san)
    const board = expected.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const result = advancePosition(game, board, 2)
    expect(result.status).toBe('advanced')
    expect(result.game.fen()).toBe(expected.fen())
    expect(result.game.history()).toEqual(expected.history())
  })

  it('recognizes a black-to-move position without assuming white starts', () => {
    const game = new Chess('7k/8/8/8/8/8/4p3/K7 b - - 0 1')
    const expected = new Chess(game.fen())
    expected.move('e1=Q')
    const board = expected.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const result = advancePosition(game, board, 1)
    expect(result.status).toBe('advanced')
    expect(result.game.turn()).toBe('w')
    expect(result.game.history()).toEqual(expected.history())
  })

  it('refuses to invent a four-ply move order from a single final board', () => {
    const game = new Chess()
    const target = new Chess()
    target.move('e4')
    target.move('e5')
    target.move('Nf3')
    target.move('Nc6')
    const board = target.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const result = advancePosition(game, board, 4)
    expect(result.status).toBe('ambiguous')
    expect(result.game.history()).toEqual([])
  })

  it('preserves the complete PGN history across successive recognized frames', () => {
    const game = new Chess()
    const afterWhite = new Chess()
    afterWhite.move('e4')
    const firstBoard = afterWhite.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const first = advancePosition(game, firstBoard)
    expect(first.status).toBe('advanced')
    const afterBlack = new Chess()
    afterBlack.move('e4')
    afterBlack.move('e5')
    const secondBoard = afterBlack.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const second = advancePosition(first.game, secondBoard)
    expect(second.status).toBe('advanced')
    expect(second.game.history()).toEqual(['e4', 'e5'])
    expect(second.game.pgn()).toContain('1. e4 e5')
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
  it('uses low-confidence squares as wildcards and still identifies a unique legal move', () => {
    const game=new Chess()
    const after=new Chess()
    after.move('e4')
    const board=after.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    // The destination square is visually uncertain during a piece animation.
    board[4 * 8 + 4] = null
    const result=advancePosition(game,board,2,[4 * 8 + 4])
    expect(result.status).toBe('advanced')
    expect(result.game.fen()).toBe(after.fen())
  })
  it('does not guess when too many squares are visually uncertain', () => {
    const game=new Chess()
    const board=game.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(advancePosition(game,board,2,Array.from({length:11},(_,index)=>index)).status).toBe('ambiguous')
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
    expect(Math.abs((found?.x ?? 0) - originX)).toBeLessThan(4)
    expect(Math.abs((found?.y ?? 0) - originY)).toBeLessThan(4)
    expect(Math.abs((found?.size ?? 0) - boardSize)).toBeLessThan(4)
  })

  it('refines a rough manual rectangle to the exact 8x8 grid', () => {
    const image = { width: 320, height: 320, data: new Uint8ClampedArray(320 * 320 * 4) } as ImageData
    for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) {
      const offset = (y * 320 + x) * 4
      image.data[offset] = 25; image.data[offset + 1] = 25; image.data[offset + 2] = 25; image.data[offset + 3] = 255
    }
    const originX = 64, originY = 64, boardSize = 192, cell = boardSize / 8
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const value = (row + col) % 2 === 0 ? 225 : 65
      for (let y = Math.floor(originY + row * cell); y < originY + (row + 1) * cell; y++) for (let x = Math.floor(originX + col * cell); x < originX + (col + 1) * cell; x++) {
        const offset = (y * 320 + x) * 4
        image.data[offset] = value; image.data[offset + 1] = value; image.data[offset + 2] = value; image.data[offset + 3] = 255
      }
    }
    const aligned = refineBoardRect(image, { x: 72, y: 70, size: 180 })
    expect(Math.abs(aligned.x - originX)).toBeLessThan(4)
    expect(Math.abs(aligned.y - originY)).toBeLessThan(4)
    expect(Math.abs(aligned.size - boardSize)).toBeLessThan(4)
  })

  it('calibrates and recognizes all pieces from a FEN-matched synthetic board', () => {
    const image = { width: 256, height: 256, data: new Uint8ClampedArray(256 * 256 * 4) } as ImageData
    const game = new Chess()
    const masks: Record<string, string[]> = {
      p: ['000000','001100','011110','011110','001100','000000'],
      n: ['100000','110000','101000','100100','100010','111111'],
      b: ['000001','000010','000100','001000','010000','100000'],
      r: ['111111','100001','100001','100001','100001','111111'],
      q: ['001100','001100','111111','001100','001100','000000'],
      k: ['100001','010010','001100','111111','001100','010010'],
    }
    const board = game.board()
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const light = (row + col) % 2 === 0
      const background = light ? 225 : 65
      const piece = board[row][col]
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const offset = ((row * 32 + y) * 256 + col * 32 + x) * 4
        image.data[offset] = background; image.data[offset + 1] = background; image.data[offset + 2] = background; image.data[offset + 3] = 255
      }
      if (!piece) continue
      const mask = masks[piece.type]
      const value = piece.color === 'w' ? 250 : 5
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
        if (mask[y][x] !== '1') continue
        for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
          const px = col * 32 + 7 + x * 3 + dx
          const py = row * 32 + 7 + y * 3 + dy
          const offset = (py * 256 + px) * 4
          image.data[offset] = value; image.data[offset + 1] = value; image.data[offset + 2] = value; image.data[offset + 3] = 255
        }
      }
    }
    const recognizer = new BoardPieceRecognizer()
    recognizer.calibrateFromFen(image, { x: 0, y: 0, size: 256 }, game.fen())
    const result = recognizer.recognize(image, { x: 0, y: 0, size: 256 })
    const expected = game.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    expect(result.uncertain).toHaveLength(0)
    expect(result.evidence).toHaveLength(64)
    for (const square of result.evidence ?? []) expect(Object.values(square).reduce((sum, value) => sum + (value ?? 0), 0)).toBeCloseTo(1, 5)
    expect(boardSignature(result.board)).toBe(boardSignature(expected))
  })

  it('requires temporal agreement before accepting a board observation', () => {
    const game = new Chess()
    const initial = game.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const after = new Chess()
    after.move('e4')
    const moved = after.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const consensus = new TemporalBoardConsensus(5, 3)
    const frame = (board: CellCode[]) => ({ board, confidence: 1, uncertain: [] })
    expect(consensus.push(frame(initial))).toBeNull()
    expect(consensus.push(frame(moved))).toBeNull()
    const transition = consensus.push(frame(moved))
    expect(transition).not.toBeNull()
    expect(transition!.uncertain.length).toBeGreaterThan(0)
    const stable = consensus.push(frame(moved))
    expect(stable).not.toBeNull()
    expect(boardSignature(stable!.board)).toBe(boardSignature(moved))
    expect(stable!.uncertain).toHaveLength(0)
  })

  it('does not let a single animation frame override a stable position', () => {
    const game = new Chess()
    const initial = game.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const after = new Chess()
    after.move('e4')
    const moved = after.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const consensus = new TemporalBoardConsensus(5, 3)
    const frame = (board: CellCode[]) => ({ board, confidence: 1, uncertain: [] })
    consensus.push(frame(initial))
    consensus.push(frame(initial))
    const transient = consensus.push(frame(moved))
    expect(boardSignature(transient!.board)).toBe(boardSignature(initial))
  })


  it('decodes a move from probabilistic square evidence rather than brittle exact labels', () => {
    const game = new Chess()
    const expected = new Chess()
    expected.move('e4')
    const target = expected.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const evidence = target.map(code => code
      ? { [code]: 0.985, empty: 0.005 }
      : { empty: 0.985, P: 0.005, p: 0.005 }) as import('./recognition').SquareEvidence[]
    const result = advancePositionFromEvidence(game, evidence)
    expect(result.status).toBe('advanced')
    expect(result.move).toBe('e4')
    expect(result.game.fen()).toBe(expected.fen())
    expect(result.game.history()).toEqual(['e4'])
  })

  it('uses the actual side to move when probabilistically decoding black replies', () => {
    const game = new Chess()
    game.move('e4')
    const expected = new Chess(game.fen())
    expected.move('e5')
    const target = expected.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const evidence = target.map(code => code ? { [code]: 0.99, empty: 0.002 } : { empty: 0.99, P: 0.002, p: 0.002 }) as import('./recognition').SquareEvidence[]
    const result = advancePositionFromEvidence(game, evidence)
    expect(result.status).toBe('advanced')
    expect(result.move).toBe('e5')
    expect(result.game.turn()).toBe('w')
    expect(result.game.history()).toEqual(['e4', 'e5'])
  })

  it('does not mutate game history when probabilistic evidence is ambiguous', () => {
    const game = new Chess()
    const target = game.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
    const evidence = target.map(code => code ? { [code]: 0.5, empty: 0.5 } : { empty: 0.5, P: 0.5 }) as import('./recognition').SquareEvidence[]
    const result = advancePositionFromEvidence(game, evidence)
    expect(result.status).toBe('unchanged')
    expect(result.game.history()).toEqual([])
  })
\n  it('does not treat a repeated board as a new move', () => {
    const game=new Chess()
    const board=game.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    expect(advancePosition(game,board).status).toBe('unchanged')
    expect(boardSignature(board)).toHaveLength(64)
  })
})
