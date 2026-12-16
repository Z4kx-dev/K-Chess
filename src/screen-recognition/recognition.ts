import { Chess, type Square } from 'chess.js'

export type BoardRect = { x: number; y: number; size: number }
export type BoardVisualProfile = 'chesscom-neo-green' | 'lichess-wood-standard'

// Platform presets are detection hints, not hard-coded piece templates. The
// actual piece silhouettes are learned from the live board during FEN calibration.
const BOARD_PALETTES: Record<BoardVisualProfile, { light: [number,number,number]; dark: [number,number,number] }> = {
  'chesscom-neo-green': { light: [238,238,210], dark: [118,150,86] },
  'lichess-wood-standard': { light: [232,205,168], dark: [181,136,99] },
}
export type PieceCode = 'P'|'N'|'B'|'R'|'Q'|'K'|'p'|'n'|'b'|'r'|'q'|'k'
export type CellCode = PieceCode | null
export type SquareEvidence = Partial<Record<PieceCode | 'empty', number>>
export type RecognitionResult = { board: CellCode[]; confidence: number; uncertain: number[]; evidence?: SquareEvidence[] }
type Template = { code: PieceCode; parity: number; values: Float32Array; norm: number }

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const FILES = 'abcdefgh'
const PIECES: PieceCode[] = ['r','n','b','q','k','p','R','N','B','Q','K','P']

function squarePatch(image: ImageData, rect: BoardRect, row: number, col: number): Float32Array {
  const size = 24, result = new Float32Array(size * size)
  const x0 = rect.x + col * rect.size / 8
  const y0 = rect.y + row * rect.size / 8
  const cell = rect.size / 8
  const inset = cell * 0.18
  const span = cell - inset * 2
  const values: number[] = []
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = Math.min(image.width - 1, Math.max(0, Math.floor(x0 + inset + (x + .5) * span / size)))
    const py = Math.min(image.height - 1, Math.max(0, Math.floor(y0 + inset + (y + .5) * span / size)))
    const index = (py * image.width + px) * 4
    const [r,g,b] = [image.data[index],image.data[index+1],image.data[index+2]]
    values[y * size + x] = (r * .299 + g * .587 + b * .114) / 255
  }
  // Remove each square's average luminance so the same piece template tolerates
  // alternating light/dark squares and moderate display brightness differences.
  const mean = values.reduce((sum,value)=>sum+value,0) / values.length
  for (let i=0;i<values.length;i++) result[i] = values[i] - mean
  return result
}

function norm(values: Float32Array) {
  let total = 0
  for (const value of values) total += value * value
  return Math.sqrt(total)
}
function similarity(a: Float32Array, aNorm: number, b: Float32Array, bNorm: number) {
  let dot = 0
  for (let i=0;i<a.length;i++) dot += a[i] * b[i]
  if(aNorm===0||bNorm===0)return 0
  return dot / (aNorm * bNorm)
}
function indexToSquare(index: number, flipped: boolean): Square {
  const row = Math.floor(index / 8), col = index % 8
  const file = flipped ? 7-col : col
  const rank = flipped ? row+1 : 8-row
  return (FILES[file] + rank) as Square
}

