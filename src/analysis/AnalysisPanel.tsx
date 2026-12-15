import { useEffect, useRef, useState } from 'react'
import { Activity, Search, Square } from 'lucide-react'
import { Chess } from 'chess.js'
import { UciEngine, type EngineLine } from '../engine/uci'
import { classifyMove, scoreLabel, type MoveGrade } from './classify'

type Props = { currentFen: string; currentPgn: string }
type Point = { ply: number; san: string; color: 'w' | 'b'; score: number | null; mate: number | null; grade: MoveGrade; loss: number | null }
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

export default function AnalysisPanel({ currentFen, currentPgn }: Props) {
  const [pgn, setPgn] = useState(currentPgn)
  const [depth, setDepth] = useState(9)
  const [multiPv, setMultiPv] = useState(3)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [points, setPoints] = useState<Point[]>([])
  const [currentLines, setCurrentLines] = useState<Extract<EngineLine, { type: 'info' }>[]>([])
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')
  const engineRef = useRef<UciEngine | null>(null)
  const cancelRef = useRef(false)
  const cancelEvaluationRef = useRef<(() => void) | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => { setPgn(currentPgn) }, [currentPgn])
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

  const stop = () => {
    cancelRef.current = true
    cancelEvaluationRef.current?.()
    engineRef.current?.stop()
    engineRef.current?.dispose()
    engineRef.current = null
  }
  const runAnalysis = async () => {
    if (running) return
    setError(''); setSummary(''); setPoints([]); setCurrentLines([]); setProgress(0); cancelRef.current = false; setRunning(true)
    let engine: UciEngine | null = null
    try {
      const positions = buildAnalysisPositions(pgn, currentFen)
      if (positions.length > 81) throw new Error('Para manter o navegador responsivo, analise no máximo 80 lances (80 meios-lances) por execução.')
      engine = new UciEngine(); engineRef.current = engine
      await engine.initialize()
      if (cancelRef.current) return
      await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv, threads: 1 })
      const next: Point[] = []
      let previous: number | null = null
      for (let index = 0; index < positions.length; index++) {
        if (cancelRef.current) return
        const position = positions[index]
        setCurrentLines([])
        const result = await evaluatePosition(engine, position.fen, depth, line => {
          if (!cancelRef.current) setCurrentLines(previous => mergeMultiPvLines(previous, line))
        }, cancel => { cancelEvaluationRef.current = cancel })
        if (cancelRef.current) return
        const score = scoreForAnalysis(result, position.fen)
        const grade = index === 0 ? { grade: 'Sem avaliação' as MoveGrade, loss: null } : classifyMove(previous, score, position.color)
        next.push({ ...position, score, mate: result?.mate ?? null, grade: grade.grade, loss: grade.loss })
        previous = score
        setPoints([...next])
        setProgress(Math.round(((index + 1) / positions.length) * 100))
      }
      const classified = next.slice(1)
      const counts = classified.reduce<Record<string, number>>((acc, point) => { acc[point.grade] = (acc[point.grade] ?? 0) + 1; return acc }, {})
      setSummary(`${classified.length} lances avaliados · ${counts['Blunder'] ?? 0} blunders · ${counts['Erro'] ?? 0} erros · ${counts['Imprecisão'] ?? 0} imprecisões`)
    } catch (reason) {
      if (!cancelRef.current) setError(reason instanceof Error ? reason.message : 'Não foi possível analisar a partida.')
    } finally {
      engine?.dispose(); if (engineRef.current === engine) engineRef.current = null
      cancelEvaluationRef.current = null
      if (mountedRef.current) setRunning(false)
    }
  }

  const chartPoints = points.map((point, index) => {
    const value = point.mate !== null ? (point.score !== null && point.score > 0 ? 8 : -8) : Math.max(-8, Math.min(8, point.score ?? 0))
    return { x: points.length <= 1 ? 50 : 18 + (index / (points.length - 1)) * 464, y: 92 - ((value + 8) / 16) * 78, ...point }
  })
  const current = currentLines[0]
  return <section className="analysis-panel" aria-labelledby="analysis-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> ANÁLISE · FASE 3</span><h2 id="analysis-title">Revisão de partida e posição</h2></div><span className="analysis-count">{points.length ? `${points.length - 1} lances` : 'STOCKFISH'}</span></div>
    <p className="analysis-description">Cole um PGN para avaliar cada posição ou deixe o campo vazio para analisar a posição atual. A avaliação é exibida do ponto de vista das brancas; valores positivos favorecem as brancas.</p>
    <label className="analysis-input-label">Partida PGN <textarea value={pgn} onChange={event => setPgn(event.target.value)} placeholder="Cole aqui uma partida PGN. Vazio = analisar a posição atual." disabled={running}/></label>
    <div className="analysis-controls"><label>Profundidade <b>{depth}</b><input type="range" min="6" max="14" value={depth} onChange={event => setDepth(Number(event.target.value))} disabled={running}/></label><label>Linhas MultiPV<select value={multiPv} onChange={event=>setMultiPv(Number(event.target.value))} disabled={running}>{[1,2,3,4,5].map(value=><option key={value} value={value}>{value} linha(s)</option>)}</select></label>{!running ? <button className="gold-button" onClick={runAnalysis}><Search size={15}/> Analisar com Stockfish</button> : <button className="engine-stop" onClick={stop}><Square size={13}/> Cancelar análise</button>}</div>
    {running && <div className="analysis-progress"><div><span>Calculando posições</span><b>{progress}%</b></div><div className="analysis-progress-track"><span style={{ width: `${progress}%` }}/></div>{current && <small>Última avaliação: {scoreLabel(current.score, current.mate)} · profundidade {current.depth}</small>}</div>}
    {currentLines.length > 0 && <div className="analysis-pv-lines analysis-pv-results" aria-live="polite"><b>Linhas candidatas da última posição analisada</b>{currentLines.map(line=><span key={line.multipv}>PV {line.multipv}: <b>{scoreLabel(line.score,line.mate)}</b> · {line.pv.slice(0,7).join(' ')}</span>)}</div>}
    {error && <div className="engine-error" role="alert">{error}</div>}
    {summary && <p className="analysis-summary">{summary}</p>}
    {points.length > 0 && <>
      <div className="evaluation-chart"><div className="chart-title"><b>Vantagem ao longo da partida</b><span>Brancas ↑ · Pretas ↓</span></div><svg viewBox="0 0 500 112" role="img" aria-label="Gráfico da avaliação da posição por lance"><line x1="18" y1="53" x2="482" y2="53" stroke="#7b8492" strokeDasharray="4 4"/><line x1="18" y1="14" x2="18" y2="92" stroke="#485261"/><text x="2" y="17" fill="#9299a8" fontSize="8">+8</text><text x="5" y="56" fill="#9299a8" fontSize="8">0</text><text x="2" y="94" fill="#9299a8" fontSize="8">-8</text>{chartPoints.length > 1 && <polyline points={chartPoints.map(point => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#d7b875" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>}{chartPoints.map(point=><circle key={point.ply} cx={point.x} cy={point.y} r="3" fill={point.grade==='Blunder'?'#e16e75':point.grade==='Erro'?'#d99b65':'#d7b875'}><title>{point.ply === 0 ? 'Início' : `${point.ply}. ${point.san}`}: {scoreLabel(point.score,point.mate)}</title></circle>)}</svg><div className="chart-axis"><span>Início</span><span>{points.length - 1} meios-lances</span></div></div>
      <div className="analysis-table-wrap"><table className="analysis-table"><thead><tr><th>Lance</th><th>Avaliação</th><th>Classificação</th><th>Perda</th></tr></thead><tbody>{points.slice(1).map(point=><tr key={point.ply}><td>{Math.ceil(point.ply/2)}{point.color==='w'?'.':'...'} {point.san}</td><td>{scoreLabel(point.score,point.mate)}</td><td><span className={`grade grade-${point.grade.toLowerCase().replaceAll(' ','-')}`}>{point.grade}</span></td><td>{point.loss===null?'—':point.loss.toFixed(2)}</td></tr>)}</tbody></table></div>
    </>}
    <small className="analysis-footnote">Classificações são estimativas automáticas baseadas na perda de avaliação entre posições consecutivas, não julgamentos oficiais. A análise roda localmente no navegador. Até 80 meios-lances por execução.</small>
  </section>
}
