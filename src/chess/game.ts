import { Chess, type Square } from 'chess.js'

export function createGame(fen?: string) {
  const game = new Chess()
  if (fen) game.load(fen)
  return game
}

export function playMove(game: Chess, from: Square, to: Square, promotion = 'q') {
  return game.move({ from, to, promotion })
}

export function undoMove(game: Chess) {
  return game.undo()
}

export function gameStatus(game: Chess): string {
  if (game.isCheckmate()) return 'Xeque-mate. ' + (game.turn() === 'w' ? 'Pretas' : 'Brancas') + ' vencem.'
  if (game.isStalemate()) return 'Empate por afogamento.'
  if (game.isThreefoldRepetition()) return 'Empate por repetição.'
  if (game.isInsufficientMaterial()) return 'Empate por material insuficiente.'
  if (game.isDraw()) return 'Partida empatada.'
  return game.isCheck() ? 'Xeque!' : 'Vez das ' + (game.turn() === 'w' ? 'brancas' : 'pretas') + '.'
}

export function exportFen(game: Chess) { return game.fen() }
export function exportPgn(game: Chess) { return game.pgn({ maxWidth: 80, newline: '\n' }) }
export function importPgn(pgn: string) {
  if (pgn.length > 100_000) throw new Error('O PGN excede o limite de 100 KB.')
  const game = new Chess()
  game.loadPgn(pgn, { strict: false })
  return game
}
export function importFen(fen: string) {
  if (fen.length > 200) throw new Error('FEN muito longo.')
  return new Chess(fen)
}