function gridScore(image: ImageData, x: number, y: number, size: number, scale = 1, profile?: BoardVisualProfile) {
  const luminance=(workingX:number,workingY:number)=>{
    const px=Math.min(image.width-1,Math.max(0,Math.floor(workingX/scale)))
    const py=Math.min(image.height-1,Math.max(0,Math.floor(workingY/scale)))
    const offset=(py*image.width+px)*4
    return (image.data[offset]*.299+image.data[offset+1]*.587+image.data[offset+2]*.114)/255
  }
  const cell=size/8
  let even=0,odd=0,evenSq=0,oddSq=0,edge=0,edgeCount=0
  for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
    const cx=x+(col+.5)*cell,cy=y+(row+.5)*cell
    const value=[luminance(cx-cell*.24,cy-cell*.24),luminance(cx+cell*.24,cy-cell*.24),luminance(cx-cell*.24,cy+cell*.24),luminance(cx+cell*.24,cy+cell*.24)].reduce((a,b)=>a+b,0)/4
    if((row+col)%2===0){even+=value;evenSq+=value*value}else{odd+=value;oddSq+=value*value}
  }
  for(let boundary=1;boundary<8;boundary++) {
    const bx=x+boundary*cell,by=y+boundary*cell
    for(let sample=0;sample<8;sample++) {
      const offset=(sample+.5)*cell
      edge+=Math.abs(luminance(bx-1, y+offset)-luminance(bx+1,y+offset))
      edge+=Math.abs(luminance(x+offset,by-1)-luminance(x+offset,by+1))
      edgeCount+=2
    }
  }
  const evenMean=even/32,oddMean=odd/32
  let paletteScore = 0
  if (profile) {
    const palette = BOARD_PALETTES[profile]
    let error = 0
    for (let row=0;row<8;row++) for (let col=0;col<8;col++) {
      const cx=x+(col+.5)*cell, cy=y+(row+.5)*cell
      const rgb=[0,0,0]
      for (const [dx,dy] of [[-.08,-.08],[.08,-.08],[-.08,.08],[.08,.08]] as const) {
        const px=Math.min(image.width-1,Math.max(0,Math.floor((cx+dx*cell)/scale)))
        const py=Math.min(image.height-1,Math.max(0,Math.floor((cy+dy*cell)/scale)))
        const offset=(py*image.width+px)*4
        rgb[0]+=image.data[offset]/4;rgb[1]+=image.data[offset+1]/4;rgb[2]+=image.data[offset+2]/4
      }
      const expected=(row+col)%2===0?palette.light:palette.dark
      const distance=Math.sqrt((rgb[0]-expected[0])**2+(rgb[1]-expected[1])**2+(rgb[2]-expected[2])**2)/441.7
      error+=Math.min(1,distance)
    }
    // Keep palette as a gentle preference: themes, overlays and display tint vary.
    paletteScore = Math.max(-.12, .12 - error/64*.3)
  }
  const contrast=Math.abs(evenMean-oddMean)
  const variance=Math.sqrt(Math.max(0,evenSq/32-evenMean*evenMean))+Math.sqrt(Math.max(0,oddSq/32-oddMean*oddMean))
  const edgeAlignment=edge/Math.max(1,edgeCount)
  return {score:contrast-.2*variance+edgeAlignment*.9+paletteScore,contrast:Math.max(contrast,edgeAlignment)}
}

export function refineBoardRect(image: ImageData, rough: BoardRect, profile?: BoardVisualProfile): BoardRect {
  const step=3
  const originRange=rough.size*.035,sizeRange=rough.size*.035
  let best:{rect:BoardRect;score:number;contrast:number}|null=null
  const minSize=Math.max(80,Math.floor(rough.size-sizeRange)),maxSize=Math.ceil(rough.size+sizeRange)
  const minY=Math.max(0,Math.floor(rough.y-originRange)),maxY=Math.ceil(rough.y+originRange)
  const minX=Math.max(0,Math.floor(rough.x-originRange)),maxX=Math.ceil(rough.x+originRange)
  for(let size=minSize;size<=maxSize;size+=step) {
    for(let y=minY;y+size<=image.height&&y<=maxY;y+=step) {
      for(let x=minX;x+size<=image.width&&x<=maxX;x+=step) {
        const result=gridScore(image,x,y,size,1,profile)
        if(!best||result.score>best.score)best={rect:{x,y,size},score:result.score,contrast:result.contrast}
      }
    }
  }
  if(!best||best.contrast<.055||best.score<.02) return rough
  return best.rect
}

