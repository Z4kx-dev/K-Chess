import { Chess } from 'chess.js'
import type { EngineLine } from './uci'

export type MoveDifficulty = {
  level: 'obvious' | 'difficult' | 'complex'
  confidence: 'low' | 'medium' | 'high'
  depth: number
  scoreGap: number
  closeAlternatives: number
  legalMoves: number
  tacticalEvents: number
  explanation: string
}

type ScoredLine = Extract<EngineLine, { type: 'info' }> & { value: number }

function scoreValue(line: Extract<EngineLine, { type: 'info' }>) {
  if (line.mate !== null) return line.mate > 0 ? 10000 - Math.min(100, Math.abs(line.mate)) * 10 : -10000 + Math.min(100, Math.abs(line.mate)) * 10
  return line.score ?? 0
}

function inspectBestLine(fen: string, pv: string[]) {
  const game = new Chess(fen)
  let tacticalEvents = 0
  const first = pv[0]
  if (!first || !/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(first)) {
    return { legalMoves: game.moves().length, tacticalEvents }
  }
  try {
    for (const uci of pv.slice(0, 8)) {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(uci)) break
      const move = game.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4]?.toLowerCase(),
      })
      if (!move) break
      if (move.captured || move.promotion || game.isCheck()) tacticalEvents++
    }
  } catch {
    // A truncated or stale PV must not prevent the evaluation from being shown.
  }
  return { legalMoves: new Chess(fen).moves().length, tacticalEvents }
}

/** Estimates human difficulty from the separation of viable choices and concrete calculation, not raw branching. */
export function classifyMoveDifficulty(
  fen: string,
  input: Extract<EngineLine, { type: 'info' }>[],
): MoveDifficulty | null {
  const byDepth = new Map<number, ScoredLine[]>()
  for (const line of input) {
    if (!line.pv.length || line.score === null && line.mate === null) continue
    const group = byDepth.get(line.depth) ?? []
    group.push({ ...line, value: scoreValue(line) })
    byDepth.set(line.depth, group)
  }
  const usable = [...byDepth.entries()]
    .filter(([, group]) => group.length >= 2)
    .sort((a, b) => b[0] - a[0])[0]
  if (!usable) return null

  const [depth, candidates] = usable
  const ranked = candidates.sort((a, b) => a.multipv - b.multipv)
  const best = ranked[0]
  const second = ranked[1]
  const scoreGap = Math.max(0, best.value - second.value)
  const closeAlternatives = ranked.filter(line => best.value - line.value <= 0.35).length
  const { legalMoves, tacticalEvents } = inspectBestLine(fen, best.pv)
  const hasForcedMate = best.mate !== null && best.mate > 0 && (second.mate === null || second.mate < 0)
  let level: MoveDifficulty['level']

  // Several near-equal moves mean there is no uniquely hidden "best move" to discover.
  if (hasForcedMate || scoreGap >= 1.25 || legalMoves <= 2 || closeAlternatives >= 3) {
    level = 'obvious'
  } else if (
    depth >= 16 &&
    closeAlternatives <= 2 &&
    scoreGap >= 0.15 &&
    scoreGap < 0.9 &&
    tacticalEvents >= 2 &&
    legalMoves >= 8 &&
    legalMoves <= 30
  ) {
    level = 'complex'
  } else {
    level = 'difficult'
  }

  const confidence: MoveDifficulty['confidence'] =
    ranked.length >= 5 && depth >= 12 ? 'high' :
    ranked.length >= 3 && depth >= 8 ? 'medium' : 'low'
  const gapText = scoreGap >= 9.9 ? 'decisiva' : scoreGap.toFixed(2).replace('.', ',')
  const explanation = level === 'obvious'
    ? closeAlternatives >= 3
      ? `${closeAlternatives} opções apresentam avaliações muito próximas; não há um único lance difícil de descobrir.`
      : `O primeiro lance se destaca das alternativas (diferença de avaliação: ${gapText}).`
    : level === 'complex'
      ? `A melhor linha exige cálculo concreto: ${tacticalEvents} eventos táticos, diferença de ${gapText} e ${legalMoves} lances legais.`
      : `A diferença entre as duas melhores opções é ${gapText}; a posição exige comparação, mas não apresenta evidência suficiente de cálculo tático complexo.`

  return { level, confidence, depth, scoreGap, closeAlternatives, legalMoves, tacticalEvents, explanation }
}
