import { Chess, type Square } from 'chess.js'
import { flipPlacement } from '@scoriiu/fenshot'

export const STANDARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export type ReconstructionResult =
  | { kind: 'baseline'; fen: string; pgn: string; history: string[]; orientation: 'normal' | 'rotated' }
  | { kind: 'move'; fen: string; pgn: string; history: string[]; move: string; san: string; orientation: 'normal' | 'rotated' }
  | { kind: 'unchanged' }
  | { kind: 'ambiguous'; candidates: string[] }
  | { kind: 'desync'; reason: string }

const placementOf = (fen: string) => fen.split(/\s+/)[0]
const uciOf = (move: { from: string; to: string; promotion?: string }) => move.from + move.to + (move.promotion ?? '')

function assertRecognizedPlacement(placement: string) {
  if (!/^(?:[1-8KQRBNPkqrbnp]+\/){7}[1-8KQRBNPkqrbnp]+$/.test(placement)) {
    throw new Error('A leitura visual não produziu uma distribuição FEN válida.')
  }
  const rows = placement.split('/')
  if (rows.some(row => [...row].reduce((sum, char) => sum + (/^[1-8]$/.test(char) ? Number(char) : 1), 0) !== 8)) {
    throw new Error('A leitura visual não contém exatamente oito casas em cada fileira.')
  }
  const whiteKings = [...placement].filter(piece => piece === 'K').length
  const blackKings = [...placement].filter(piece => piece === 'k').length
  if (whiteKings !== 1 || blackKings !== 1) throw new Error('A posição precisa conter exatamente um rei de cada cor.')
  const whitePieces = [...placement].filter(piece => /[KQRBNP]/.test(piece)).length
  const blackPieces = [...placement].filter(piece => /[kqrbnp]/.test(piece)).length
  const whitePawns = [...placement].filter(piece => piece === 'P').length
  const blackPawns = [...placement].filter(piece => piece === 'p').length
  if (whitePieces > 16 || blackPieces > 16 || whitePawns > 8 || blackPawns > 8) {
    throw new Error('A posição excede a quantidade possível de peças ou peões.')
  }
  if (/[PK]\\d/.test(placement)) throw new Error('Peça inválida na posição reconhecida.')
  const expanded = rows.map(row => row.replace(/[1-8]/g, n => '.'.repeat(Number(n))))
  if (expanded.some(row => row[0] === 'P' || row[0] === 'p' || row[7] === 'P' || row[7] === 'p')) {
    throw new Error('Um peão foi reconhecido na primeira ou na oitava fileira.')
  }
  let valid = false
  for (const turn of ['w', 'b'] as const) {
    try { new Chess(`${placement} ${turn} - - 0 1`); valid = true; break } catch { /* test the other side to move */ }
  }
  if (!valid) throw new Error('A distribuição reconhecida não representa uma posição legal de xadrez.')
}

export class BoardReconstructor {
  private readonly game: Chess
  private initialized = false

  constructor(seed: { fen?: string; pgn?: string }) {
    this.game = new Chess()
    if (seed.pgn?.trim()) {
      this.game.loadPgn(seed.pgn)
    } else {
      const seedFen = seed.fen?.trim() || STANDARD_START_FEN
      this.game.load(seedFen)
      if (seedFen !== STANDARD_START_FEN) {
        this.game.setHeader('SetUp', '1')
        this.game.setHeader('FEN', seedFen)
      }
    }
  }

  get currentFen() { return this.game.fen() }
  get currentPgn() { return this.game.pgn() }
  get history() { return this.game.history() }

  accept(visualPlacement: string): ReconstructionResult {
    try { assertRecognizedPlacement(visualPlacement) } catch (error) {
      return { kind: 'desync', reason: error instanceof Error ? error.message : 'Posição visual inválida.' }
    }

    const currentPlacement = placementOf(this.game.fen())
    const orientations = [
      { placement: visualPlacement, orientation: 'normal' as const },
      { placement: flipPlacement(visualPlacement), orientation: 'rotated' as const },
    ].filter((candidate, index, all) => all.findIndex(item => item.placement === candidate.placement) === index)

    if (!this.initialized) {
      const matches = orientations.filter(candidate => candidate.placement === currentPlacement)
      if (matches.length !== 1) {
        return { kind: 'desync', reason: 'A primeira captura não corresponde à posição-base. Informe o FEN/PGN correto antes de iniciar.' }
      }
      this.initialized = true
      return { kind: 'baseline', fen: this.game.fen(), pgn: this.game.pgn(), history: this.game.history(), orientation: matches[0].orientation }
    }

    if (orientations.some(candidate => candidate.placement === currentPlacement)) return { kind: 'unchanged' }

    const matches: Array<{ move: string; san: string; orientation: 'normal' | 'rotated' }> = []
    for (const candidate of orientations) {
      for (const move of this.game.moves({ verbose: true })) {
        const probe = new Chess(this.game.fen())
        try {
          probe.move({ from: move.from as Square, to: move.to as Square, promotion: move.promotion })
        } catch { continue }
        if (placementOf(probe.fen()) === candidate.placement) {
          matches.push({ move: uciOf(move), san: move.san, orientation: candidate.orientation })
        }
      }
    }

    const unique = matches.filter((candidate, index, all) => all.findIndex(item => item.move === candidate.move && item.orientation === candidate.orientation) === index)
    if (unique.length > 1) return { kind: 'ambiguous', candidates: unique.map(item => item.move) }
    if (unique.length === 0) {
      return { kind: 'desync', reason: 'A posição detectada não corresponde a nenhum lance legal da posição atual. Nenhuma jogada foi aplicada.' }
    }

    const selected = unique[0]
    const move = this.game.move({ from: selected.move.slice(0, 2) as Square, to: selected.move.slice(2, 4) as Square, promotion: selected.move[4] })
    if (!move) return { kind: 'desync', reason: 'O lance deixou de ser legal durante a reconstrução.' }
    return { kind: 'move', fen: this.game.fen(), pgn: this.game.pgn(), history: this.game.history(), move: selected.move, san: move.san, orientation: selected.orientation }
  }
}
