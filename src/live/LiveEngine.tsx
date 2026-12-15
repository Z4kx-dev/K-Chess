import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { Activity, Play, Square } from 'lucide-react'
import { UciEngine, type EngineLine } from '../engine/uci'
import { scoreLabel } from '../analysis/classify'

const pieceGlyph: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }

type FeedEvent = { t?: string; d?: { fen?: string; id?: string; orientation?: string; lm?: string; players?: Array<{ name?: string; color?: string }> } }

export default function LiveEngine() {
  const [active, setActive] = useState(false)
  const [status, setStatus] = useState('Parado')
  const [fen, setFen] = useState('')
  const [gameId, setGameId] = useState('')
  const [evaluation, setEvaluation] = useState('Aguardando posição')
  const [depth, setDepth] = useState(0)
  const [error, setError] = useState('')
  const engineRef = useRef<UciEngine | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const activeRef = useRef(false)

  const stop = () => {
    activeRef.current = false
    abortRef.current?.abort()
    abortRef.current = null
    engineRef.current?.dispose()
    engineRef.current = null
    setActive(false)
    setStatus('Parado')
  }

  useEffect(() => () => {
    activeRef.current = false
    abortRef.current?.abort()
    engineRef.current?.dispose()
  }, [])

  const start = async () => {
    if (active) return
    setError(''); setEvaluation('Aguardando posição'); setDepth(0)
    activeRef.current = true
    setActive(true); setStatus('Conectando ao feed público do Lichess...')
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
      const response = await fetch('https://lichess.org/api/tv/feed', { signal: controller.signal, headers: { Accept: 'application/x-ndjson' } })
      if (!response.ok) throw new Error(response.status === 429 ? 'Lichess limitou o feed. Aguarde um minuto antes de reconectar.' : `Feed Lichess indisponível (HTTP ${response.status}).`)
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
          setFen(data.fen)
          if (data.id) setGameId(data.id)
          engine.analyze(data.fen, { mode: 'time', moveTimeMs: 900 })
        }
      }
      if (activeRef.current) setStatus('Feed encerrado pelo provedor')
    } catch (reason) {
      if (activeRef.current && !(reason instanceof DOMException && reason.name === 'AbortError')) {
        setError(reason instanceof Error ? reason.message : 'Falha no acompanhamento ao vivo.')
        setStatus('Conexão interrompida')
      }
    } finally {
      if (engineRef.current === engine) { engine.dispose(); engineRef.current = null }
      if (activeRef.current) { activeRef.current = false; setActive(false) }
    }
  }

  const board = fen ? new Chess(fen).board() : null
  return <section className="live-engine" aria-labelledby="live-engine-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Activity size={14}/> STOCKFISH · LIVE</span><h3 id="live-engine-title">Análise simultânea ao vivo</h3></div><span className="live-readonly">READ-ONLY</span></div>
    <p className="analysis-description">Acompanha o feed oficial de partidas do Lichess, reconstrói a posição recebida e analisa cada atualização com Stockfish 20dev. Não envia lances nem interage com as partidas.</p>
    <div className="live-controls"><button className={active ? 'engine-stop' : 'gold-button'} onClick={active ? stop : start}>{active ? <><Square size={13}/> Parar análise</> : <><Play size={14}/> Iniciar Engine Live</>}</button><span className="live-feed-status">{status}</span></div>
    {error && <div className="engine-error" role="alert">{error}</div>}
    {fen && <div className="live-engine-result"><div><small>PARTIDA LICHESS</small><b>{gameId || 'Transmissão em andamento'}</b></div><div><small>AVALIAÇÃO DAS BRANCAS</small><strong>{evaluation}</strong><small>Profundidade {depth}</small></div><pre>{fen}</pre>{board && <div className="live-mini-board" aria-label="Posição ao vivo">{board.flat().map((piece, index) => <span key={index} className={(Math.floor(index / 8) + index % 8) % 2 ? 'dark' : 'light'}>{piece ? (pieceGlyph[piece.type] ?? '') : ''}</span>)}</div>}</div>}
    <small className="analysis-footnote">A disponibilidade depende do feed público do Lichess e do suporte do navegador a streaming HTTP. A análise local pode apresentar atraso em dispositivos modestos; a avaliação é informativa, não oficial.</small>
  </section>
}
