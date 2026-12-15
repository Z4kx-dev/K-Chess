import { useEffect, useRef, useState } from 'react'
import { MonitorUp, Square, ScanEye } from 'lucide-react'
import { ScreenCaptureController, type CaptureStatus } from './capture'

const statusLabels: Record<CaptureStatus, string> = {
  idle: 'Aguardando autorização',
  requesting: 'Aguardando seleção no navegador',
  capturing: 'Capturando tela',
  ended: 'Captura encerrada',
  error: 'Captura indisponível',
}

export default function ScreenRecognitionPanel() {
  const preview = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ScreenCaptureController | null>(null)
  const [status, setStatus] = useState<CaptureStatus>('idle')
  const [message, setMessage] = useState('')
  const [frames, setFrames] = useState(0)

  useEffect(() => () => controller.current?.stop(), [])

  const start = async () => {
    controller.current?.stop()
    setMessage('')
    setFrames(0)
    const session = new ScreenCaptureController({
      intervalMs: 250,
      onStatus: (next, detail) => {
        setStatus(next)
        if (detail) setMessage(detail)
      },
      onFrame: ({ image }) => {
        const canvas = preview.current
        if (!canvas) return
        canvas.width = image.width
        canvas.height = image.height
        canvas.getContext('2d')?.putImageData(image, 0, 0)
        setFrames(count => count + 1)
      },
    })
    controller.current = session
    try {
      await session.start()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível iniciar a captura.')
    }
  }

  const stop = () => {
    controller.current?.stop()
    controller.current = null
  }

  return <section className="screen-recognition-panel" id="screen-recognition" aria-labelledby="screen-recognition-title">
    <div className="analysis-heading">
      <div><span className="engine-kicker"><ScanEye size={14}/> SCREEN RECOGNITION · EXPERIMENTAL</span><h2 id="screen-recognition-title">Análise por leitura de tela</h2></div>
      <span className={status === 'capturing' ? 'screen-capture-state active' : 'screen-capture-state'}>{statusLabels[status]}</span>
    </div>
    <p className="analysis-description">Compartilhe uma aba ou janela do navegador. A captura acontece localmente e não envia imagens a servidores. O reconhecimento das peças, a reconstrução FEN e as setas da engine serão conectados nas próximas etapas desta implementação independente.</p>
    <div className="screen-capture-actions">
      {status === 'capturing' || status === 'requesting'
        ? <button className="engine-stop" onClick={stop}><Square size={14}/> Encerrar captura</button>
        : <button className="gold-button engine-start" onClick={start}><MonitorUp size={16}/> Selecionar tela ou aba</button>}
      <span>{frames.toLocaleString('pt-BR')} quadros recebidos</span>
    </div>
    <div className="screen-preview">
      <canvas ref={preview} aria-label="Pré-visualização local da tela compartilhada"/>
      {status !== 'capturing' && <div className="screen-preview-empty"><MonitorUp size={24}/><b>Nenhuma tela compartilhada</b><span>Selecione a aba do Chess.com ou Lichess no seletor do navegador.</span></div>}
    </div>
    {message && <div className="engine-error" role="status">{message}</div>}
    <small className="analysis-footnote">Use em estudo, análise pós-jogo ou ambientes em que assistência externa seja permitida. O Korczak Chess não executa lances nem interage com a partida.</small>
  </section>
}
