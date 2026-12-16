import { useCallback, useEffect, useRef, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { Activity, Search, Square as StopIcon, Cpu, Radio, ExternalLink } from 'lucide-react'
import { UciEngine, type EngineLine } from '../engine/uci'
import { fetchChessComGames, fetchLichessGames, type PublicGame } from '../live/public-games'
import { fetchLichessCurrentGame, streamLichessGame, fetchLichessGamePgn } from '../live/lichess-api'
import { classifyMove } from './classify'
import BoardCapturePanel from '../live/BoardCapturePanel'

type Platform = 'chesscom' | 'lichess'
type BudgetMode = 'depth' | 'time'
type StrengthMode = 'elo' | 'level'
type InfoLine = Extract<EngineLine, { type: 'info' }>
type LiveSnapshot = { fen: string; lastMove: string; white: string; black: string; gameId: string; url: string; source: string; status: string; pgn?: string }
const arrowColors = ['#39c978', '#54a8ff', '#f1cf48', '#f39a43', '#e65b63']
const neoPieceBase = `${import.meta.env.BASE_URL}pieces/neo/`
const squareCenter = (square: string) => ({ x: (square.charCodeAt(0) - 97) * 12.5 + 6.25, y: (8 - Number(square[1])) * 12.5 + 6.25 })
const uciMove = (move: string) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move) ? move : ''

function replayPgn(pgn: string) {
  const chess = new Chess()
  chess.loadPgn(pgn)
  return chess
}
function replayUciMoves(initialFen: string | undefined, moves: string) {
  const chess = initialFen && initialFen !== 'startpos' ? new Chess(initialFen) : new Chess()
  for (const uci of moves.trim().split(/\s+/).filter(Boolean)) {
    if (uci.length < 4) continue
    chess.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] || 'q' })
  }
  return chess
}
function precisionFromLoss(loss: number | null) {
  return loss === null ? null : Math.max(0, Math.min(100, Math.round(100 * Math.exp(-0.75 * loss))))
}
function scoreText(line?: InfoLine) {
  if (!line) return 'Calculando…'
  if (line.mate !== null) return line.mate > 0 ? `M+${line.mate}` : `M${line.mate}`
  return line.score === null ? '—' : `${line.score > 0 ? '+' : ''}${line.score.toFixed(2)}`
}

type Props = { onPgnChange?: (pgn: string) => void }

