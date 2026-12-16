import { useEffect, useRef, useState } from 'react'
import { BrainCircuit, LoaderCircle, Play, Search, Square } from 'lucide-react'
import { UciEngine, type EngineLine, type SearchBudget } from './uci'
import { loadEnginePreferences, saveEnginePreferences } from './storage'
import { engineSettingsFromPlatformRating, RATING_PLATFORMS, type RatingPlatform } from './rating-profiles'
import PostGameReport from './PostGameReport'

type Props = { fen: string; pgn: string; result: string; turn: 'w' | 'b'; finished: boolean; onMove: (uci: string) => void; onHumanTurn: (canMove: boolean) => void; onHumanColor: (color: 'w' | 'b') => void }

function maxDeviceThreads() {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2
  const mobile = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches
  return Math.max(1, Math.min(mobile ? 2 : 8, cores))
}
const profiles = [
  { name: 'Casual', skill: 4, elo: 1500, depth: 8, hash: 16, multiPv: 1, threads: 1 },
  { name: 'Treinamento', skill: 10, elo: 1800, depth: 10, hash: 16, multiPv: 2, threads: 1 },
  { name: 'Competitivo', skill: 18, elo: 2400, depth: 14, hash: 32, multiPv: 1, threads: 2 },
  { name: 'Análise profunda', skill: 20, elo: 3000, depth: 18, hash: 64, multiPv: 3, threads: 4 },
]

