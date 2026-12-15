import { useEffect, useRef, useState } from 'react'
import { BrainCircuit, LoaderCircle, Play, Search, Square } from 'lucide-react'
import { UciEngine, type EngineLine, type SearchBudget } from './uci'

type Props = { fen: string; turn: 'w' | 'b'; finished: boolean; onMove: (uci: string) => void; onHumanTurn: (canMove: boolean) => void }

function maxDeviceThreads() {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2
  const mobile = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches
  return Math.max(1, Math.min(mobile ? 2 : 8, cores))
}
function recommendedThreads() {
  const mobile = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches
  return mobile ? 1 : Math.min(2, maxDeviceThreads())
}
const profiles = [
  { name: 'Casual', skill: 4, elo: 1500, depth: 8, hash: 16, multiPv: 1, threads: 1 },
  { name: 'Treinamento', skill: 10, elo: 1800, depth: 10, hash: 16, multiPv: 2, threads: 1 },
  { name: 'Competitivo', skill: 18, elo: 2400, depth: 14, hash: 32, multiPv: 1, threads: 2 },
  { name: 'Análise profunda', skill: 20, elo: 3000, depth: 18, hash: 64, multiPv: 3, threads: 4 },
]

export default function EnginePanel({ fen, turn, finished, onMove, onHumanTurn }: Props) {
  const engine = useRef<UciEngine | null>(null)
  const [mode, setMode] = useState<'play' | 'analysis' | null>(null)
  const [loading, setLoading] = useState(false)
  const [color, setColor] = useState<'w' | 'b'>('w')
  const [profile, setProfile] = useState(0)
  const [skill, setSkill] = useState(4)
  const [limitStrength, setLimitStrength] = useState(true)
  const [elo, setElo] = useState(1500)
  const [hash, setHash] = useState(16)
  const [threads, setThreads] = useState(recommendedThreads)
  const [budgetMode, setBudgetMode] = useState<'depth' | 'time'>('depth')
  const [depth, setDepth] = useState(8)
  const [moveTime, setMoveTime] = useState(1000)
  const [lines, setLines] = useState<Extract<EngineLine, { type: 'info' }>[]>([])
  const [multiPv, setMultiPv] = useState(1)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const maxThreads = maxDeviceThreads()

  const stop = () => {
    engine.current?.dispose()
    engine.current = null
    setMode(null)
    setReady(false)
    setLines([])
    onHumanTurn(true)
  }
  useEffect(() => () => { engine.current?.dispose(); engine.current = null }, [])
  useEffect(() => { onHumanTurn(mode !== 'play' || turn === color) }, [mode, turn, color, onHumanTurn])
  useEffect(() => {
    if (!ready || !engine.current || finished || !mode) return
    const searchBudget: SearchBudget = budgetMode === 'depth' ? { mode: 'depth', depth } : { mode: 'time', moveTimeMs: moveTime }
    if (mode === 'analysis') {
      engine.current.analyze(fen, searchBudget)
      return () => engine.current?.stop()
    }
    if (turn === color) { engine.current.stop(); return }
    let cancelled = false
    engine.current.bestMove(fen, searchBudget).then(uci => {
      if (!cancelled && uci && uci !== '(none)' && uci !== '0000') onMove(uci)
    }).catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Erro na busca da engine.') })
    return () => { cancelled = true; engine.current?.stop() }
  }, [ready, mode, fen, turn, color, finished, budgetMode, depth, moveTime, onMove])

  const start = async (nextMode: 'play' | 'analysis') => {
    if (loading) return
    stop()
    setLoading(true)
    setError('')
    setLines([])
    try {
      const instance = new UciEngine()
      engine.current = instance
      instance.onLine(next => {
        if (next.type === 'info') setLines(previous => [...previous.filter(item => item.multipv !== next.multipv), next].sort((a, b) => a.multipv - b.multipv))
        if (next.type === 'error') setError(next.message)
      })
      await instance.initialize()
      await instance.configure({ skillLevel: skill, limitStrength, elo, hashMb: hash, multiPv, threads })
      setMode(nextMode)
      setReady(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível iniciar Stockfish.')
      engine.current?.dispose()
      engine.current = null
      setReady(false)
    } finally { setLoading(false) }
  }

  const applyProfile = (index: number) => {
    if (index === 4) { setProfile(4); return }
    const chosen = profiles[index]
    setProfile(index)
    setSkill(chosen.skill)
    setElo(chosen.elo)
    setDepth(chosen.depth)
    setHash(chosen.hash)
    setMultiPv(chosen.multiPv)
    setThreads(Math.min(chosen.threads, maxThreads))
  }

  return <section className="engine-panel">
    <div className="engine-heading">
      <div><span className="engine-kicker"><BrainCircuit size={14}/> STOCKFISH 20 DEV · WASM</span><h2>Engine Lab e partida contra IA</h2></div>
      <span className={mode ? 'engine-state on' : 'engine-state'}>{mode === 'play' ? 'PARTIDA ATIVA' : mode === 'analysis' ? 'ANALISANDO' : 'DESLIGADA'}</span>
    </div>
    <p className="engine-description">Stockfish de desenvolvimento compilado do código-fonte oficial e executado localmente no navegador. Escolha um perfil ou ajuste força, threads, memória e orçamento de busca.</p>
    <div className="engine-controls">
      <label>Seu lado<select value={color} onChange={event => setColor(event.target.value as 'w' | 'b')} disabled={!!mode || loading}><option value="w">Jogar de brancas</option><option value="b">Jogar de pretas</option></select></label>
      <label>Perfil<select value={profile} onChange={event => applyProfile(Number(event.target.value))} disabled={!!mode || loading}>{profiles.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}<option value={4}>Personalizado</option></select></label>
    </div>
    <div className="engine-lab-grid">
      <label className="engine-lab-field"><span>Skill Level <b>{skill}/20</b></span><input type="range" min="0" max="20" value={skill} disabled={!!mode || loading} onChange={event => { setSkill(Number(event.target.value)); setProfile(4) }}/></label>
      <label className="engine-lab-field"><span>Elo aproximado <b>{elo}</b></span><input type="range" min="1320" max="3190" step="10" value={elo} disabled={!!mode || loading || !limitStrength} onChange={event => { setElo(Number(event.target.value)); setProfile(4) }}/></label>
      <label className="engine-lab-field"><span>Hash <b>{hash} MB</b></span><select value={hash} disabled={!!mode || loading} onChange={event => { setHash(Number(event.target.value)); setProfile(4) }}><option value="8">8 MB</option><option value="16">16 MB</option><option value="32">32 MB</option><option value="64">64 MB</option></select></label>
      <label className="engine-lab-field"><span>Threads <b>{threads}</b></span><select value={threads} disabled={!!mode || loading} onChange={event => { setThreads(Number(event.target.value)); setProfile(4) }}>{Array.from({ length: maxThreads }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value} {value === 1 ? 'thread' : 'threads'}</option>)}</select></label>
      <label className="engine-lab-field"><span>MultiPV <b>{multiPv} linha(s)</b></span><select value={multiPv} disabled={!!mode || loading} onChange={event => { setMultiPv(Number(event.target.value)); setProfile(4) }}>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} linha(s)</option>)}</select></label>
      <label className="engine-lab-field"><span>Orçamento de busca</span><select value={budgetMode} disabled={!!mode || loading} onChange={event => setBudgetMode(event.target.value as 'depth' | 'time')}><option value="depth">Profundidade</option><option value="time">Tempo por lance</option></select></label>
      {budgetMode === 'depth' ? <label className="engine-lab-field"><span>Profundidade <b>{depth}</b></span><input type="range" min="5" max="20" value={depth} disabled={!!mode || loading} onChange={event => setDepth(Number(event.target.value))}/></label> : <label className="engine-lab-field"><span>Tempo por lance <b>{moveTime / 1000}s</b></span><input type="range" min="100" max="5000" step="100" value={moveTime} disabled={!!mode || loading} onChange={event => setMoveTime(Number(event.target.value))}/></label>}
      <label className="engine-lab-check"><input type="checkbox" checked={limitStrength} disabled={!!mode || loading} onChange={event => setLimitStrength(event.target.checked)}/> Limitar força pelo Elo</label>
    </div>
    <div className="engine-actions">
      {!mode ? <><button className="gold-button engine-start" onClick={() => start('play')} disabled={loading || finished}>{loading ? <LoaderCircle className="spin" size={16}/> : <Play size={16}/>} {loading ? 'Carregando Stockfish dev...' : 'Jogar contra IA'}</button><button className="engine-secondary" onClick={() => start('analysis')} disabled={loading}><Search size={15}/> Analisar posição</button></> : <button className="engine-stop" onClick={stop}><Square size={14}/> Encerrar engine</button>}
    </div>
    {mode && <div className="engine-thinking"><span className="thinking-dot"/> {mode === 'play' ? turn === color ? 'Sua vez de jogar.' : 'Stockfish está calculando...' : 'Analisando a posição atual.'}{lines.length > 0 && <div className="engine-evaluation">{lines.map(item => <div key={item.multipv}><b>{item.multipv > 1 ? `Linha ${item.multipv}: ` : ''}{item.mate !== null ? `Mate em ${Math.abs(item.mate)}` : item.score === null ? 'Calculando...' : `${item.score > 0 ? '+' : ''}${item.score.toFixed(2)}`}</b><small>Profundidade {item.depth} · {item.nodes?.toLocaleString('pt-BR') ?? '—'} nós · {item.nps?.toLocaleString('pt-BR') ?? '—'} nós/s · {item.timeMs ?? 0} ms</small>{item.pv.length > 0 && <small>PV: {item.pv.slice(0, 8).join(' ')}</small>}</div>)}</div>}</div>}
    {error && <div className="engine-error" role="alert">{error}</div>}
    <small className="engine-footnote">Stockfish dev-20261213-84eda064 · WASM SIMD + pthreads · GPL-3.0. A primeira visita pode recarregar a página para ativar o isolamento necessário às threads. Elo e Skill Level são controles internos, não rating oficial.</small>
  </section>
}