export function locateBoard(image: ImageData, profile?: BoardVisualProfile): BoardRect | null {
  // Coarse scan finds a neighborhood. A second, fine scan aligns the 8x8 grid;
  // the coarse position alone can be off by an entire square on large boards.
  const scale=Math.min(1,640/image.width,450/image.height)
  const width=Math.max(1,Math.floor(image.width*scale))
  const height=Math.max(1,Math.floor(image.height*scale))
  const minSize=Math.max(72,Math.floor(Math.min(width,height)*.2))
  const maxSize=Math.floor(Math.min(width,height)*.94)
  let best:{rect:BoardRect;score:number;contrast:number;sizeStep:number;positionStep:number}|null=null
  for(let size=minSize;size<=maxSize;size+=Math.max(4,Math.floor(size/16))) {
    const positionStep=Math.max(8,Math.floor(size/4))
    for(let y=0;y+size<=height;y+=positionStep) for(let x=0;x+size<=width;x+=positionStep) {
      const result=gridScore(image,x,y,size,scale,profile)
      if(!best||result.score>best.score)best={rect:{x,y,size},score:result.score,contrast:result.contrast,sizeStep:Math.max(4,Math.floor(size/16)),positionStep}
    }
  }
  if(!best||best.contrast<.075||best.score<.035)return null
  const coarse=best
  const fineStep=3
  let refined={...coarse,score:Number.NEGATIVE_INFINITY}
  const fineMinSize=Math.max(minSize,Math.floor(coarse.rect.size-coarse.sizeStep)),fineMaxSize=Math.min(maxSize,Math.ceil(coarse.rect.size+coarse.sizeStep))
  const fineMinX=Math.max(0,Math.floor(coarse.rect.x-coarse.positionStep)),fineMaxX=Math.min(width,Math.ceil(coarse.rect.x+coarse.positionStep))
  const fineMinY=Math.max(0,Math.floor(coarse.rect.y-coarse.positionStep)),fineMaxY=Math.min(height,coarse.rect.y+coarse.positionStep)
  for(let size=fineMinSize;size<=fineMaxSize;size+=fineStep) {
    for(let y=fineMinY;y+size<=height&&y<=fineMaxY;y+=fineStep) {
      for(let x=fineMinX;x+size<=width&&x<=fineMaxX;x+=fineStep) {
        const result=gridScore(image,x,y,size,scale,profile)
        if(result.score>refined.score)refined={...refined,rect:{x,y,size},score:result.score,contrast:result.contrast}
      }
    }
  }
  return {x:refined.rect.x/scale,y:refined.rect.y/scale,size:refined.rect.size/scale}
}
export function boardToFenPlacement(board: CellCode[]) {
  const ranks: string[] = []
  for (let row=0;row<8;row++) {
    let line='', empty=0
    for(let col=0;col<8;col++) {
      const piece=board[row*8+col]
      if (!piece) empty++
      else { if(empty) line+=empty; empty=0; line+=piece }
    }
    if(empty) line+=empty
    ranks.push(line)
  }
  return ranks.join('/')
}
export function boardSignature(board: CellCode[]) { return board.map(piece=>piece??'.').join('') }

export class BoardPieceRecognizer {
  private templates: Template[] = []
  private emptyEnergy: [number,number] = [0.03,0.03]
  get calibrated() { return this.templates.length > 0 }

  calibrateInitialPosition(image: ImageData, rect: BoardRect, flipped = false) {
    this.calibrateFromFen(image,rect,START,flipped)
  }