export default function EnginePanel({ fen, pgn, result, turn, finished, onMove, onHumanTurn, onHumanColor }: Props) {
  const [saved] = useState(loadEnginePreferences)
  const engine = useRef<UciEngine | null>(null)
  const [mode, setMode] = useState<'play' | 'analysis' | null>(null)
  const [loading, setLoading] = useState(false)
  const [color, setColor] = useState<'w' | 'b'>(saved.color)
  const [profile, setProfile] = useState(saved.profile)
  const [skill, setSkill] = useState(saved.skill)
  const [limitStrength, setLimitStrength] = useState(saved.limitStrength)
  const [elo, setElo] = useState(saved.elo)
  const [hash, setHash] = useState(saved.hash)
  const [threads, setThreads] = useState(() => Math.min(saved.threads, maxDeviceThreads()))
  const [budgetMode, setBudgetMode] = useState<'depth' | 'time'>(saved.budgetMode)
  const [depth, setDepth] = useState(saved.depth)
  const [moveTime, setMoveTime] = useState(saved.moveTime)
  const [lines, setLines] = useState<Extract<EngineLine, { type: 'info' }>[]>([])
  const [multiPv, setMultiPv] = useState(saved.multiPv)
  const [ratingPlatform, setRatingPlatform] = useState<RatingPlatform>(saved.ratingPlatform)
  const [platformRating, setPlatformRating] = useState(saved.platformRating)
  const [maxAccuracy, setMaxAccuracy] = useState(saved.maxAccuracy)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [matchCompleted, setMatchCompleted] = useState(false)
  const maxThreads = maxDeviceThreads()
  const locked = !!mode || loading

  useEffect(() => {
    saveEnginePreferences({ color, profile, skill, limitStrength, elo, hash, threads, budgetMode, depth, moveTime, multiPv, ratingPlatform, platformRating, maxAccuracy })
  }, [color, profile, skill, limitStrength, elo, hash, threads, budgetMode, depth, moveTime, multiPv, ratingPlatform, platformRating, maxAccuracy])

  const stop = () => {
    engine.current?.dispose()
    engine.current = null
    setMode(null)
    setReady(false)
    setLines([])
    setMatchCompleted(false)
    onHumanTurn(true)
  }
  useEffect(() => () => { engine.current?.dispose(); engine.current = null }, [])
  useEffect(() => { onHumanTurn(mode !== 'play' || turn === color) }, [mode, turn, color, onHumanTurn])
  useEffect(() => { onHumanColor(color) }, [color, onHumanColor])
  useEffect(() => {
    if (!finished) { setMatchCompleted(false); return }
    if (mode !== 'play') return
    setMatchCompleted(true)
    engine.current?.dispose()
    engine.current = null
    setMode(null)
    setReady(false)
    setLines([])
  }, [finished, mode])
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
    if (!window.crossOriginIsolated) {
      const secure = window.isSecureContext
      const serviceWorkerSupported = 'serviceWorker' in navigator
      const serviceWorkerControlsPage = serviceWorkerSupported && !!navigator.serviceWorker.controller
      setError(
        !secure
          ? 'A engine multithread exige HTTPS ou localhost. Abra a versão segura do Korczak Chess.'
          : !serviceWorkerSupported
            ? 'Este navegador não oferece Service Workers, necessários para ativar o isolamento no GitHub Pages.'
            : !serviceWorkerControlsPage
              ? 'O Service Worker ainda não controla esta página. Aguarde a preparação inicial e recarregue o Korczak Chess.'
              : 'O Service Worker está ativo, mas o navegador não confirmou o isolamento de origem cruzada. Verifique o suporte a SharedArrayBuffer e recarregue a página.',
      )
      return
    }
    stop()
    setMatchCompleted(false)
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
      await instance.configure({ skillLevel: skill, limitStrength, elo, hashMb: hash, multiPv, threads, maxAccuracy: nextMode === 'play' ? maxAccuracy : 100 })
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

  const applyPlatformRating = () => {
    const mapped = engineSettingsFromPlatformRating({ platform: ratingPlatform, rating: platformRating })
    setPlatformRating(mapped.rating)
    setSkill(mapped.skillLevel)
    setElo(mapped.elo)
    setLimitStrength(true)
    setProfile(4)
  }

  const platform = RATING_PLATFORMS[ratingPlatform]
  return <section className="engine-panel">
    <div className="engine-heading">
      <div><span className="engine-kicker"><BrainCircuit size={14}/> STOCKFISH 20 DEV · WASM</span><h2>Engine Lab e partida contra IA</h2></div>
      <span className={mode ? 'engine-state on' : 'engine-state'}>{mode === 'play' ? 'PARTIDA ATIVA' : mode === 'analysis' ? 'ANALISANDO' : matchCompleted ? 'PARTIDA ENCERRADA' : 'DESLIGADA'}</span>
    </div>
    <p className="engine-description">Stockfish de desenvolvimento compilado do código-fonte oficial e executado localmente no navegador. Escolha um perfil ou ajuste o teto de precisão, força, threads, memória e orçamento de busca.</p>
    <div className="engine-controls">
      <label>Seu lado<select value={color} onChange={event => setColor(event.target.value as 'w' | 'b')} disabled={locked}><option value="w">Jogar de brancas</option><option value="b">Jogar de pretas</option></select></label>
      <label>Perfil<select value={profile} onChange={event => applyProfile(Number(event.target.value))} disabled={locked}>{profiles.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}<option value={4}>Personalizado</option></select></label>
    </div>
    <div className="rating-profile">
      <div className="rating-profile-heading"><b>Referência de rating por plataforma</b><small>Use seu rating publicado como referência de força, sem presumir equivalência entre sistemas.</small></div>
      <div className="rating-profile-controls">
        <label>Plataforma<select value={ratingPlatform} disabled={locked} onChange={event => { const next = event.target.value as RatingPlatform; setRatingPlatform(next); setPlatformRating(value => Math.max(RATING_PLATFORMS[next].min, Math.min(RATING_PLATFORMS[next].max, value))); setProfile(4) }}><option value="chesscom-rapid">Chess.com Rapid</option><option value="lichess-rapid">Lichess Rapid</option><option value="fide">FIDE clássico</option></select></label>
        <label>Rating de referência <b>{platformRating}</b><input type="range" min={platform.min} max={platform.max} step={platform.step} value={Math.max(platform.min, Math.min(platform.max, platformRating))} disabled={locked} onChange={event => { setPlatformRating(Number(event.target.value)); setProfile(4) }}/></label>
        <button className="engine-secondary" disabled={locked} onClick={applyPlatformRating}>Aplicar referência</button>
      </div>
      <small className="rating-profile-note">A referência é convertida em Skill Level e UCI_Elo por uma escala interna linear. Não é conversão oficial, rating medido nem promessa de força equivalente. O mínimo UCI_Elo suportado pela build é 1320.</small>
    </div>
    <div className="engine-lab-grid">
      <label className="engine-lab-field"><span>Skill Level <b>{skill}/20</b></span><input type="range" min="0" max="20" value={skill} disabled={locked} onChange={event => { setSkill(Number(event.target.value)); setProfile(4) }}/></label>
      <label className="engine-lab-field"><span>Precisão máxima da IA <b>{maxAccuracy}%</b></span><input aria-label="Precisão máxima da IA" type="range" min="0" max="100" step="1" value={maxAccuracy} disabled={locked} onChange={event => { setMaxAccuracy(Number(event.target.value)); setProfile(4) }}/></label>
      <label className="engine-lab-field"><span>Elo interno <b>{elo}</b></span><input type="range" min="1320" max="3190" step="10" value={elo} disabled={locked || !limitStrength} onChange={event => { setElo(Number(event.target.value)); setProfile(4) }}/></label>
      <label className="engine-lab-field"><span>Hash <b>{hash} MB</b></span><select value={hash} disabled={locked} onChange={event => { setHash(Number(event.target.value)); setProfile(4) }}><option value="8">8 MB</option><option value="16">16 MB</option><option value="32">32 MB</option><option value="64">64 MB</option></select></label>
      <label className="engine-lab-field"><span>Threads <b>{threads}</b></span><select value={threads} disabled={locked} onChange={event => { setThreads(Number(event.target.value)); setProfile(4) }}>{Array.from({ length: maxThreads }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value} {value === 1 ? 'thread' : 'threads'}</option>)}</select></label>
      <label className="engine-lab-field"><span>MultiPV <b>{multiPv} linha(s)</b></span><select value={multiPv} disabled={locked} onChange={event => { setMultiPv(Number(event.target.value)); setProfile(4) }}>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} linha(s)</option>)}</select></label>
      <label className="engine-lab-field"><span>Orçamento de busca</span><select value={budgetMode} disabled={locked} onChange={event => setBudgetMode(event.target.value as 'depth' | 'time')}><option value="depth">Profundidade</option><option value="time">Tempo por lance</option></select></label>
      {budgetMode === 'depth' ? <label className="engine-lab-field"><span>Profundidade <b>{depth}</b></span><input type="range" min="5" max="20" value={depth} disabled={locked} onChange={event => setDepth(Number(event.target.value))}/></label> : <label className="engine-lab-field"><span>Tempo por lance <b>{moveTime / 1000}s</b></span><input type="range" min="100" max="5000" step="100" value={moveTime} disabled={locked} onChange={event => setMoveTime(Number(event.target.value))}/></label>}
      <small className="rating-profile-note">O teto reduz Skill Level e Elo efetivos quando configurado abaixo de 100%. É um controle de força do motor, não uma garantia matemática da porcentagem final do relatório.</small>
      <label className="engine-lab-check"><input type="checkbox" checked={limitStrength} disabled={locked} onChange={event => setLimitStrength(event.target.checked)}/> Limitar força pelo Elo</label>
    </div>
    <div className="engine-actions">
      {!mode ? <><button className="gold-button engine-start" onClick={() => start('play')} disabled={loading || finished}>{loading ? <LoaderCircle className="spin" size={16}/> : <Play size={16}/>} {loading ? 'Carregando Stockfish dev...' : 'Jogar contra IA'}</button><button className="engine-secondary" onClick={() => start('analysis')} disabled={loading}><Search size={15}/> Analisar posição</button></> : <button className="engine-stop" onClick={stop}><Square size={14}/> Encerrar engine</button>}
    </div>
    {mode && <div className="engine-thinking"><span className="thinking-dot"/> {mode === 'play' ? turn === color ? 'Sua vez de jogar.' : 'Stockfish está calculando...' : 'Analisando a posição atual.'}{lines.length > 0 && <div className="engine-evaluation">{lines.map(item => <div key={item.multipv}><b>{item.multipv > 1 ? `Linha ${item.multipv}: ` : ''}{item.mate !== null ? `Mate em ${Math.abs(item.mate)}` : item.score === null ? 'Calculando...' : `${item.score > 0 ? '+' : ''}${item.score.toFixed(2)}`}</b><small>Profundidade {item.depth} · {item.nodes?.toLocaleString('pt-BR') ?? '—'} nós · {item.nps?.toLocaleString('pt-BR') ?? '—'} nós/s · {item.timeMs ?? 0} ms</small>{item.pv.length > 0 && <small>PV: {item.pv.slice(0, 8).join(' ')}</small>}</div>)}</div>}</div>}
    {matchCompleted && <PostGameReport pgn={pgn} result={result} humanColor={color}/>}
    {error && <div className="engine-error" role="alert">{error}</div>}
    <small className="engine-footnote">Stockfish dev-20261213-84eda064 · WASM SIMD + pthreads · GPL-3.0. A primeira visita pode recarregar a página para ativar o isolamento necessário às threads. Elo interno, Skill Level e perfis de plataforma são referências de dificuldade, não ratings oficiais.</small>
  </section>
}
