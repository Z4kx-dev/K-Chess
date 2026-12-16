import { useEffect, useRef, useState } from 'react'
import { Activity, Search, Square } from 'lucide-react'
import { UciEngine, type EngineLine } from '../engine/uci'
import { classifyMove, scoreLabel, type MoveGrade } from './classify'
import { buildAnalysisPositions, evaluatePosition, mergeMultiPvLines, previewPrincipalVariation, scoreForAnalysis } from './analysis-utils'
import LiveAnalysisPanel from './LiveAnalysisPanel'

type Props = { currentFen: string; currentPgn: string }
type Point = { fen: string; ply: number; san: string; color: 'w' | 'b'; score: number | null; mate: number | null; grade: MoveGrade; loss: number | null }

export default function AnalysisPanel({ currentFen, currentPgn }: Props) {
  const [pgn, setPgn] = useState(currentPgn)
  const [depth, setDepth] = useState(9)
  const [multiPv, setMultiPv] = useState(3)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [points, setPoints] = useState<Point[]>([])
  const [currentLines, setCurrentLines] = useState<Extract<EngineLine, { type: 'info' }>[]>([])
  const [analysisFen, setAnalysisFen] = useState(currentFen)
  const [selectedPv, setSelectedPv] = useState(1)
  const [selectedPvMove, setSelectedPvMove] = useState(0)
  const [selectedPly, setSelectedPly] = useState<number | null>(null)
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
        setAnalysisFen(position.fen)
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
  const activePv = currentLines.find(line => line.multipv === selectedPv) ?? current
  const pvPreview = activePv ? previewPrincipalVariation(analysisFen, activePv.pv) : []
  const selectedVariantPosition = selectedPvMove > 0 ? pvPreview[selectedPvMove - 1] : null
  const selectedChartPoint = points.find(point => point.ply === selectedPly)
  return <section className="analysis-panel" aria-labelledby="analysis-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> ANÁLISE · FASE 3</span><h2 id="analysis-title">Revisão de partida e posição</h2></div><span className="analysis-count">{points.length ? `${points.length - 1} lances` : 'STOCKFISH'}</span></div>
    <p className="analysis-description">Acompanhe partidas públicas com Stockfish 20dev ou revise um PGN lance a lance. A avaliação é exibida do ponto de vista das brancas; valores positivos favorecem as brancas.</p>
    <LiveAnalysisPanel/>
    <label className="analysis-input-label">Partida PGN <textarea value={pgn} onChange={event => setPgn(event.target.value)} placeholder="Cole aqui uma partida PGN. Vazio = analisar a posição atual." disabled={running}/></label>
    <div className="analysis-controls"><label>Profundidade <b>{depth}</b><input type="range" min="6" max="14" value={depth} onChange={event => setDepth(Number(event.target.value))} disabled={running}/></label><label>Linhas MultiPV<select value={multiPv} onChange={event=>setMultiPv(Number(event.target.value))} disabled={running}>{[1,2,3,4,5].map(value=><option key={value} value={value}>{value} linha(s)</option>)}</select></label>{!running ? <button className="gold-button" onClick={runAnalysis}><Search size={15}/> Analisar com Stockfish</button> : <button className="engine-stop" onClick={stop}><Square size={13}/> Cancelar análise</button>}</div>
    {running && <div className="analysis-progress"><div><span>Calculando posições</span><b>{progress}%</b></div><div className="analysis-progress-track"><span style={{ width: `${progress}%` }}/></div>{current && <small>Última avaliação: {scoreLabel(current.score, current.mate)} · profundidade {current.depth}</small>}</div>}
    {currentLines.length > 0 && <div className="analysis-pv-lines analysis-pv-results" aria-live="polite"><b>Linhas candidatas da última posição analisada</b>{currentLines.map(line=><button type="button" className={selectedPv===line.multipv?'pv-line selected':'pv-line'} key={line.multipv} onClick={()=>{setSelectedPv(line.multipv);setSelectedPvMove(0)}}>PV {line.multipv}: <b>{scoreLabel(line.score,line.mate)}</b> · {line.pv.slice(0,7).join(' ')}</button>)}</div>}
    {activePv && pvPreview.length>0 && <div className="pv-navigation"><b>Explorar variante PV {activePv.multipv}</b><div>{pvPreview.map((move,index)=><button type="button" className={selectedPvMove===index+1?'selected':''} key={move.uci} onClick={()=>setSelectedPvMove(index+1)}>{index+1}. {move.san}</button>)}</div><small>{selectedPvMove===0?'Posição inicial da variante':`Posição após ${selectedVariantPosition?.san ?? ''}`}{selectedVariantPosition && <code>{selectedVariantPosition.fen}</code>}</small></div>}
    {error && <div className="engine-error" role="alert">{error}</div>}
    {summary && <p className="analysis-summary">{summary}</p>}
    {points.length > 0 && <>
      <div className="evaluation-chart"><div className="chart-title"><b>Vantagem ao longo da partida</b><span>Brancas ↑ · Pretas ↓</span></div><svg viewBox="0 0 500 112" role="img" aria-label="Gráfico da avaliação da posição por lance"><line x1="18" y1="53" x2="482" y2="53" stroke="#7b8492" strokeDasharray="4 4"/><line x1="18" y1="14" x2="18" y2="92" stroke="#485261"/><text x="2" y="17" fill="#9299a8" fontSize="8">+8</text><text x="5" y="56" fill="#9299a8" fontSize="8">0</text><text x="2" y="94" fill="#9299a8" fontSize="8">-8</text>{chartPoints.length > 1 && <polyline points={chartPoints.map(point => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#d7b875" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>}{chartPoints.map(point=><circle key={point.ply} cx={point.x} cy={point.y} r={selectedPly===point.ply?5:3} fill={point.grade==='Blunder'?'#e16e75':point.grade==='Erro'?'#d99b65':'#d7b875'} role="button" tabIndex={0} aria-label={`Selecionar ${point.ply===0?'posição inicial':point.san}`} onClick={()=>setSelectedPly(point.ply)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelectedPly(point.ply)}}}><title>{point.ply === 0 ? 'Início' : `${point.ply}. ${point.san}`}: {scoreLabel(point.score,point.mate)}</title></circle>)}</svg><div className="chart-axis"><span>Início</span><span>{points.length - 1} meios-lances</span></div>{selectedChartPoint && <small className="chart-selection">Selecionado: {selectedChartPoint.ply===0?'Posição inicial':`${Math.ceil(selectedChartPoint.ply/2)}${selectedChartPoint.color==='w'?'.':'...'} ${selectedChartPoint.san}`} · {scoreLabel(selectedChartPoint.score,selectedChartPoint.mate)}</small>}</div>
      <div className="analysis-table-wrap"><table className="analysis-table"><thead><tr><th>Lance</th><th>Avaliação</th><th>Classificação</th><th>Perda</th></tr></thead><tbody>{points.slice(1).map(point=><tr key={point.ply}><td>{Math.ceil(point.ply/2)}{point.color==='w'?'.':'...'} {point.san}</td><td>{scoreLabel(point.score,point.mate)}</td><td><span className={`grade grade-${point.grade.toLowerCase().replaceAll(' ','-')}`}>{point.grade}</span></td><td>{point.loss===null?'—':point.loss.toFixed(2)}</td></tr>)}</tbody></table></div>
    </>}
    <small className="analysis-footnote">Classificações são estimativas automáticas baseadas na perda de avaliação entre posições consecutivas, não julgamentos oficiais. A análise roda localmente no navegador. Até 80 meios-lances por execução.</small>
  </section>
}
