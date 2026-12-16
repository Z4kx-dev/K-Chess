import { useCallback, useEffect, useRef, useState } from 'react'
import type { Recognizer } from '@scoriiu/fenshot'
import { Camera, CameraOff, ImageUp, Radio, ShieldCheck, ClipboardCopy, Download } from 'lucide-react'
import { BoardReconstructor, STANDARD_START_FEN } from './board-reconstruction'

type CaptureUpdate = { fen: string; pgn: string; history: string[]; move: string; san: string; initial: boolean }
type Props = { onPosition: (update: CaptureUpdate) => void }

const BASE = import.meta.env.BASE_URL
const recognizerOptions = {
  modelUrl: `${BASE}vision/chess-tiles-v2.onnx`,
  wasmPaths: `${BASE}vision/ort/`,
}

export default function BoardCapturePanel({ onPosition }: Props) {
  const [mode, setMode] = useState<'fen' | 'pgn'>('fen')
  const [seedFen, setSeedFen] = useState(STANDARD_START_FEN)
  const [seedPgn, setSeedPgn] = useState('')
  const [intervalMs, setIntervalMs] = useState(0)
  const [capturing, setCapturing] = useState(false)
  const [status, setStatus] = useState('Configure a posição-base e inicie a captura.')
  const [error, setError] = useState('')
  const [lastConfidence, setLastConfidence] = useState<number | null>(null)
  const [lastMove, setLastMove] = useState('')
  const [lastScanMs, setLastScanMs] = useState<number | null>(null)
  const [currentPgn, setCurrentPgn] = useState('')
  const [supported, setSupported] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const recognizerRef = useRef<Promise<Recognizer> | null>(null)
  const reconstructorRef = useRef<BoardReconstructor | null>(null)
  const activeRef = useRef(false)
  const busyRef = useRef(false)
  const candidateRef = useRef('')
  const processedRef = useRef('')
  const boardRegionRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null)
  const fixedScannerRef = useRef<import('./fixed-board-scanner').FixedBoardScanner | null>(null)
  const lastMetricUpdateRef = useRef(0)
  const onPositionRef = useRef(onPosition)

  useEffect(() => { onPositionRef.current = onPosition }, [onPosition])

  const getRecognizer = useCallback(async () => {
    if (!recognizerRef.current) {
      recognizerRef.current = import('@scoriiu/fenshot').then(({ createRecognizer }) => createRecognizer(recognizerOptions))
    }
    return recognizerRef.current
  }, [])

  const stopCapture = useCallback(() => {
    activeRef.current = false
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCapturing(false)
    setStatus('Captura pausada.')
  }, [])

  useEffect(() => () => {
    activeRef.current = false
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    streamRef.current?.getTracks().forEach(track => track.stop())
  }, [])

  const prepareReconstructor = () => {
    if (mode === 'pgn' && !seedPgn.trim()) throw new Error('Cole um PGN inicial ou selecione a posição inicial.')
    if (mode === 'fen' && !seedFen.trim()) throw new Error('Informe a FEN completa da posição-base.')
    return new BoardReconstructor(mode === 'pgn' ? { pgn: seedPgn } : { fen: seedFen })
  }

  const publishResult = (result: ReturnType<BoardReconstructor['accept']>) => {
    if (result.kind === 'baseline') {
      setLastMove('Posição-base sincronizada')
      setCurrentPgn(result.pgn)
      setStatus(result.terminal ? `Partida encerrada: ${result.terminal}.` : result.claimable?.length ? `Posição sincronizada. Empate reivindicável: ${result.claimable.join(', ')}.` : 'Tabuleiro sincronizado. Aguardando um lance legal.')
      onPositionRef.current({ fen: result.fen, pgn: result.pgn, history: result.history, move: '', san: '', initial: true })
      return
    }
    if (result.kind === 'move') {
      setLastMove(`${result.san} · ${result.move}`)
      setCurrentPgn(result.pgn)
      setStatus(result.terminal ? `Partida encerrada: ${result.terminal}.` : result.claimable?.length ? `Lance ${result.san} validado. Empate reivindicável: ${result.claimable.join(', ')}.` : `Lance validado: ${result.san}. PGN atualizado.`)
      onPositionRef.current({ fen: result.fen, pgn: result.pgn, history: result.history, move: result.move, san: result.san, initial: false })
      return
    }
    if (result.kind === 'terminal') {
      setStatus(`Partida encerrada: ${result.reason}.`)
      return
    }
    if (result.kind === 'ambiguous') {
      setError(`Leitura ambígua: ${result.candidates.join(', ')}. Nenhum lance foi aplicado.`)
      setStatus('Aguardando uma leitura visual inequívoca.')
      return
    }
    if (result.kind === 'desync') {
      setError(result.reason)
      setStatus('Sincronização interrompida. A posição não foi enviada à engine.')
    }
  }

  const scanSource = async (source: ImageBitmap | File) => {
    const recognizer = await getRecognizer()
    const result = await recognizer.recognize(source)
    if (!result) throw new Error('Nenhum tabuleiro foi encontrado na imagem.')
    setLastConfidence(Math.round(result.minConfidence * 100))
    if (!result.plausible || !result.reliable) {
      throw new Error(`Leitura visual não confiável (confiança mínima ${Math.round(result.minConfidence * 100)}%). Nenhuma posição foi aceita.`)
    }
    return result
  }

  const startCapture = async () => {
    if (capturing || activeRef.current) return
    setError('')
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setSupported(false)
      setStatus('Este navegador não oferece captura contínua de tela. Use a opção de imagem para importar capturas.')
      return
    }
    try {
      const reconstructor = prepareReconstructor()
      reconstructorRef.current = reconstructor
      setCurrentPgn(reconstructor.currentPgn)
      candidateRef.current = ''
      processedRef.current = ''
      boardRegionRef.current = null
      fixedScannerRef.current = null
      const recognizer = await getRecognizer()
      recognizer.warmUp()
      setStatus('Solicitando permissão para compartilhar a tela…')
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 120, max: 180 } },
        audio: false,
      })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) throw new Error('Pré-visualização de captura indisponível.')
      video.srcObject = stream
      await video.play()
      activeRef.current = true
      setCapturing(true)
      setStatus('Captura ativa. Selecione a tela ou aba que contém o tabuleiro.')
      stream.getVideoTracks()[0]?.addEventListener('ended', stopCapture, { once: true })

      const scan = async () => {
        if (!activeRef.current || busyRef.current) return
        busyRef.current = true
        const scanStartedAt = performance.now()
        try {
          const region = boardRegionRef.current
          const bitmap = region
            ? await createImageBitmap(video, region.x, region.y, region.width, region.height)
            : await createImageBitmap(video)
          let result: Awaited<ReturnType<typeof scanSource>>
          try {
            if (region && fixedScannerRef.current) {
              result = await fixedScannerRef.current.scan(bitmap)
            } else {
              result = await scanSource(bitmap)
            }
            if (!region && result.frame) {
              const scaleX = video.videoWidth / result.frame.width
              const scaleY = video.videoHeight / result.frame.height
              const marginX = Math.round((result.corners.x1 - result.corners.x0) * scaleX * 0.035)
              const marginY = Math.round((result.corners.y1 - result.corners.y0) * scaleY * 0.035)
              const x = Math.max(0, Math.floor(result.corners.x0 * scaleX) - marginX)
              const y = Math.max(0, Math.floor(result.corners.y0 * scaleY) - marginY)
              const right = Math.min(video.videoWidth, Math.ceil(result.corners.x1 * scaleX) + marginX)
              const bottom = Math.min(video.videoHeight, Math.ceil(result.corners.y1 * scaleY) + marginY)
              if (right > x && bottom > y) {
                const nextRegion = { x, y, width: right - x, height: bottom - y }
                boardRegionRef.current = nextRegion
                const cropScaleX = Math.min(1, 1600 / Math.max(nextRegion.width, nextRegion.height))
                const cropScaleY = cropScaleX
                const { FixedBoardScanner } = await import('./fixed-board-scanner')
                fixedScannerRef.current = new FixedBoardScanner({
                  x0: result.corners.x0 * scaleX * cropScaleX - x * cropScaleX,
                  y0: result.corners.y0 * scaleY * cropScaleY - y * cropScaleY,
                  x1: result.corners.x1 * scaleX * cropScaleX - x * cropScaleX,
                  y1: result.corners.y1 * scaleY * cropScaleY - y * cropScaleY,
                })
              }
            }
          } finally { bitmap.close() }
          const scanDuration = Math.round(performance.now() - scanStartedAt)
          if (performance.now() - lastMetricUpdateRef.current >= 500) {
            lastMetricUpdateRef.current = performance.now()
            setLastScanMs(scanDuration)
          }
          const placement = result.placement
          if (processedRef.current !== placement && candidateRef.current !== placement) {
            candidateRef.current = placement
            const reconstructed = reconstructorRef.current?.accept(placement)
            if (reconstructed) {
              if (reconstructed.kind === 'baseline' || reconstructed.kind === 'move' || reconstructed.kind === 'unchanged') {
                processedRef.current = placement
                setError('')
              }
              publishResult(reconstructed)
            }
          }
        } catch (reason) {
          if (reason instanceof Error && !reason.message.includes('Nenhum tabuleiro')) setError(reason.message)
          setStatus('Não foi possível validar esta captura. O histórico foi preservado.')
          candidateRef.current = ''
        } finally {
          busyRef.current = false
          if (activeRef.current) timerRef.current = window.setTimeout(() => { void scan() }, Math.max(0, intervalMs - (performance.now() - scanStartedAt)))
        }
      }
      void scan()
    } catch (reason) {
      stopCapture()
      setError(reason instanceof Error ? reason.message : 'Não foi possível iniciar a captura de tela.')
      setStatus('Captura não iniciada.')
    }
  }

  const importImage = async (file?: File) => {
    if (!file) return
    setError('')
    try {
      const reconstructor = prepareReconstructor()
      reconstructorRef.current = reconstructor
      setCurrentPgn(reconstructor.currentPgn)
      const result = await scanSource(file)
      publishResult(reconstructor.accept(result.placement))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao reconhecer a imagem.')
    }
  }

  return <section className="board-capture-panel" aria-labelledby="board-capture-title">
    <div className="board-capture-heading">
      <div><span className="engine-kicker"><Radio size={13}/> LIVE BOARD CAPTURE</span><h3 id="board-capture-title">Captura visual do tabuleiro</h3></div>
      <span className={capturing ? 'capture-state capture-active' : 'capture-state'}>{capturing ? 'CAPTURANDO' : 'PARADA'}</span>
    </div>
    <p>Captura autorizada da tela, reconhecimento local por IA e reconstrução de lances legais. As imagens são processadas no navegador e não são enviadas a um servidor.</p>
    <div className="capture-seed">
      <div className="capture-seed-tabs">
        <button type="button" className={mode === 'fen' ? 'selected' : ''} onClick={() => setMode('fen')} disabled={capturing}>Posição-base FEN</button>
        <button type="button" className={mode === 'pgn' ? 'selected' : ''} onClick={() => setMode('pgn')} disabled={capturing}>Histórico PGN</button>
      </div>
      {mode === 'fen'
        ? <label>FEN completa da posição inicial<textarea value={seedFen} onChange={event => setSeedFen(event.target.value)} rows={2} disabled={capturing}/></label>
        : <label>PGN da partida até a posição atual<textarea value={seedPgn} onChange={event => setSeedPgn(event.target.value)} rows={3} placeholder={'[Event "Training"]\n\n1. e4 e5 2. Nf3 Nc6'} disabled={capturing}/></label>}
      <small>Para partidas já iniciadas, use a FEN completa ou o PGN anterior. A imagem não revela direitos de roque, en passant nem contadores. A leitura é aceita assim que o reconhecimento confiável corresponde a um único lance legal.</small>
    </div>
    <div className="capture-actions">
      <label>Intervalo entre leituras<select value={intervalMs} onChange={event => setIntervalMs(Number(event.target.value))} disabled={capturing}><option value="0">0 ms · contínuo, sem espera</option><option value="25">25 ms</option><option value="50">50 ms</option><option value="100">100 ms</option></select></label>
      {!capturing
        ? <button type="button" className="gold-button" onClick={startCapture}><Camera size={14}/> Iniciar captura contínua</button>
        : <button type="button" className="engine-stop" onClick={stopCapture}><CameraOff size={14}/> Parar captura</button>}
      <label className="capture-upload"><ImageUp size={14}/> Importar captura<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => { void importImage(event.target.files?.[0]); event.currentTarget.value = '' }} disabled={capturing}/></label>
    </div>
    <div className="capture-preview-wrap" hidden={!capturing}>
      <video ref={videoRef} muted playsInline autoPlay aria-label="Prévia da tela compartilhada"/>
    </div>
    <div className="capture-status" role="status">{status}</div>
    <div className="capture-pgn-actions">
      <button type="button" onClick={() => { if (!currentPgn) return; void (async () => { try { await navigator.clipboard.writeText(currentPgn); setStatus('PGN copiado.') } catch { setError('Não foi possível copiar o PGN neste navegador.') } })() }} disabled={!currentPgn}><ClipboardCopy size={13}/> Copiar PGN</button>
      <button type="button" onClick={() => { if (!currentPgn) return; const url = URL.createObjectURL(new Blob([currentPgn], { type: 'application/x-chess-pgn' })); const link = document.createElement('a'); link.href = url; link.download = 'k-chess-captura.pgn'; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000) }} disabled={!currentPgn}><Download size={13}/> Baixar PGN</button>
    </div>
    <div className="capture-metrics">
      <span><ShieldCheck size={13}/> Regras completas via chess.js</span>
      <span>Confiança mínima: {lastConfidence === null ? '—' : `${lastConfidence}%`}</span>
      <span>Tempo de leitura: {lastScanMs === null ? '—' : `${lastScanMs} ms`}</span>
      <span>Último lance: {lastMove || '—'}</span>
    </div>
    {error && <div className="engine-error" role="alert">{error}</div>}
    {!supported && <div className="capture-browser-note">A captura automática depende do suporte do navegador a getDisplayMedia. Em celulares, esse recurso pode não estar disponível; a importação de imagem continua disponível.</div>}
    <small className="capture-fairplay">Use somente em tabuleiros próprios, treino ou análise autorizada. Não use assistência de engine durante partidas competitivas em andamento.</small>
  </section>
}