  calibrateFromFen(image: ImageData, rect: BoardRect, fen: string, flipped = false) {
    const position=new Chess(fen)
    const samples: Template[]=[]
    const emptySamples: [number[],number[]]=[[],[]]
    for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
      const square=indexToSquare(row*8+col,flipped)
      const piece=position.get(square)
      const code:PieceCode|null=piece?(piece.color==='w'?piece.type.toUpperCase():piece.type) as PieceCode:null
      const patch=squarePatch(image,rect,row,col)
      if(!code){emptySamples[(row+col)%2].push(norm(patch));continue}
      const patchNorm=norm(patch)
      if(patchNorm<0.055) throw new Error('A FEN-base não corresponde à imagem ou há peças encobertas. Confira a posição e a região selecionada.')
      samples.push({code,parity:(row+col)%2,values:patch,norm:patchNorm})
    }
    if(!samples.length) throw new Error('A FEN-base não contém peças reconhecíveis.')
    this.emptyEnergy=[0,1].map(parity=>{const values=emptySamples[parity].sort((a,b)=>a-b);const q90=values[Math.min(values.length-1,Math.floor(values.length*.9))]??0;return Math.max(.035,q90*1.2)}) as [number,number]
    this.templates=PIECES.flatMap(code=>[0,1].flatMap(parity=>{
      const sources=samples.filter(item=>item.code===code&&item.parity===parity)
      if(!sources.length)return []
      const values=new Float32Array(sources[0].values.length)
      for(const source of sources) for(let index=0;index<values.length;index++) values[index]+=source.values[index]/sources.length
      return [{code,parity,values,norm:norm(values)}]
    }))
    const verification=this.recognize(image,rect,flipped)
    const expected=position.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    const mismatches=verification.board.reduce((count,piece,index)=>count+(verification.uncertain.includes(index)||piece!==expected[index]?1:0),0)
    if(mismatches>6) {
      this.templates=[]
      throw new Error('A calibração visual não passou na verificação: '+mismatches+' casas foram lidas incorretamente. Ajuste o contorno, a orientação ou o FEN e calibre novamente.')
    }
  }

  recognize(image: ImageData, rect: BoardRect, flipped = false): RecognitionResult {
    if(!this.calibrated) throw new Error('Calibre o reconhecimento usando uma posição inicial padrão.')
    const board: CellCode[]=[]
    const uncertain:number[]=[]
    let totalConfidence=0
    const evidence: SquareEvidence[]=[]
    for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
      const patch=squarePatch(image,rect,row,col)
      const energy=norm(patch)
      const parity=(row+col)%2
      const candidates=this.templates.filter(template=>template.parity===parity)
      const ranked=(candidates.length?candidates:this.templates).map(template=>({code:template.code,score:similarity(patch,energy,template.values,template.norm)})).sort((a,b)=>b.score-a.score)
      const best=ranked[0]
      const margin=best.score-(ranked[1]?.score??-1)
      const emptyThreshold=this.emptyEnergy[(row+col)%2]
      // Preserve a probability distribution for legal-state decoding. A hard
      // class label throws away useful visual evidence when two piece sprites
      // look similar or a square is partly covered by an animation.
      const rawScores: Record<string, number> = { empty: energy < emptyThreshold ? 1.8 : energy < emptyThreshold * 1.25 ? 0.2 : -1.2 }
      for (const candidate of ranked) rawScores[candidate.code] = candidate.score * 10
      const maxScore = Math.max(...Object.values(rawScores))
      const weighted = Object.entries(rawScores).map(([code, score]) => [code, Math.exp((score - maxScore) / 1.4)] as const)
      const totalWeight = weighted.reduce((sum, entry) => sum + entry[1], 0)
      const probabilities: SquareEvidence = {}
      for (const [code, weight] of weighted) probabilities[code as keyof SquareEvidence] = weight / totalWeight
      evidence.push(probabilities)
      // Only call a square empty when it is below the calibrated background
      // envelope and does not resemble any known piece. Borderline cases stay
      // uncertain instead of silently deleting a piece from the board.
      if(energy<emptyThreshold&&(!best||best.score<.42)) { board.push(null); totalConfidence+=1; continue }
      const confidence=Math.max(0,Math.min(1,(best.score-.45)/.45))*Math.max(0,Math.min(1,margin/.08))
      if(!best||energy<emptyThreshold*1.25||best.score<0.58||margin<0.035) {
        board.push(null)
        uncertain.push(row*8+col)
      } else {
        board.push(best.code)
        totalConfidence+=confidence
      }
    }
    // Normalize the screenshot's orientation into chess.js canonical a8..h1 order.
    const canonical = flipped ? Array.from({length:64},(_,index)=>board[63-index]) : board
    const canonicalUncertain = flipped ? uncertain.map(index=>63-index) : uncertain
    const canonicalEvidence = flipped ? evidence.slice().reverse() : evidence
    return {board:canonical,confidence:totalConfidence/64,uncertain:canonicalUncertain,evidence:canonicalEvidence}
  }
}

