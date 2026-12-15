import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { Activity, ChevronLeft, ChevronRight, Play, Square } from 'lucide-react'
import { UciEngine, type EngineLine } from '../engine/uci'
import { scoreLabel } from '../analysis/classify'
import { setLichessLiveStreamActive } from './public-games'

const pieceGlyph: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
type FeedEvent = { t?: string; d?: { fen?: string; id?: string; orientation?: string; lm?: string; players?: Array<{ name?: string; color?: string }> } }

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { window.clearTimeout(timer); resolve() }, { once: true })
  })
}

export default function LiveEngine() {
  const [active, setActive] = useState(false)
  const [status, setStatus] = useState('Parado')
  const [fen, setFen] = useState('')
  const [gameId, setGameId] = useState('')
  const [evaluation, setEvaluation] = useState('Aguardando posição')
  const [depth, setDepth] = useState(0)
  const [error, setError] = useState('')
  const [positions, setPositions] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const engineRef = useRef<UciEngine | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const activeRef = useRef(false)
  const lastFenRef = useRef('')
  const lastGameIdRef = useRef('')
  const positionCountRef = useRef(0)

  const stop = () => {
    activeRef.current = false
    setLichessLiveStreamActive(false)
    abortRef.current?.abort()
    abortRef.current = null
    engineRef.current?.dispose()
    engineRef.current = null
    setActive(false)
    setStatus('Parado')
  }

  useEffect(() => () => {
    activeRef.current = false
    setLichessLiveStreamActive(false)
    abortRef.current?.abort()
    engineRef.current?.dispose()
  }, [])

  const start = async () => {
    if (active) return
    setError(''); setEvaluation('Aguardando posição'); setDepth(0); setPositions([]); setHistoryIndex(-1); lastFenRef.current = ''; lastGameIdRef.current = ''; positionCountRef.current = 0
    activeRef.current = true
    setLichessLiveStreamActive(true)
    setActive(true); setStatus('Preparando Stockfish...')
    const controller = new AbortController()
    abortRef.current = controller
    let engine: UciEngine | null = null
    try {
      engine = new UciEngine()
      engineRef.current = engine
      await engine.initialize()
      if (!activeRef.current) return
      await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 32, multiPv: 1, threads: 1 })
      engine.onLine((line: EngineLine) => {
        if (line.type === 'info' && line.multipv === 1) {
          setEvaluation(scoreLabel(line.score, line.mate))
          setDepth(line.depth)
        }
        if (line.type === 'error') setError(line.message)
      })
      let failures = 0
      while (activeRef.current) {
        try {
          setStatus(failures ? 'Reconectando ao feed público...' : 'Conectando ao feed público do Lichess...')
          const response = await fetch('https://lichess.org/api/tv/feed', { signal: controller.signal, headers: { Accept: 'application/x-ndjson' } })
          if (response.status === 429) throw new Error('HTTP 429: aguarde 60 segundos antes de reconectar.')
          if (!response.ok) throw new Error(`Feed Lichess indisponível (HTTP ${response.status}).`)
          if (!response.body) throw new Error('Este navegador não oferece leitura de stream HTTP.')
          setStatus('Recebendo partidas públicas')
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          while (activeRef.current) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() ?? ''
            for (const raw of lines) {
              if (!raw.trim()) continue
              let event: FeedEvent
              try { event = JSON.parse(raw) as FeedEvent } catch { continue }
              const data = event.d
              if (!data?.fen) continue
              try { new Chess(data.fen) } catch { continue }
              failures = 0
              setError('')
              setFen(data.fen)
              if (data.id && lastGameIdRef.current !== data.id) {
                lastGameIdRef.current = data.id
                lastFenRef.current = ''
                setGameId(data.id)
                setPositions([])
                setHistoryIndex(-1)
                positionCountRef.current = 0
              }
              if (lastFenRef.current !== data.fen) {
                lastFenRef.current = data.fen
                positionCountRef.current = Math.min(200, positionCountRef.current + 1)
                setPositions(previous => [...previous.slice(-199), data.fen!])
                setHistoryIndex(positionCountRef.current - 1)
              }
              engine.analyze(data.fen, { mode: 'time', moveTimeMs: 900 })
            }
          }
          if (activeRef.current) {
            failures += 1
            setStatus('Feed interrompido. Tentando reconectar...')
            await wait(3000, controller.signal)
          }
        } catch (reason) {
          if (!activeRef.current || (reason instanceof DOMException && reason.name === 'AbortError')) break
          failures += 1
          const message = reason instanceof Error ? reason.message : 'Falha no acompanhamento ao vivo.'
          setError(message)
          if (failures > 5) throw new Error('Não foi possível restabelecer o feed após cinco tentativas. ' + message)
          setStatus(message.includes('429') ? 'Limite do provedor. Pausa obrigatória de 60 segundos.' : 'Conexão interrompida. Nova tentativa automática.')
          await wait(message.includes('429') ? 60000 : 3000, controller.signal)
        }
      }
    } catch (reason) {
      if (activeRef.current && !(reason instanceof DOMException && reason.name === 'AbortError')) {
        setError(reason instanceof Error ? reason.message : 'Falha no acompanhamento ao vivo.')
        setStatus('Conexão encerrada')
      }
    } finally {
      setLichessLiveStreamActive(false)
      if (engineRef.current === engine) { engine.dispose(); engineRef.current = null }
      if (activeRef.current) { activeRef.current = false; setActive(false) }
    }
  }

  const visibleFen = historyIndex >= 0 && positions[historyIndex] ? positions[historyIndex] : fen
  const board = visibleFen ? new Chess(visibleFen).board() : null
  const inspectPosition = (index: number) => {
    const selectedFen = positions[index]
    if (!selectedFen) return
    setHistoryIndex(index)
    engineRef.current?.analyze(selectedFen, { mode: 'time', moveTimeMs: 900 })
  }

  return <section className="live-engine" aria-labelledby="live-engine-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> STOCKFISH · LIVE</span><h3 id="live-engine-title">Análise simultânea ao vivo</h3></div><span className="live-readonly">READ-ONLY</span></div>
    <p className="analysis-description">Acompanha o feed oficial de partidas do Lichess, reconstrói cada posição recebida e analisa com Stockfish 20dev. Não envia lances nem interage com partidas externas.</p>
    <div className="live-controls"><button className={active ? 'engine-stop' : 'gold-button'} onClick={active ? stop : start}>{active ? <><Square size={13}/> Parar análise</> : <><Play size={14}/> Iniciar Engine Live</>}</button><span className="live-feed-status">{status}</span></div>
    {error && <div className="engine-error" role="alert">{error}</div>}
    {visibleFen && <div className="live-engine-result"><div><small>PARTIDA LICHESS</small><b>{gameId || 'Transmissão em andamento'}</b></div><div><small>AVALIAÇÃO DA POSIÇÃO</small><strong>{evaluation}</strong><small>Profundidade {depth}</small></div><pre>{visibleFen}</pre>{board && <div className="live-mini-board" aria-label="Posição ao vivo">{board.flat().map((piece, index) => <span key={index} className={(Math.floor(index / 8) + index % 8) % 2 ? 'dark' : 'light'}>{piece ? pieceGlyph[piece.type] : ''}</span>)}</div>}<div className="live-history-controls"><button className="engine-secondary" onClick={() => inspectPosition(Math.max(0, historyIndex - 1))} disabled={historyIndex <= 0}><ChevronLeft size={13}/> Posição anterior</button><span>{Math.max(0, historyIndex + 1)} / {positions.length} posições recebidas</span><button className="engine-secondary" onClick={() => inspectPosition(Math.min(positions.length - 1, historyIndex + 1))} disabled={historyIndex < 0 || historyIndex >= positions.length - 1}>Próxima posição <ChevronRight size={13}/></button></div></div>}
    <small className="analysis-footnote">A conexão tenta se recuperar automaticamente. Em HTTP 429, respeita uma pausa de 60 segundos conforme as orientações do Lichess. A análise local pode atrasar em dispositivos modestos; avaliações são informativas, não oficiais.</small>
  </section>
}
