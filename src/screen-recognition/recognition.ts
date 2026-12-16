import { Chess, type Square } from 'chess.js'

export type BoardRect = { x: number; y: number; size: number }
export type PieceCode = 'P'|'N'|'B'|'R'|'Q'|'K'|'p'|'n'|'b'|'r'|'q'|'k'
export type CellCode = PieceCode | null
export type RecognitionResult = { board: CellCode[]; confidence: number; uncertain: number[] }
type Template = { code: PieceCode; values: Float32Array; norm: number }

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

export function locateBoard(image: ImageData): BoardRect | null {
  // Search on a bounded working resolution to keep the one-time scan responsive.
  const scale=Math.min(1,640/image.width,450/image.height)
  const width=Math.max(1,Math.floor(image.width*scale))
  const height=Math.max(1,Math.floor(image.height*scale))
  const minSize=Math.max(72,Math.floor(Math.min(width,height)*.2))
  const maxSize=Math.floor(Math.min(width,height)*.94)
  let best:{rect:BoardRect;score:number;contrast:number}|null=null
  const luminance=(x:number,y:number)=>{
    const px=Math.min(image.width-1,Math.max(0,Math.floor(x/scale)))
    const py=Math.min(image.height-1,Math.max(0,Math.floor(y/scale)))
    const offset=(py*image.width+px)*4
    return (image.data[offset]*.299+image.data[offset+1]*.587+image.data[offset+2]*.114)/255
  }
  for(let size=minSize;size<=maxSize;size+=Math.max(4,Math.floor(size/16))){
    const positionStep=Math.max(8,Math.floor(size/4))
    for(let y=0;y+size<=height;y+=positionStep) for(let x=0;x+size<=width;x+=positionStep){
      let evenSum=0,oddSum=0,evenSq=0,oddSq=0,evenCount=0,oddCount=0
      for(let row=0;row<8;row++) for(let col=0;col<8;col++){
        const cellX=x+col*size/8,cellY=y+row*size/8,cell=size/8
        const samples=[
          luminance(cellX+cell*.2,cellY+cell*.2),
          luminance(cellX+cell*.8,cellY+cell*.2),
          luminance(cellX+cell*.2,cellY+cell*.8),
          luminance(cellX+cell*.8,cellY+cell*.8),
        ]
        const value=samples.reduce((sum,item)=>sum+item,0)/4
        if((row+col)%2===0){evenSum+=value;evenSq+=value*value;evenCount++}
        else{oddSum+=value;oddSq+=value*value;oddCount++}
      }
      const evenMean=evenSum/evenCount,oddMean=oddSum/oddCount
      const contrast=Math.abs(evenMean-oddMean)
      const evenVariance=Math.max(0,evenSq/evenCount-evenMean*evenMean)
      const oddVariance=Math.max(0,oddSq/oddCount-oddMean*oddMean)
      const score=contrast-.35*(Math.sqrt(evenVariance)+Math.sqrt(oddVariance))
      if(!best||score>best.score)best={rect:{x,y,size},score,contrast}
    }
  }
  if(!best||best.contrast<.075||best.score<.035)return null
  return {x:best.rect.x/scale,y:best.rect.y/scale,size:best.rect.size/scale}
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
  private emptyEnergy = 0.03
  get calibrated() { return this.templates.length > 0 }

  calibrateInitialPosition(image: ImageData, rect: BoardRect, flipped = false) {
    this.calibrateFromFen(image,rect,START,flipped)
  }

  calibrateFromFen(image: ImageData, rect: BoardRect, fen: string, flipped = false) {
    const position=new Chess(fen)
    const samples: Template[]=[]
    const emptySamples: number[]=[]
    for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
      const square=indexToSquare(row*8+col,flipped)
      const piece=position.get(square)
      const code:PieceCode|null=piece?(piece.color==='w'?piece.type.toUpperCase():piece.type) as PieceCode:null
      const patch=squarePatch(image,rect,row,col)
      if(!code){emptySamples.push(norm(patch));continue}
      const patchNorm=norm(patch)
      if(patchNorm<0.055) throw new Error('A FEN-base não corresponde à imagem ou há peças encobertas. Confira a posição e a região selecionada.')
      samples.push({code,values:patch,norm:patchNorm})
    }
    if(!samples.length) throw new Error('A FEN-base não contém peças reconhecíveis.')
    this.emptyEnergy=emptySamples.reduce((sum,value)=>sum+value,0)/Math.max(1,emptySamples.length)
    this.templates=PIECES.flatMap(code=>{
      const sources=samples.filter(item=>item.code===code)
      if(!sources.length)return []
      const values=new Float32Array(sources[0].values.length)
      for(const source of sources) for(let index=0;index<values.length;index++) values[index]+=source.values[index]/sources.length
      return [{code,values,norm:norm(values)}]
    })
  }

  recognize(image: ImageData, rect: BoardRect, flipped = false): RecognitionResult {
    if(!this.calibrated) throw new Error('Calibre o reconhecimento usando uma posição inicial padrão.')
    const board: CellCode[]=[]
    const uncertain:number[]=[]
    let totalConfidence=0
    for(let row=0;row<8;row++) for(let col=0;col<8;col++) {
      const patch=squarePatch(image,rect,row,col)
      const energy=norm(patch)
      if(energy < Math.max(0.055,this.emptyEnergy*1.7)) { board.push(null); totalConfidence+=1; continue }
      const ranked=this.templates.map(template=>({code:template.code,score:similarity(patch,energy,template.values,template.norm)})).sort((a,b)=>b.score-a.score)
      const best=ranked[0]
      const margin=best.score-(ranked[1]?.score??-1)
      const confidence=Math.max(0,Math.min(1,(best.score-.45)/.45))*Math.max(0,Math.min(1,margin/.08))
      if(best.score < 0.58 || margin < 0.035) {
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
    return {board:canonical,confidence:totalConfidence/64,uncertain:canonicalUncertain}
  }
}

export function advancePosition(game: Chess, observed: CellCode[], maxPlies = 2, uncertainSquares: number[] = []) {
  // A few low-confidence squares are common during piece animation, cursor
  // overlap, or anti-aliased screenshots. Treat only those squares as wildcards
  // and let legal chess moves resolve them instead of rejecting the whole frame.
  if (uncertainSquares.length > 10) return {status:'ambiguous' as const,game}
  const uncertain = new Set(uncertainSquares)
  const matchesBoard = (position: Chess) => {
    const board=position.board().flat().map(piece=>piece?piece.color==='w'?piece.type.toUpperCase():piece.type:null) as CellCode[]
    for(let index=0;index<64;index++) {
      if(uncertain.has(index)) continue
      if(board[index]!==observed[index]) return false
    }
    return true
  }
  if(matchesBoard(game)) return {status:'unchanged' as const,game}
  const limit=Math.max(1,Math.min(2,maxPlies))
  let frontier: {position:Chess;moves:string[]}[]=[{position:new Chess(game.fen()),moves:[]}]
  for(let ply=1;ply<=limit;ply++) {
    const matches:{position:Chess;moves:string[]}[]=[]
    const next:{position:Chess;moves:string[]}[]=[]
    for(const node of frontier) {
      for(const move of node.position.moves({verbose:true})) {
        const position=new Chess(node.position.fen())
        position.move({from:move.from,to:move.to,promotion:move.promotion})
        const sequence=[...node.moves,move.san]
        if(matchesBoard(position)) matches.push({position,moves:sequence})
        else if(ply<limit) next.push({position,moves:sequence})
      }
    }
    if(matches.length===1) { const sequence=matches[0].moves; for(const san of sequence) game.move(san); return {status:'advanced' as const,game,move:sequence.join(' ')} }
    if(matches.length>1) return {status:'ambiguous' as const,game}
    frontier=next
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
