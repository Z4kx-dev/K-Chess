import { Chess } from 'chess.js'
import type { EngineLine, UciEngine } from '../engine/uci'

type InfoLine = Extract<EngineLine, { type: 'info' }>
type AnalysisPosition = { fen: string; san: string; color: 'w' | 'b'; ply: number }

export function buildAnalysisPositions(pgn: string, currentFen: string): AnalysisPosition[] {
  if (pgn.length > 100_000) throw new Error('O PGN excede o limite de 100 KB.')
  const game = new Chess()
  if (pgn.trim()) game.loadPgn(pgn, { strict: false })
  const moves = game.history({ verbose: true })
  const startFen = moves[0]?.before ?? (pgn.trim() ? game.fen() : currentFen)
  if (!startFen) throw new Error('Informe uma posição FEN ou uma partida PGN.')
  new Chess(startFen)
  return [{ fen: startFen, san: 'Início', color: 'w', ply: 0 }, ...moves.map((move, index) => ({ fen: move.after, san: move.san, color: move.color, ply: index + 1 }))]
}

export function mergeMultiPvLines(current: InfoLine[], line: InfoLine): InfoLine[] {
  return [...current.filter(item => item.multipv !== line.multipv), line].sort((a, b) => a.multipv - b.multipv)
}

export function scoreForAnalysis(result: InfoLine | null, fen: string): number | null {
  if (!result) return null
  if (result.score !== null) return result.score
  if (result.mate === null) return null
  if (result.mate !== 0) return Math.sign(result.mate) * (100 - Math.min(Math.abs(result.mate), 99) * 0.01)
  const terminal = new Chess(fen)
  if (!terminal.isCheckmate()) return 0
  return terminal.turn() === 'b' ? 100 : -100
}

export function evaluatePosition(engine: UciEngine, fen: string, depth: number, onInfo: (line: InfoLine) => void, registerCancel: (cancel: (() => void) | null) => void) {
  return new Promise<InfoLine | null>((resolve, reject) => {
    let latest: InfoLine | null = null
    let settled = false
    let unsubscribe = () => {}
    const finish = (result: InfoLine | null, error?: Error) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      unsubscribe()
      registerCancel(null)
      if (error) reject(error)
      else resolve(result)
    }
    const timeout = window.setTimeout(() => finish(null, new Error('A análise excedeu 60 segundos.')), 60000)
    unsubscribe = engine.onLine(line => {
      if (line.type === 'info') {
        if (line.multipv === 1) latest = line
        onInfo(line)
      }
      if (line.type === 'bestmove') finish(latest)
      if (line.type === 'error') finish(null, new Error(line.message))
    })
    registerCancel(() => finish(null))
    try { engine.analyze(fen, { mode: 'depth', depth }) }
    catch (error) { finish(null, error instanceof Error ? error : new Error('Falha ao iniciar análise.')) }
  })
}

export type PvPreviewMove = { uci: string; san: string; fen: string }

export function previewPrincipalVariation(fen: string, pv: string[]): PvPreviewMove[] {
  let game: Chess
  try { game = new Chess(fen) } catch { return [] }
  const result: PvPreviewMove[] = []
  for (const uci of pv) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) break
    try {
      const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      if (!move) break
      result.push({ uci, san: move.san, fen: game.fen() })
    } catch { break }
  }
  return result
}
