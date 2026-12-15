import { useEffect, useRef, useState } from 'react'
import { BarChart3, LoaderCircle, Play, Square } from 'lucide-react'
import { UciEngine, type EngineLine } from './uci'
import { buildAnalysisPositions, evaluatePosition, scoreForAnalysis } from '../analysis/analysis-utils'
import { classifyMove, type MoveGrade } from '../analysis/classify'

type ReviewedMove = { ply: number; san: string; color: 'w' | 'b'; score: number | null; grade: MoveGrade; loss: number | null }
type PlayerSummary = { moves: number; blunders: number; errors: number; inaccuracies: number; averageLoss: number | null; estimatedIndex: number | null }

export function summarizePostGame(moves: ReviewedMove[]) {
  const summarize = (color: 'w' | 'b'): PlayerSummary => {
    const own = moves.filter(move => move.ply > 0 && move.color === color)
    const evaluated = own.filter(move => move.loss !== null)
    const averageLoss = evaluated.length ? evaluated.reduce((sum, move) => sum + (move.loss ?? 0), 0) / evaluated.length : null
    return {
      moves: own.length,
      blunders: own.filter(move => move.grade === 'Blunder').length,
      errors: own.filter(move => move.grade === 'Erro').length,
      inaccuracies: own.filter(move => move.grade === 'Imprecisão').length,
      averageLoss,
      estimatedIndex: averageLoss === null ? null : Math.max(0, Math.min(100, Math.round(100 - averageLoss * 18))),
    }
  }
  return { white: summarize('w'), black: summarize('b'), totalMoves: moves.filter(move => move.ply > 0).length }
}

function labelResult(result: string) {
  if (result === '1-0') return 'Vitória das brancas'
  if (result === '0-1') return 'Vitória das pretas'
  if (result === '1/2-1/2') return 'Empate'
  return 'Resultado não definido'
}

export default function PostGameReport({ pgn, result, humanColor }: { pgn: string; result: string; humanColor: 'w' | 'b' }) {
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [moves, setMoves] = useState<ReviewedMove[]>([])
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)
  const engineRef = useRef<UciEngine | null>(null)
  const cancelRef = useRef(false)
  const cancelEvaluationRef = useRef<(() => void) | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cancelRef.current = true
      cancelEvaluationRef.current?.()
      engineRef.current?.stop()
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  const cancel = () => {
    cancelRef.current = true
    cancelEvaluationRef.current?.()
    engineRef.current?.stop()
    engineRef.current?.dispose()
    engineRef.current = null
    setRunning(false)
  }

  const generate = async () => {
    if (running) return
    setError('')
    setMoves([])
    setProgress(0)
    setComplete(false)
    cancelRef.current = false
    setRunning(true)
    let engine: UciEngine | null = null
    try {
      const positions = buildAnalysisPositions(pgn, '')
      if (positions.length < 2) throw new Error('A partida não contém lances para avaliar.')
      if (positions.length > 81) throw new Error('O relatório aceita até 80 meios-lances por partida.')
      engine = new UciEngine()
      engineRef.current = engine
      await engine.initialize()
      if (cancelRef.current) return
      await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv: 1, threads: 1 })
      const reviewed: ReviewedMove[] = []
      let previous: number | null = null
      for (let index = 0; index < positions.length; index++) {
        if (cancelRef.current) return
        const position = positions[index]
        const evaluation = await evaluatePosition(engine, position.fen, 8, () => {}, cancel => { cancelEvaluationRef.current = cancel })
        if (cancelRef.current) return
        const score = scoreForAnalysis(evaluation, position.fen)
        const grade = index === 0 ? { grade: 'Sem avaliação' as MoveGrade, loss: null } : classifyMove(previous, score, position.color)
        reviewed.push({ ply: position.ply, san: position.san, color: position.color, score, grade: grade.grade, loss: grade.loss })
        previous = score
        setMoves([...reviewed])
        setProgress(Math.round(((index + 1) / positions.length) * 100))
      }
      setComplete(true)
    } catch (reason) {
      if (!cancelRef.current) setError(reason instanceof Error ? reason.message : 'Não foi possível gerar o relatório.')
    } finally {
      engine?.dispose()
      if (engineRef.current === engine) engineRef.current = null
      cancelEvaluationRef.current = null
      if (mountedRef.current) setRunning(false)
    }
  }

  const summary = summarizePostGame(moves)
  const player = humanColor === 'w' ? summary.white : summary.black
  const opponent = humanColor === 'w' ? summary.black : summary.white
  const playerLabel = humanColor === 'w' ? 'Você · Brancas' : 'Você · Pretas'
  const opponentLabel = humanColor === 'w' ? 'Stockfish · Pretas' : 'Stockfish · Brancas'

  return <section className="postgame-report" aria-labelledby="postgame-title">
    <div className="postgame-heading"><div><span className="engine-kicker"><BarChart3 size={14}/> REVISÃO PÓS-PARTIDA</span><h3 id="postgame-title">Relatório contra Stockfish</h3></div><span className="postgame-result">{labelResult(result)}</span></div>
    <p>Revise os lances com uma nova análise Stockfish 20dev. O cálculo roda no dispositivo e pode ser cancelado.</p>
    {!complete && <div className="postgame-actions">{!running ? <button className="gold-button" onClick={generate} disabled={!pgn.trim()}><Play size={14}/> Gerar relatório</button> : <button className="engine-stop" onClick={cancel}><Square size={13}/> Cancelar relatório</button>}{running && <div className="postgame-progress"><span>Posições avaliadas</span><b>{progress}%</b><div><i style={{ width: progress + '%' }}/></div></div>}</div>}
    {error && <div className="engine-error" role="alert">{error}</div>}
    {complete && <>
      <div className="postgame-summary-grid">
        {[{ label: playerLabel, data: player }, { label: opponentLabel, data: opponent }].map(item => <article key={item.label}><b>{item.label}</b><strong>{item.data.estimatedIndex === null ? '—' : item.data.estimatedIndex + '/100'}</strong><small>Índice interno estimado · {item.data.moves} lances</small><div className="postgame-counts"><span>{item.data.blunders} blunders</span><span>{item.data.errors} erros</span><span>{item.data.inaccuracies} imprecisões</span></div><small>Perda média: {item.data.averageLoss === null ? '—' : item.data.averageLoss.toFixed(2) + peões'}</small></article>)}
      </div>
      <div className="postgame-moves"><b>Momentos críticos</b>{moves.filter(move => move.ply > 0 && ['Blunder', 'Erro', 'Imprecisão'].includes(move.grade)).map(move => <div key={move.ply}><span>{Math.ceil(move.ply / 2)}{move.color === 'w' ? '.' : '...'} {move.san}</span><b>{move.grade}</b><small>{move.loss?.toFixed(2)} peões perdidos</small></div>)}{moves.every(move => !['Blunder', 'Erro', 'Imprecisão'].includes(move.grade)) && <small>Nenhum erro grave detectado nesta profundidade.</small>}</div>
      <small className="postgame-footnote">O índice é uma estimativa interna calculada a partir da perda média de avaliação, não é accuracy oficial do Chess.com ou Lichess. Profundidade fixa 8, uma thread, até 80 meios-lances. A classificação pode variar com profundidade e versão da engine.</small>
      <button className="engine-secondary" onClick={generate}>Refazer relatório</button>
    </>}
  </section>
}
