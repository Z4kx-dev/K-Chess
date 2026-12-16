import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { Activity, Play, Square } from 'lucide-react'
import { fetchLichessCurrentGame, fetchLichessGamePgn, streamLichessGame, type LichessCurrentGame, type LichessPlayer, type LichessPositionUpdate } from './lichess-api'

type Props = { onAnalyzePgn: (pgn: string) => void }
const glyph: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }

function playerName(player?: LichessPlayer) {
  if (!player || typeof player !== 'object') return 'Jogador'
  return player.user?.name ?? player.name ?? 'Jogador'
}

function clockLabel(value?: number) {
  if (typeof value !== 'number') return '—'
  const seconds = Math.max(0, Math.floor(value / 100))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function PublicGameMonitor({ onAnalyzePgn }: Props) {
  const [username, setUsername] = useState('')
  const [game, setGame] = useState<LichessCurrentGame | null>(null)
  const [fen, setFen] = useState('')
  const [lastMove, setLastMove] = useState('')
  const [clocks, setClocks] = useState<{ white?: number; black?: number }>({})
  const [positions, setPositions] = useState(0)
  const [status, setStatus] = useState('Aguardando usuário')
  const [error, setError] = useState('')
  const [pgn, setPgn] = useState('')
  const [loading, setLoading] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => {
    controllerRef.current?.abort()
    controllerRef.current = null
  }, [])

  const stop = () => {
    controllerRef.current?.abort()
    controllerRef.current = null
    setLoading(false)
    setStatus('Acompanhamento parado')
  }

  const start = async () => {
    if (loading || !username.trim()) return
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError('')
    setPgn('')
    setFen('')
    setPositions(0)
    setLastMove('')
    setStatus('Consultando partida pública...')
    try {
      const snapshot = await fetchLichessCurrentGame(username, controller.signal)
      if (controller.signal.aborted) return
      setGame(snapshot)
      const initial = snapshot.initialFen && snapshot.initialFen !== 'startpos' ? snapshot.initialFen : new Chess().fen()
      setFen(initial)
      const isFinished = snapshot.status !== 'started' && snapshot.status !== 'created'
      if (isFinished) {
        setStatus('Partida concluída. Obtendo PGN...')
        const completedPgn = snapshot.pgn || await fetchLichessGamePgn(snapshot.id, controller.signal)
        if (!controller.signal.aborted) {
          setPgn(completedPgn)
          setStatus('Partida concluída · pronta para análise')
        }
        return
      }
      setStatus('Partida encontrada · recebendo posições com atraso oficial de 3 lances')
      let streamFinished = false
      try {
        const result = await streamLichessGame(snapshot.id, (position: LichessPositionUpdate) => {
          if (controller.signal.aborted) return
          try { new Chess(position.fen) } catch { return }
          setFen(position.fen)
          setLastMove(position.lastMove ?? '')
          setClocks({ white: position.whiteClock, black: position.blackClock })
          setPositions(count => count + 1)
        }, controller.signal)
        streamFinished = result.finished
      } catch (reason) {
        // The game can finish between the current-game lookup and stream opening.
        if (controller.signal.aborted) return
        const message = reason instanceof Error ? reason.message : ''
        if (!message.includes('HTTP 404')) throw reason
        streamFinished = true
      }
      if (controller.signal.aborted) return
      if (streamFinished) {
        setStatus('Partida encerrada · obtendo PGN final...')
        const completedPgn = await fetchLichessGamePgn(snapshot.id, controller.signal)
        if (!controller.signal.aborted) {
          setPgn(completedPgn)
          setStatus('Partida concluída · pronta para análise')
        }
      } else {
        setStatus('Transmissão encerrada pelo provedor')
      }
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'Não foi possível acompanhar a partida.')
        setStatus('Falha na integração pública')
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  let board: ReturnType<Chess['board']> | null = null
  if (fen) {
    try { board = new Chess(fen).board() } catch { board = null }
  }
  const white = playerName(game?.players?.white)
  const black = playerName(game?.players?.black)

  return <section className="live-engine public-game-monitor" aria-labelledby="public-game-monitor-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> API PÚBLICA · LICHESS</span><h3 id="public-game-monitor-title">Acompanhar partida por usuário</h3></div><span className="live-readonly">SEM LOGIN</span></div>
    <p className="analysis-description">Informe um usuário público do Lichess. A API retorna a partida atual ou a última concluída, sem senha ou token. Partidas em andamento chegam com atraso oficial de três lances.</p>
    <div className="live-controls">
      <label>Usuário Lichess<input value={username} onChange={event => setUsername(event.target.value)} placeholder="Ex.: thibault" maxLength={30} disabled={loading}/></label>
      <button className={loading ? 'engine-stop' : 'gold-button'} onClick={loading ? stop : start} disabled={!loading && !username.trim()}>{loading ? <><Square size={13}/> Parar</> : <><Play size={14}/> Acompanhar</>}</button>
      <span className="live-feed-status">{status}</span>
    </div>
    {error && <div className="engine-error" role="alert">{error}</div>}
    {game && <div className="live-engine-result">
      <div><small>PARTIDA PÚBLICA</small><b>{white} × {black}</b><small>{game.speed ?? 'Xadrez'} · {game.rated ? 'Ranqueada' : 'Casual'} · {game.id}</small></div>
      <div><small>POSIÇÕES RECEBIDAS</small><strong>{positions}</strong><small>Último lance: {lastMove || '—'}</small></div>
      {board && <div className="live-mini-board" aria-label="Posição atual da partida">{board.flat().map((piece, index) => <span key={index} className={(Math.floor(index / 8) + index % 8) % 2 ? 'dark' : 'light'}>{piece ? glyph[piece.type] : ''}</span>)}</div>}
      <div className="live-history-controls"><span>Relógio branco: {clockLabel(clocks.white)}</span><span>Relógio preto: {clockLabel(clocks.black)}</span></div>
      {pgn && <div className="provider-pgn"><div><b>PGN final disponível</b><button className="gold-button" onClick={() => onAnalyzePgn(pgn)}>Enviar para Análise</button></div><pre>{pgn}</pre></div>}
    </div>}
    <small className="analysis-footnote">A API pública do Lichess aplica atraso de três lances para reduzir o uso indevido durante partidas. O K-Chess não oferece sugestões de engine durante partidas em andamento. Quando a partida termina, o PGN pode ser enviado à área de análise.</small>
  </section>
}