/**
 * Temporal consensus suppresses transient piece-drag frames and animation
 * artifacts. A square is accepted only when the same observation appears in
 * a majority of recent frames; uncertain classifications never vote.
 */
export class TemporalBoardConsensus {
  private frames: RecognitionResult[] = []
  private stableBoard: CellCode[] | null = null

  constructor(private readonly windowSize = 5, private readonly requiredVotes = 3) {
    if (windowSize < 1 || requiredVotes < 1 || requiredVotes > windowSize) {
      throw new Error('Parâmetros inválidos para consenso temporal.')
    }
  }

  reset() {
    this.frames = []
    this.stableBoard = null
  }

  push(frame: RecognitionResult): RecognitionResult | null {
    if (frame.board.length !== 64) throw new Error('A observação precisa conter exatamente 64 casas.')
    this.frames.push(frame)
    if (this.frames.length > this.windowSize) this.frames.shift()
    const votesRequired = this.frames.length < this.requiredVotes ? 2 : this.requiredVotes
    const board: CellCode[] = []
    const uncertain: number[] = []
    let confidence = 0
    const evidence: SquareEvidence[] = []

    for (let square = 0; square < 64; square++) {
      const votes = new Map<string, { code: CellCode; count: number }>()
      const evidenceTotals: SquareEvidence = {}
      let evidenceCount = 0
      for (const sample of this.frames) {
        if (sample.uncertain.includes(square)) continue
        if (sample.evidence?.[square]) {
          evidenceCount++
          for (const [key, probability] of Object.entries(sample.evidence[square])) {
            const evidenceKey = key as keyof SquareEvidence
            evidenceTotals[evidenceKey] = (evidenceTotals[evidenceKey] ?? 0) + (probability ?? 0)
          }
        }
        const code = sample.board[square]
        const key = code ?? '_'
        const vote = votes.get(key) ?? { code, count: 0 }
        vote.count++
        votes.set(key, vote)
      }
      if (evidenceCount) {
        const averaged: SquareEvidence = {}
        for (const [key, value] of Object.entries(evidenceTotals)) averaged[key as keyof SquareEvidence] = value / evidenceCount
        evidence.push(averaged)
      } else evidence.push({})
      const ranked = [...votes.values()].sort((a, b) => b.count - a.count)
      const winner = ranked[0]
      const tied = Boolean(winner && ranked[1]?.count === winner.count)
      if (!winner || tied || winner.count < votesRequired) {
        // Keep the last confirmed value instead of replacing a moving piece
        // with an artificial empty square during drag/animation frames.
        board.push(this.stableBoard?.[square] ?? null)
        uncertain.push(square)
      } else {
        board.push(winner.code)
        confidence += winner.count / this.frames.length
      }
    }

    // Only commit a new stable board when every square has a sufficiently
    // supported observation. Uncertain squares retain their previous value.
    this.stableBoard = board.slice()
    if (this.frames.length < this.requiredVotes) return null
    return { board, confidence: confidence / 64, uncertain, evidence }
  }
}