export default function LiveAnalysisPanel({ onPgnChange }: Props) {
  const [platform, setPlatform] = useState<Platform>('lichess')
  const [username, setUsername] = useState('')
  const [games, setGames] = useState<PublicGame[]>([])
  const [selectedGame, setSelectedGame] = useState<PublicGame | null>(null)
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null)
  const [fen, setFen] = useState('')
  const [moveList, setMoveList] = useState<string[]>([])
  const [status, setStatus] = useState('Pesquise um jogador para localizar uma partida.')
  const [searching, setSearching] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const [lines, setLines] = useState<InfoLine[]>([])
  const [engineReady, setEngineReady] = useState(false)
  const [engineLoading, setEngineLoading] = useState(false)
  const [depth, setDepth] = useState(16)
  const [moveTime, setMoveTime] = useState(1000)
  const [budgetMode, setBudgetMode] = useState<BudgetMode>('depth')
  const [hash, setHash] = useState(16)
  const [multiPv, setMultiPv] = useState(5)
  const [strengthMode, setStrengthMode] = useState<StrengthMode>('elo')
  const [elo, setElo] = useState(2400)
  const [skill, setSkill] = useState(16)
  const [maxAccuracy, setMaxAccuracy] = useState(() => { try { const stored = localStorage.getItem('korczak-chess.live.max-accuracy.v1'); return stored === null ? 100 : Math.max(0, Math.min(100, Math.round(Number(stored) || 0))) } catch { return 100 } })
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [accuracyLabel, setAccuracyLabel] = useState('Aguardando próximo lance')
  const engineRef = useRef<UciEngine | null>(null)
  const engineInitPromiseRef = useRef<Promise<void> | null>(null)
  const enginePrewarmAttemptedRef = useRef(false)
  const streamRef = useRef<AbortController | null>(null)
  const previousScoreRef = useRef<number | null>(null)
  const fenRef = useRef('')
  const lastMoveRef = useRef('')
  const pendingAccuracyRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      streamRef.current?.abort()
      engineRef.current?.dispose()
      engineRef.current = null
      engineInitPromiseRef.current = null
    }
  }, [])

  const stopStream = useCallback(() => {
    streamRef.current?.abort()
    streamRef.current = null
    setStreaming(false)
  }, [])

  const stopEngine = useCallback(() => {
    engineRef.current?.dispose()
    engineRef.current = null
    engineInitPromiseRef.current = null
    setEngineReady(false)
    setEngineLoading(false)
    setLines([])
  }, [])

  const acceptFen = useCallback((nextFen: string, nextMove = '') => {
    if (!nextFen || nextFen === fenRef.current) return
    fenRef.current = nextFen
    setFen(nextFen)
    lastMoveRef.current = nextMove
    pendingAccuracyRef.current = Boolean(nextMove && previousScoreRef.current !== null)
    setLines([])
    setAccuracy(null)
    setAccuracyLabel(nextMove ? 'Calculando precisão do lance recebido' : 'Aguardando próximo lance')
  }, [])

  useEffect(() => {
    if (!fen || engineRef.current || engineLoading || enginePrewarmAttemptedRef.current) return
    enginePrewarmAttemptedRef.current = true
    const engine = new UciEngine()
    engineRef.current = engine
    const initialization = engine.initialize()
    engineInitPromiseRef.current = initialization
    initialization.catch(() => {
      if (engineRef.current === engine && !engineReady) {
        engine.dispose()
        engineRef.current = null
        engineInitPromiseRef.current = null
      }
    })
  }, [fen, engineLoading, engineReady])

  useEffect(() => {
    if (!engineReady || !engineRef.current || !fen) return
    const current = engineRef.current
    current.analyze(fen, budgetMode === 'depth' ? { mode: 'depth', depth } : { mode: 'time', moveTimeMs: moveTime })
  }, [fen, engineReady, budgetMode, depth, moveTime])

  const searchPlayer = async () => {
    if (searching || !username.trim()) return
    stopStream()
    stopEngine()
    setSearching(true); setError(''); setGames([]); setSelectedGame(null); setSnapshot(null); setMoveList([])
    setFen(''); fenRef.current = ''; previousScoreRef.current = null; lastMoveRef.current = ''; pendingAccuracyRef.current = false
    setStatus('Consultando partidas públicas…')
    const controller = new AbortController()
    try {
      if (platform === 'chesscom') {
        const found = await fetchChessComGames(username, controller.signal)
        setGames(found)
        setStatus(found.length ? 'Partidas públicas encontradas. Selecione uma para abrir a posição e analisar.' : 'Nenhuma partida pública encontrada.')
      } else {
        try {
          const current = await fetchLichessCurrentGame(username, controller.signal)
          const initial = replayUciMoves(current.initialFen, current.moves ?? '')
          const url = `https://lichess.org/${current.id}`
          setSnapshot({ fen: initial.fen(), lastMove: current.moves?.trim().split(/\s+/).at(-1) ?? '', white: current.players?.white?.user?.name ?? current.players?.white?.name ?? 'Brancas', black: current.players?.black?.user?.name ?? current.players?.black?.name ?? 'Pretas', gameId: current.id, url, source: 'Lichess', status: current.status })
          setMoveList(initial.history())
          acceptFen(initial.fen(), current.moves?.trim().split(/\s+/).at(-1) ?? '')
          setStatus('Partida em andamento localizada. O feed público do Lichess tem atraso oficial de três lances.')
          setSelectedGame(null)
        } catch (reason) {
          const found = await fetchLichessGames(username, controller.signal)
          setGames(found)
          setStatus(found.length ? 'Nenhuma partida ativa acessível. Partidas públicas recentes encontradas abaixo.' : 'Nenhuma partida pública encontrada.')
          if (!found.length) throw reason
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao pesquisar jogador.')
      setStatus('Consulta não concluída.')
    } finally { if (mountedRef.current) setSearching(false) }
  }

  const selectArchivedGame = (game: PublicGame) => {
    try {
      const chess = replayPgn(game.pgn)
      setSelectedGame(game)
      setSnapshot({ fen: chess.fen(), lastMove: chess.history({ verbose: true }).at(-1)?.lan ?? '', white: game.white, black: game.black, gameId: game.id, url: game.url, source: game.provider, status: game.result, pgn: game.pgn })
      setMoveList(chess.history())
      onPgnChange?.(game.pgn)
      acceptFen(chess.fen(), chess.history({ verbose: true }).at(-1)?.lan ?? '')
      setStatus('Partida arquivada carregada. A engine analisa a posição selecionada, mas o provedor não fornece feed ao vivo para este jogo.')
      setError('')
    } catch {
      setError('Não foi possível interpretar o PGN desta partida.')
    }
  }

  const startLichessStream = async () => {
    if (!snapshot || platform !== 'lichess' || streaming) return
    const controller = new AbortController()
    streamRef.current = controller
    setStreaming(true)
    setStatus('Conectando ao feed público do Lichess…')
    try {
      const result = await streamLichessGame(snapshot.gameId, update => {
        if (controller.signal.aborted) return
        try {
          const previousFen = fenRef.current
          let san = ''
          if (previousFen && update.lastMove) {
            try {
              const previousPosition = new Chess(previousFen)
              const uci = update.lastMove
              san = previousPosition.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] || 'q' })?.san ?? ''
            } catch { /* The feed may begin from a position whose prior ply is not in this client. */ }
          }
          if (san) setMoveList(previous => [...previous, san])
          acceptFen(update.fen, update.lastMove ?? '')
          setSnapshot(previous => previous ? { ...previous, fen: update.fen, lastMove: update.lastMove ?? '', status: 'started' } : previous)
        } catch { /* Ignore malformed position updates. */ }
      }, controller.signal)
      if (controller.signal.aborted) return
      if (result.finished) {
        const pgn = await fetchLichessGamePgn(snapshot.gameId, controller.signal)
        setSnapshot(previous => previous ? { ...previous, pgn, status: result.status } : previous)
        setStatus('Partida encerrada. O PGN final está disponível para revisão.')
      } else setStatus('Transmissão encerrada pelo provedor.')
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'Falha no feed Lichess.')
        setStatus('Feed interrompido.')
      }
    } finally {
      if (streamRef.current === controller) streamRef.current = null
      if (!controller.signal.aborted && mountedRef.current) setStreaming(false)
    }
  }

  const startEngine = async () => {
    if (engineLoading || engineReady || !fen) return
    setEngineLoading(true); setError('')
    try {
      const engine = engineRef.current ?? new UciEngine()
      engineRef.current = engine
      engine.onLine(line => {
        if (!mountedRef.current) return
        if (line.type === 'info') {
          setLines(previous => [...previous.filter(item => item.multipv !== line.multipv), line].sort((a, b) => a.multipv - b.multipv))
          if (line.multipv === 1 && line.score !== null) {
            const previous = previousScoreRef.current
            if (previous !== null && lastMoveRef.current && pendingAccuracyRef.current) {
              const mover = fenRef.current.split(' ')[1] === 'w' ? 'b' : 'w'
              const estimate = classifyMove(previous, line.score, mover)
              setAccuracy(precisionFromLoss(estimate.loss))
              setAccuracyLabel(`Precisão estimada do último lance · ${mover === 'w' ? 'brancas' : 'pretas'}`)
              pendingAccuracyRef.current = false
            }
            previousScoreRef.current = line.score
          }
        }
        if (line.type === 'error') setError(line.message)
      })
      if (!engineInitPromiseRef.current) engineInitPromiseRef.current = engine.initialize()
      await engineInitPromiseRef.current
      await engine.configure({ skillLevel: strengthMode === 'level' ? skill : 20, limitStrength: strengthMode === 'elo', elo, hashMb: hash, multiPv, threads: 1, maxAccuracy })
      if (!mountedRef.current) { engine.dispose(); return }
      setEngineReady(true)
      setLines([])
    } catch (reason) {
      engineRef.current?.dispose(); engineRef.current = null; engineInitPromiseRef.current = null
      setError(reason instanceof Error ? reason.message : 'Não foi possível iniciar Stockfish 20dev.')
    } finally { if (mountedRef.current) setEngineLoading(false) }
  }

  const handleCapturePosition = useCallback((update: { fen: string; pgn: string; history: string[]; move: string; san: string; initial: boolean }) => {
    acceptFen(update.fen, update.move)
    setMoveList(update.history)
    onPgnChange?.(update.pgn)
    setSelectedGame(null)
    setSnapshot({
      fen: update.fen,
      lastMove: update.move,
      white: 'Brancas',
      black: 'Pretas',
      gameId: 'captura-local',
      url: '',
      source: 'Captura local',
      status: 'captured',
      pgn: update.pgn,
    })
    setError('')
    setStatus(update.initial ? 'Posição-base reconhecida e sincronizada.' : `Lance ${update.san} validado pelas regras do xadrez.`)
  }, [acceptFen, onPgnChange])

  const boardFen = fen || snapshot?.fen || ''
  let board: ReturnType<Chess['board']> | null = null
  try { if (boardFen) board = new Chess(boardFen).board() } catch { board = null }
  const arrowLines = lines.filter(line => line.pv.length && uciMove(line.pv[0])).slice(0, 5)
  const best = lines[0]

  return <section className="live-analysis-page" aria-labelledby="live-analysis-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> STOCKFISH 20DEV · LIVE ANALYSIS</span><h2 id="live-analysis-title">Análise em tempo real</h2></div><span className={engineReady ? 'live-readonly live-engine-on' : 'live-readonly'}>{engineReady ? 'ENGINE ATIVA' : 'AGUARDANDO'}</span></div>
    <p className="analysis-description">Pesquise um jogador público no Chess.com ou Lichess. O K-Chess carrega a partida e executa Stockfish 20dev localmente, atualizando as avaliações e as cinco melhores linhas conforme novas posições chegam.</p>
    <div className="live-search-row">
      <label>Plataforma<select value={platform} onChange={event => setPlatform(event.target.value as Platform)} disabled={searching || streaming}><option value="lichess">Lichess.org</option><option value="chesscom">Chess.com</option></select></label>
      <label>Nickname<input value={username} onChange={event => setUsername(event.target.value)} placeholder="Nome de usuário" maxLength={30} disabled={searching || streaming}/></label>
      <button className="gold-button" onClick={searchPlayer} disabled={searching || !username.trim()}><Search size={14}/>{searching ? 'Pesquisando…' : 'Pesquisar jogador'}</button>
    </div>
    <div className="live-feed-status" role="status">{status}</div>
    <BoardCapturePanel onPosition={handleCapturePosition}/>
    {error && <div className="engine-error" role="alert">{error}</div>}
    {games.length > 0 && <div className="live-analysis-games"><b>Partidas públicas encontradas</b>{games.map(game => <button key={game.id} onClick={() => selectArchivedGame(game)} className={selectedGame?.id === game.id ? 'selected' : ''}><span><strong>{game.white} × {game.black}</strong><small>{game.date} · {game.timeControl} · {game.result}</small></span><ExternalLink size={14}/></button>)}</div>}
    {snapshot && <div className="live-analysis-layout">
      <div className="live-analysis-board-column">
        <div className="live-player-line"><b>{snapshot.black}</b><span>PRETAS</span></div>
        <div className="live-analysis-board-wrap">
          {board && <div className="live-analysis-board">{board.flat().map((piece, index) => <div key={index} className={((Math.floor(index / 8) + index % 8) % 2 ? 'dark' : 'light')}>{piece ? <img className={`live-piece-image ${piece.color === 'w' ? 'white-piece' : 'black-piece'}`} src={`${neoPieceBase}${piece.color}${piece.type}.png`} alt="" draggable={false}/> : null}</div>)}
          <svg className="live-analysis-arrows" viewBox="0 0 100 100" preserveAspectRatio="none">{arrowLines.map(line => { const move = uciMove(line.pv[0]); const from = squareCenter(move.slice(0, 2)); const to = squareCenter(move.slice(2, 4)); const color = arrowColors[Math.min(4, line.multipv - 1)]; return <g key={line.multipv} opacity={1 - (line.multipv - 1) * .12}><defs><marker id={`live-arrow-${line.multipv}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 z" fill={color}/></marker></defs><line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth="1.45" strokeLinecap="round" markerEnd={`url(#live-arrow-${line.multipv})`}/></g> })}</svg></div>}
        </div>
        <div className="live-player-line"><b>{snapshot.white}</b><span>BRANCAS</span></div>
        <div className="live-game-meta"><span>{snapshot.source} · {snapshot.gameId}</span>{snapshot.url && <a href={snapshot.url} target="_blank" rel="noreferrer">Abrir partida <ExternalLink size={12}/></a>}</div>
        <div className="live-move-list"><b>LANCES DA PARTIDA</b><div>{moveList.length ? Array.from({ length: Math.ceil(moveList.length / 2) }, (_, index) => <span key={index}><i>{index + 1}.</i> {moveList[index * 2]} <strong>{moveList[index * 2 + 1] ?? ''}</strong></span>) : <small>Aguardando lances do provedor.</small>}</div></div>
      </div>
      <div className="live-engine-column">
        <div className="live-eval-card"><small>AVALIAÇÃO STOCKFISH</small><strong>{scoreText(best)}</strong><span>{best ? `Profundidade ${best.depth} · ${best.timeMs ?? 0} ms` : 'Aguardando cálculo da engine'}</span><div className="live-precision"><small>PRECISÃO DO ÚLTIMO LANCE</small><b>{accuracy === null ? '—' : `${accuracy}/100`}</b><span>{accuracyLabel}</span></div></div>
        <div className="live-pv-list"><b>AS 5 MELHORES JOGADAS</b>{Array.from({ length: 5 }, (_, index) => { const line = lines.find(item => item.multipv === index + 1); const move = line?.pv[0] ?? ''; return <div key={index} className={`live-pv-row pv-rank-${index + 1}`}><i>{index + 1}</i><span>{line ? move.slice(0, 2) + ' → ' + move.slice(2, 4) : '—'}</span><b>{line ? scoreText(line) : '—'}</b><small>{line ? `D${line.depth}` : '—'}</small></div> })}</div>
        <div className="live-engine-settings">
          <div className="live-settings-heading"><b><Cpu size={14}/> CONFIGURAÇÃO DA ENGINE</b><button className={engineReady ? 'engine-stop' : 'gold-button'} onClick={engineReady ? stopEngine : startEngine} disabled={engineLoading || !fen}>{engineLoading ? 'Iniciando…' : engineReady ? <><StopIcon size={13}/> Parar</> : 'Iniciar Stockfish'}</button></div>
          <label>Classificação da IA<select value={strengthMode} onChange={event => setStrengthMode(event.target.value as StrengthMode)} disabled={engineReady}><option value="elo">Elo interno</option><option value="level">Nível (Skill Level)</option></select></label>
          {strengthMode === 'elo' ? <label>Elo interno <b>{elo}</b><input type="range" min="1320" max="3190" step="10" value={elo} onChange={event => setElo(Number(event.target.value))} disabled={engineReady}/></label> : <label>Nível <b>{skill}/20</b><input type="range" min="0" max="20" value={skill} onChange={event => setSkill(Number(event.target.value))} disabled={engineReady}/></label>}
          <label>Precisão máxima da IA <b>{maxAccuracy}%</b><input aria-label="Precisão máxima da IA" type="range" min="0" max="100" step="1" value={maxAccuracy} onChange={event => { const value = Number(event.target.value); setMaxAccuracy(value); try { localStorage.setItem('korczak-chess.live.max-accuracy.v1', String(value)) } catch { /* armazenamento opcional */ } }} disabled={engineReady}/></label>
          <small className="live-strength-cap-note">O limite reduz a força efetiva do Stockfish: em 100%, usa a força configurada; abaixo disso, ativa UCI_LimitStrength e reduz Elo e Skill Level proporcionalmente. É um teto de força, não uma garantia de porcentagem exata de acertos.</small>
          <label>Hash <b>{hash} MB</b><select value={hash} onChange={event => setHash(Number(event.target.value))} disabled={engineReady}><option value="16">16 MB</option><option value="32">32 MB</option><option value="64">64 MB</option></select></label>
          <label>MultiPV <b>{multiPv}</b><select value={multiPv} onChange={event => setMultiPv(Number(event.target.value))} disabled={engineReady}>{[1,2,3,4,5].map(value => <option key={value} value={value}>{value} linha(s)</option>)}</select></label>
          <label>Modo de busca<select value={budgetMode} onChange={event => setBudgetMode(event.target.value as BudgetMode)} disabled={engineReady}><option value="depth">Profundidade</option><option value="time">Tempo</option></select></label>
          {budgetMode === 'depth' ? <label>Profundidade <b>{depth}</b><input type="range" min="5" max="50" value={depth} onChange={event => setDepth(Number(event.target.value))} disabled={engineReady}/></label> : <label>Tempo por posição <b>{(moveTime / 1000).toFixed(1)}s</b><input type="range" min="100" max="5000" step="100" value={moveTime} onChange={event => setMoveTime(Number(event.target.value))} disabled={engineReady}/></label>}
          <small>Hash máximo disponibilizado nesta build: 64 MB. As opções de força são mutuamente exclusivas: Elo interno ou nível, nunca ambos.</small>
        </div>
        {platform === 'lichess' && snapshot.source === 'Lichess' && snapshot.status === 'started' && <div className="live-stream-controls"><span><Radio size={13}/> Feed Lichess · atraso oficial de 3 lances</span><button className="engine-secondary" onClick={streaming ? stopStream : startLichessStream} disabled={false}>{streaming ? 'Parar feed' : 'Acompanhar posições'}</button></div>}
      </div>
    </div>}
    <div className="live-analysis-legend">{['Melhor lance','2ª melhor','3ª melhor','4ª melhor','5ª melhor'].map((label,index)=><span key={label}><i style={{ background: arrowColors[index] }}/>{label}</span>)}</div>
    <small className="analysis-footnote">O Stockfish 20dev executa localmente e não envia lances à plataforma. O feed público do Lichess é intencionalmente atrasado em três lances. A API pública do Chess.com não fornece posição de partidas em andamento, portanto a integração Chess.com pesquisa partidas arquivadas e não pode prometer análise ao vivo nelas. A precisão exibida é uma estimativa interna baseada na variação da avaliação, não é a precisão oficial do provedor.</small>
  </section>
}