/** Reconstruct moves by scoring legal candidate positions against per-square visual probabilities. */
export function advancePositionFromEvidence(game: Chess, evidence: SquareEvidence[], maxPlies = 2, minimumGain = 0.035, minimumMargin = 0.018) {
  if (evidence.length !== 64) throw new Error('A evidência visual precisa conter exatamente 64 casas.')
  const boardOf = (position: Chess) => position.board().flat().map(piece => piece ? piece.color === 'w' ? piece.type.toUpperCase() : piece.type : null) as CellCode[]
  const score = (position: Chess) => {
    const board = boardOf(position)
    let total = 0
    for (let index = 0; index < 64; index++) {
      const key = board[index] ?? 'empty'
      total += Math.log(Math.max(0.0001, evidence[index][key as keyof SquareEvidence] ?? 0.0001))
    }
    return total / 64
  }
  const baseline = score(game)
  const candidates: { position: Chess; moves: string[]; score: number }[] = []
  let frontier: { position: Chess; moves: string[] }[] = [{ position: new Chess(game.fen()), moves: [] }]
  const limit = Math.max(1, Math.min(2, maxPlies))
  for (let ply = 1; ply <= limit; ply++) {
    const next: typeof frontier = []
    for (const node of frontier) {
      for (const move of node.position.moves({ verbose: true })) {
        const position = new Chess(node.position.fen())
        position.move({ from: move.from, to: move.to, promotion: move.promotion })
        const moves = [...node.moves, move.san]
        candidates.push({ position, moves, score: score(position) })
        if (ply < limit) next.push({ position, moves })
      }
    }
    frontier = next
  }
  candidates.sort((a, b) => b.score - a.score)
  const best = candidates[0]
  if (!best || best.score - baseline < minimumGain) return { status: 'unchanged' as const, game }
  const second = candidates[1]
  if (second && (best.score - second.score < minimumMargin || best.position.fen() === second.position.fen())) return { status: 'ambiguous' as const, game }
  for (const san of best.moves) game.move(san)
  return { status: 'advanced' as const, game, move: best.moves.join(' '), plies: best.moves.length, sideToMove: game.turn(), visualScore: best.score, visualMargin: best.score - (second?.score ?? baseline) }
}

export function advancePosition(game: Chess, observed: CellCode[], maxPlies = 2, uncertainSquares: number[] = []) {
  // Both colors are handled by chess.js from the current FEN turn. The visual
  // recognizer supplies a board, while the legal game state decides whose move
  // can have produced it. This also recovers short bursts of missed frames.
  if (uncertainSquares.length > 10) return {status:'ambiguous' as const,game}
  const uncertain = new Set(uncertainSquares)
  const boardOf = (position: Chess) => position.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
  const mismatchCount = (position: Chess) => {
    const current=boardOf(position)
    let count=0
    for(let index=0;index<64;index++) if(!uncertain.has(index)&&current[index]!==observed[index]) count++
    return count
  }
  if(mismatchCount(game)===0) return {status:'unchanged' as const,game}
  const limit=Math.max(1,Math.min(4,maxPlies))
  let frontier: {position:Chess;moves:string[]}[]=[{position:new Chess(game.fen()),moves:[]}]
  for(let ply=1;ply<=limit;ply++) {
    const matches:{position:Chess;moves:string[]}[]=[]
    const next:{position:Chess;moves:string[]}[]=[]
    for(const node of frontier) {
      // A legal ply can alter at most four squares (castling). Prune branches
      // that cannot possibly reach the observed board in the remaining plies.
      if(mismatchCount(node.position)>4*(limit-ply+1)) continue
      for(const move of node.position.moves({verbose:true})) {
        const position=new Chess(node.position.fen())
        position.move({from:move.from,to:move.to,promotion:move.promotion})
        const sequence=[...node.moves,move.san]
        const mismatches=mismatchCount(position)
        if(mismatches===0) matches.push({position,moves:sequence})
        else if(ply<limit&&mismatches<=4*(limit-ply)) next.push({position,moves:sequence})
      }
    }
    if(matches.length===1) {
      // Apply the entire sequence to the original object, preserving PGN history
      // and allowing the next detected move to belong to the opposite color.
      const sequence=matches[0].moves
      for(const san of sequence) game.move(san)
      return {status:'advanced' as const,game,move:sequence.join(' '),plies:sequence.length,sideToMove:game.turn()}
    }
    if(matches.length>1) return {status:'ambiguous' as const,game}
    frontier=next
    if(!frontier.length) break
  }
  return {status:'ambiguous' as const,game}
}

export function createSeedGame(fen?: string) {
  return fen?.trim() ? new Chess(fen.trim()) : new Chess(START)
}
export function visualBoardToSquare(index:number,flipped:boolean) { return indexToSquare(index,flipped) }
export function isValidBoardRect(rect:BoardRect,image:ImageData) {
  return Number.isFinite(rect.x)&&Number.isFinite(rect.y)&&Number.isFinite(rect.size)&&rect.size>=80&&rect.x>=0&&rect.y>=0&&rect.x+rect.size<=image.width&&rect.y+rect.size<=image.height
}
