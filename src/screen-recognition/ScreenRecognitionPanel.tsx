import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { Chess } from 'chess.js'
import { Activity, Crosshair, MonitorUp, ScanEye, Square, Swords } from 'lucide-react'
import { UciEngine, type EngineLine, type SearchBudget } from '../engine/uci'
import { loadEnginePreferences, saveEnginePreferences, type EnginePreferences } from '../engine/storage'
import { classifyMoveDifficulty } from '../engine/move-difficulty'
import { ScreenCaptureController, type CaptureStatus } from './capture'
import { BoardPieceRecognizer, TemporalBoardConsensus, advancePosition, advancePositionFromEvidence, createSeedGame, isValidBoardRect, locateBoard, type BoardRect, refineBoardRect, type BoardVisualProfile } from './recognition'
import { OnnxScreenRecognizer } from './onnx-runtime'

const statusLabels: Record<CaptureStatus, string> = { idle: 'Aguardando autorização', requesting: 'Aguardando seleção no navegador', capturing: 'Capturando tela', ended: 'Captura encerrada', error: 'Captura indisponível' }
const arrowColors = ['#00D6A3','#FFB000','#4D9CFF','#C77DFF','#FF5C7A']
function maxScreenEngineThreads() {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2
  const mobile = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches
  return Math.max(1, Math.min(mobile ? 1 : 4, cores))
}
function arrowGeometry(from: {x:number;y:number}, to: {x:number;y:number}, boardSize: number) {
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1
  const cell=boardSize/8
  const startOffset=cell*.19,endOffset=cell*.31
  return {
    x1:from.x+dx/length*startOffset,y1:from.y+dy/length*startOffset,
    x2:to.x-dx/length*endOffset,y2:to.y-dy/length*endOffset,
  }
}
function squareCenter(square: string, rect: BoardRect, flipped: boolean) {
  const file=square.charCodeAt(0)-97, rank=Number(square[1])
  const col=flipped?7-file:file, row=flipped?rank-1:8-rank
  return {x:rect.x+(col+.5)*rect.size/8,y:rect.y+(row+.5)*rect.size/8}
}

function ScreenRecognitionPanel() {
  const canvasRef=useRef<HTMLCanvasElement>(null)
  const videoRef=useRef<HTMLVideoElement>(null)
  const controllerRef=useRef<ScreenCaptureController|null>(null)
  const latestImage=useRef<ImageData|null>(null)
  const rectRef=useRef<BoardRect|null>(null)
  const flippedRef=useRef(false)
  const enginePreferencesRef=useRef<EnginePreferences>(loadEnginePreferences())
  const budgetRef=useRef<SearchBudget>({mode:'depth',depth:loadEnginePreferences().depth})
  const recognizer=useRef(new BoardPieceRecognizer())
  const onnxRecognizer=useRef<OnnxScreenRecognizer|null>(null)
  const inferenceInFlight=useRef(false)
  const temporalConsensus=useRef(new TemporalBoardConsensus(5,3))
  const baselineConfirmedRef=useRef(false)
  const appliedEngineSettingsRef=useRef('')
  const gameRef=useRef<Chess>(createSeedGame())
  const engineRef=useRef<UciEngine|null>(null)
  const engineReadyRef=useRef(false)
  const rootFenRef=useRef('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  const lastPgn=useRef('')
  const selecting=useRef<{x:number;y:number}|null>(null)
  const autoLocateLastAttempt=useRef(0)
  const engineWarmupRef=useRef<Promise<void>|null>(null)
  const receivedFrameCount=useRef(0)
  const [status,setStatus]=useState<CaptureStatus>('idle')
  const [message,setMessage]=useState('')
  const [frames,setFrames]=useState(0)
  const [rect,setRect]=useState<BoardRect|null>(null)
  const [selectingBoard,setSelectingBoard]=useState(false)
  const [flipped,setFlipped]=useState(false)
  const [visualProfile,setVisualProfile]=useState<BoardVisualProfile>('chesscom-neo-green')
  const [calibrated,setCalibrated]=useState(false)
  const [fen,setFen]=useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  const [positionStatus,setPositionStatus]=useState('Aguardando calibração')
  const [confidence,setConfidence]=useState(0)
  const [uncertain,setUncertain]=useState(0)
  const [lines,setLines]=useState<Extract<EngineLine,{type:'info'}>[]>([])
  const [engineReady,setEngineReady]=useState(false)
  const [depth,setDepth]=useState(()=>loadEnginePreferences().depth)
  const [multiPv,setMultiPv]=useState(()=>loadEnginePreferences().multiPv)
  const [budgetMode,setBudgetMode]=useState<'depth'|'time'>(()=>loadEnginePreferences().budgetMode)
  const [moveTime,setMoveTime]=useState(()=>loadEnginePreferences().moveTime)
  const [maxAccuracy,setMaxAccuracy]=useState(()=>loadEnginePreferences().maxAccuracy)
  rectRef.current=rect; flippedRef.current=flipped
  budgetRef.current=budgetMode==='time'?{mode:'time',moveTimeMs:moveTime}:{mode:'depth',depth}

  const stopEngine=useCallback(()=>{onnxRecognizer.current?.dispose();onnxRecognizer.current=null;inferenceInFlight.current=false;baselineConfirmedRef.current=false;appliedEngineSettingsRef.current='';engineRef.current?.dispose();engineRef.current=null;engineWarmupRef.current=null;engineReadyRef.current=false;setEngineReady(false);setLines([])},[])
  const analyzeCurrentGame=()=>{
    const instance=engineRef.current
    if(!instance||!engineReadyRef.current)return
    const pgn=gameRef.current.pgn()
    const key=rootFenRef.current+'\\n'+pgn
    if(key===lastPgn.current)return
    lastPgn.current=key
    setLines([])
    void instance.analyzePgn(pgn,rootFenRef.current,budgetRef.current).catch(error=>{
      if(lastPgn.current===key)lastPgn.current=''
      setMessage(error instanceof Error?error.message:'Falha ao atualizar a análise da partida.')
    })
  }
  const prepareEngine=()=>{
    if(engineWarmupRef.current)return engineWarmupRef.current
    const settings=loadEnginePreferences()
    const instance=new UciEngine()
    engineRef.current=instance
    instance.onLine(line=>{
      if(line.type==='info')setLines(previous=>[...previous.filter(item=>item.multipv!==line.multipv),line].sort((a,b)=>a.multipv-b.multipv))
      if(line.type==='error')setMessage(line.message)
    })
    const pending=instance.initialize()
      .then(()=>instance.configure({skillLevel:settings.skill,limitStrength:settings.limitStrength,elo:settings.elo,hashMb:settings.hash,multiPv:settings.multiPv,threads:Math.min(settings.threads,maxScreenEngineThreads()),maxAccuracy:settings.maxAccuracy}))
      .then(()=>{if(engineRef.current===instance){appliedEngineSettingsRef.current=JSON.stringify([settings.skill,settings.limitStrength,settings.elo,settings.hash,settings.multiPv,Math.min(settings.threads,maxScreenEngineThreads()),settings.maxAccuracy]);engineReadyRef.current=true;setEngineReady(true)}})
      .catch(error=>{if(engineRef.current===instance)stopEngine();throw error})
    engineWarmupRef.current=pending
    return pending
  }
  useEffect(()=>()=>{controllerRef.current?.stop();stopEngine()},[stopEngine])

  const start=async()=>{
    controllerRef.current?.stop();stopEngine();setMessage('');setFrames(0);receivedFrameCount.current=0;setCalibrated(false);temporalConsensus.current.reset();setRect(null);rectRef.current=null;latestImage.current=null;const oldCanvas=canvasRef.current;if(oldCanvas)oldCanvas.getContext('2d')?.clearRect(0,0,oldCanvas.width,oldCanvas.height);setSelectingBoard(false);setConfidence(0);setUncertain(0);autoLocateLastAttempt.current=0;recognizer.current=new BoardPieceRecognizer()
    const session=new ScreenCaptureController({previewVideo:videoRef.current??undefined,intervalMs:250,onStatus:(next,detail)=>{setStatus(next);if(detail)setMessage(detail);if(next==='ended')stopEngine()},onFrame:({image})=>{
      latestImage.current=image
      const canvas=canvasRef.current
      if(canvas){if(canvas.width!==image.width)canvas.width=image.width;if(canvas.height!==image.height)canvas.height=image.height}
      receivedFrameCount.current+=1
      if(receivedFrameCount.current%5===0)setFrames(count=>count+5)
      const activeRect=rectRef.current
      if(!activeRect&&autoLocateLastAttempt.current===0){autoLocateLastAttempt.current=performance.now();const found=locateBoard(image,visualProfile);if(found){setRect(found);rectRef.current=found;setPositionStatus('Tabuleiro localizado automaticamente. Confira o contorno e calibre.')}else setPositionStatus('Procurando tabuleiro automaticamente…');return}
      if(!activeRect||!recognizer.current.calibrated)return
      if(!isValidBoardRect(activeRect,image)){setPositionStatus('A área calibrada não corresponde ao tamanho atual da captura. Detecte o tabuleiro novamente.');return}
      const processRecognition=(rawResult: import('./recognition').RecognitionResult)=>{
      try{
        const result=temporalConsensus.current.push(rawResult)
        if(!result){setPositionStatus('Estabilizando a leitura visual…');return}
        setConfidence(result.confidence);setUncertain(result.uncertain.length)
        if(result.uncertain.length>10||result.confidence<0.08){setPositionStatus('Leitura visual muito incerta. Mantendo a última posição válida até a próxima leitura.');return}
        // Calibration is a read-only snapshot. Never infer a move until several
        // stable frames confirm that the captured board matches the supplied FEN.
        if(!baselineConfirmedRef.current){
          const baseline=advancePosition(gameRef.current,result.board,1,result.uncertain)
          if(baseline.status==='unchanged'){
            baselineConfirmedRef.current=true
            setPositionStatus('Posição inicial confirmada. Aguardando lances das brancas ou das pretas.')
            analyzeCurrentGame()
          }else setPositionStatus('Confirmando a posição calibrada. Nenhum lance será aplicado nesta etapa.')
          return
        }
        // Prefer exact legal-board reconstruction. Probabilistic evidence is a
        // conservative fallback for a few uncertain squares, never the primary path.
        let next=advancePosition(gameRef.current,result.board,4,result.uncertain)
        if(next.status==='ambiguous'&&result.evidence&&result.uncertain.length<=6&&result.confidence>=0.35){
          next=advancePositionFromEvidence(gameRef.current,result.evidence,2,0.08,0.04)
        }
        if(next.status==='ambiguous'){setPositionStatus('Não foi possível identificar uma sequência legal única. Aguardando o próximo quadro.');return}
        if(next.status==='advanced'){
          gameRef.current=next.game;const nextFen=next.game.fen();setFen(nextFen);const nextSide=next.game.turn()==='w'?'brancas':'pretas';setPositionStatus('Lance detectado: '+next.move+' · vez das '+nextSide)
          analyzeCurrentGame()
        }else{setPositionStatus('Posição reconhecida e sincronizada.');analyzeCurrentGame()}
      }catch(error){setPositionStatus(error instanceof Error?error.message:'Falha no reconhecimento visual.')}
      }
      const neural=onnxRecognizer.current
      if(neural){
        if(inferenceInFlight.current)return
        inferenceInFlight.current=true
        void neural.recognize(image,activeRect,flippedRef.current).then(processRecognition).catch(()=>{if(onnxRecognizer.current===neural){neural.dispose();onnxRecognizer.current=null}processRecognition(recognizer.current.recognize(image,activeRect,flippedRef.current))}).finally(()=>{inferenceInFlight.current=false})
      }else processRecognition(recognizer.current.recognize(image,activeRect,flippedRef.current))
    }})
    controllerRef.current=session
    try{
      await session.start()
      // Start downloading/initializing Stockfish while the user selects and
      // aligns the board, instead of making calibration wait for the engine.
      void prepareEngine().catch(error=>setMessage(error instanceof Error?error.message:'Falha ao preparar Stockfish 20dev.'))
    }catch(error){setMessage(error instanceof Error?error.message:'Não foi possível iniciar a captura.')}
  }

  const detectBoard=()=>{const current=latestImage.current;if(!current){setMessage('Aguardando o primeiro quadro da captura. Tente novamente em um instante.');return}autoLocateLastAttempt.current=performance.now();setMessage('Procurando o tabuleiro na captura…');window.setTimeout(()=>{const latest=latestImage.current;if(!latest)return;const found=locateBoard(latest,visualProfile);if(found){setRect(found);rectRef.current=found;setCalibrated(false);recognizer.current=new BoardPieceRecognizer();setMessage('');setPositionStatus('Tabuleiro localizado automaticamente. Confira o contorno e calibre.')}else{setMessage('Não foi encontrado um tabuleiro com confiança suficiente. Tente compartilhar a aba/janela do tabuleiro ou marque a área manualmente.')}},0)}

  const pointerPoint=(event:ReactPointerEvent<HTMLCanvasElement>)=>{
    const canvas=canvasRef.current;if(!canvas)return {x:0,y:0};const bounds=canvas.getBoundingClientRect()
    return {x:(event.clientX-bounds.left)*canvas.width/bounds.width,y:(event.clientY-bounds.top)*canvas.height/bounds.height}
  }
  const pointerDown=(event:ReactPointerEvent<HTMLCanvasElement>)=>{if(!selectingBoard)return;selecting.current=pointerPoint(event);event.currentTarget.setPointerCapture(event.pointerId)}
  const pointerUp=(event:ReactPointerEvent<HTMLCanvasElement>)=>{
    if(!selectingBoard||!selecting.current)return;const end=pointerPoint(event),origin=selecting.current
    const size=Math.min(Math.abs(end.x-origin.x),Math.abs(end.y-origin.y))
    const next={x:Math.min(end.x,origin.x),y:Math.min(end.y,origin.y),size};selecting.current=null
    if(size<80){setMessage('Selecione uma área quadrada maior para o tabuleiro.');return}
    setRect(next);rectRef.current=next;setSelectingBoard(false);setCalibrated(false);recognizer.current=new BoardPieceRecognizer();setPositionStatus('Área marcada. Informe o FEN correspondente e calibre.')
  }

  const calibrate=()=>{
    setCalibrated(false);recognizer.current=new BoardPieceRecognizer()
    const image=latestImage.current,activeRect=rectRef.current
    if(!image||!activeRect||!isValidBoardRect(activeRect,image)){setMessage('Compartilhe a tela e marque uma área quadrada válida do tabuleiro.');return}
    try{
      const alignedRect=refineBoardRect(image,activeRect,visualProfile)
      rectRef.current=alignedRect;setRect(alignedRect)
      recognizer.current.calibrateFromFen(image,alignedRect,fen,flippedRef.current)
      onnxRecognizer.current?.dispose();onnxRecognizer.current=null
      try {
        const optionalNeural=new OnnxScreenRecognizer(import.meta.env.BASE_URL+'models/square-classifier.production.onnx')
        onnxRecognizer.current=optionalNeural
        void optionalNeural.ready().then(backend=>{if(onnxRecognizer.current===optionalNeural)setPositionStatus('Modelo ONNX local ativo ('+backend.toUpperCase()+').')}).catch(()=>{if(onnxRecognizer.current===optionalNeural){optionalNeural.dispose();onnxRecognizer.current=null}})
      } catch { onnxRecognizer.current=null }
      const seed=createSeedGame(fen);gameRef.current=seed;rootFenRef.current=seed.fen();lastPgn.current='';temporalConsensus.current.reset();baselineConfirmedRef.current=false;setCalibrated(true);setUncertain(0)
      const settings=loadEnginePreferences();enginePreferencesRef.current=settings;setDepth(settings.depth);setMultiPv(settings.multiPv);setBudgetMode(settings.budgetMode);setMoveTime(settings.moveTime);setMaxAccuracy(settings.maxAccuracy)
      setPositionStatus('Modelos visuais calibrados. Preparando análise da posição…')
      void prepareEngine().then(()=>{
        const instance=engineRef.current
        if(!instance||!engineReadyRef.current)return
        lastPgn.current=''
        analyzeCurrentGame()
        setPositionStatus('Tabuleiro calibrado. Reconhecimento de lances ativo.')
      }).catch(error=>setMessage(error instanceof Error?error.message:'Falha ao iniciar Stockfish 20dev.'))
    }catch(error){setMessage(error instanceof Error?error.message:'Não foi possível calibrar as peças.')}
  }

  const applyFen=()=>{try{const next=new Chess(fen.trim());gameRef.current=next;rootFenRef.current=next.fen();lastPgn.current='';recognizer.current=new BoardPieceRecognizer();temporalConsensus.current.reset();setCalibrated(false);setPositionStatus('FEN-base validada. Calibre novamente para iniciar um novo histórico PGN.')}catch(error){setMessage(error instanceof Error?error.message:'FEN inválida.')}}
  useEffect(()=>{
    if(!engineReady||!engineRef.current||!calibrated)return
    const settings=enginePreferencesRef.current
    const threads=Math.max(1,Math.min(settings.threads,maxScreenEngineThreads()))
    const key=JSON.stringify([settings.skill,settings.limitStrength,settings.elo,settings.hash,multiPv,threads,maxAccuracy])
    if(key===appliedEngineSettingsRef.current)return
    const instance=engineRef.current
    void instance.configure({skillLevel:settings.skill,limitStrength:settings.limitStrength,elo:settings.elo,hashMb:settings.hash,multiPv,threads,maxAccuracy}).then(()=>{
      if(engineRef.current!==instance)return
      appliedEngineSettingsRef.current=key;lastPgn.current='';analyzeCurrentGame()
    }).catch(error=>setMessage(error instanceof Error?error.message:'Falha ao reconfigurar Stockfish.'))
  },[multiPv,maxAccuracy,engineReady,calibrated])
  useEffect(()=>{
    if(!engineReady||!calibrated)return
    lastPgn.current='';analyzeCurrentGame()
  },[depth,budgetMode,moveTime])

  const image=latestImage.current
  const arrows=lines.filter(line=>line.pv.length>0&&rect).slice(0,multiPv)
  const difficulty=calibrated?classifyMoveDifficulty(gameRef.current.fen(),lines):null
  return <section className="screen-recognition-panel" id="screen-recognition" aria-labelledby="screen-recognition-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><ScanEye size={14}/> SCREEN RECOGNITION · LOCAL</span><h2 id="screen-recognition-title">Análise por leitura de tela</h2></div><span className={status==='capturing'?'screen-capture-state active':'screen-capture-state'}>{statusLabels[status]}</span></div>
    <p className="analysis-description">Compartilhe uma aba ou janela e detecte ou marque o tabuleiro. A calibração visual usa o FEN informado para aprender as peças visíveis no tabuleiro atual. Imagens e posições permanecem no dispositivo.</p>
    <div className="screen-capture-actions">{status==='capturing'||status==='requesting'?<button className="engine-stop" onClick={()=>{controllerRef.current?.stop();controllerRef.current=null;stopEngine()}}><Square size={14}/> Encerrar captura</button>:<button className="gold-button engine-start" onClick={()=>void start()}><MonitorUp size={16}/> Selecionar tela ou aba</button>}<span>{frames.toLocaleString('pt-BR')} quadros recebidos</span></div>
    <div className="screen-preview">
      <div className="screen-preview-content">
      <video ref={videoRef} className="screen-live-video" aria-label="Pré-visualização ao vivo da tela compartilhada" muted playsInline autoPlay/>
      <canvas ref={canvasRef} aria-label="Camada de seleção e setas da captura" className={selectingBoard?'select-board-cursor':''} onPointerDown={pointerDown} onPointerUp={pointerUp}/>
      {image&&rect&&<svg className="screen-overlay" viewBox={'0 0 '+image.width+' '+image.height} preserveAspectRatio="none" aria-hidden="true">
        <rect x={rect.x} y={rect.y} width={rect.size} height={rect.size} fill="none" stroke="#f0c45c" strokeWidth={Math.max(2,rect.size/180)}/>
        {arrows.map(line=>{const from=squareCenter(line.pv[0].slice(0,2),rect,flipped),to=squareCenter(line.pv[0].slice(2,4),rect,flipped),points=arrowGeometry(from,to,rect.size),color=arrowColors[line.multipv-1]??arrowColors[4],width=Math.max(3,rect.size/105),marker='screen-arrow-head-'+line.multipv;return <g key={line.multipv} opacity=".97"><defs><marker id={marker} markerWidth="11" markerHeight="11" viewBox="0 0 11 11" refX="9" refY="5.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 L10 5.5 L1 10 Q3.2 5.5 1 1Z" fill={color}/></marker></defs><line x1={points.x1} y1={points.y1} x2={points.x2} y2={points.y2} stroke="#080B12" strokeOpacity=".78" strokeWidth={width*2.15} strokeLinecap="round"/><line x1={points.x1} y1={points.y1} x2={points.x2} y2={points.y2} stroke={color} strokeWidth={width} strokeLinecap="round" markerEnd={'url(#'+marker+')'}/></g>})}
      </svg>}
      </div>
      {!image&&<div className="screen-preview-empty"><MonitorUp size={24}/><b>Nenhuma tela compartilhada</b><span>Selecione a aba do Chess.com ou Lichess no seletor do navegador.</span></div>}
    </div>
    <div className="screen-recognition-controls"><label>Perfil visual<select value={visualProfile} onChange={event=>{const next=event.target.value as BoardVisualProfile;setVisualProfile(next);setCalibrated(false);recognizer.current=new BoardPieceRecognizer();temporalConsensus.current.reset();setPositionStatus('Perfil visual alterado. Detecte e calibre o tabuleiro novamente.')}}><option value="chesscom-neo-green">Chess.com · Neo + Verde padrão</option><option value="lichess-wood-standard">Lichess · Madeira + peças padrão</option></select></label><button className="engine-secondary" disabled={status!=='capturing'} onClick={detectBoard}><ScanEye size={14}/> Detectar automaticamente</button><button className="engine-secondary" disabled={status!=='capturing'} onClick={()=>setSelectingBoard(true)}><Crosshair size={14}/> Marcar área do tabuleiro</button><label>Orientação<select value={flipped?'black':'white'} onChange={event=>{const next=event.target.value==='black';setFlipped(next);flippedRef.current=next;setCalibrated(false);recognizer.current=new BoardPieceRecognizer();temporalConsensus.current.reset();stopEngine()}}><option value="white">Brancas embaixo</option><option value="black">Pretas embaixo</option></select></label><button className="gold-button" disabled={!image||!rect} onClick={calibrate}><ScanEye size={14}/> Calibrar posição inicial</button></div>
    {selectingBoard&&<p className="screen-instruction">Arraste sobre os quatro cantos do tabuleiro na pré-visualização para marcar uma área quadrada.</p>}
    <div className="screen-recognition-controls screen-fen-controls"><label>FEN da posição inicial (calibração)<input value={fen} onChange={event=>setFen(event.target.value)} spellCheck={false}/></label><button className="engine-secondary" onClick={applyFen}>Definir posição inicial</button></div>
    <div className="screen-recognition-status"><div><span>RECONHECIMENTO</span><b>{positionStatus}</b></div><div><span>CONFIANÇA VISUAL</span><b>{Math.round(confidence*100)}% · {uncertain} casas incertas</b></div><div><span>ENGINE</span><b>{engineReady?'Stockfish 20dev ativo':'Aguardando calibração'}</b></div></div>
    <section className={difficulty?'move-difficulty-card '+difficulty.level:'move-difficulty-card pending'} aria-live="polite">
      <div className="move-difficulty-heading"><div><span>STOCKFISH · LEITURA DA POSIÇÃO</span><b>Dificuldade de encontrar o melhor lance</b></div><strong>{difficulty?difficulty.level==='obvious'?'ÓBVIO':difficulty.level==='difficult'?'DIFÍCIL':'COMPLEXO':'AGUARDANDO'}</strong></div>
      <p>{difficulty?difficulty.explanation:!calibrated?'Calibre o tabuleiro para estimar a dificuldade da posição.':'Aguardando pelo menos duas linhas MultiPV na mesma profundidade.'}</p>
      {difficulty&&<div className="move-difficulty-meta"><span>Confiança: {difficulty.confidence==='high'?'alta':difficulty.confidence==='medium'?'média':'baixa'}</span><span>Depth {difficulty.depth}</span><span>{difficulty.legalMoves} lances legais</span><span>{difficulty.closeAlternatives} alternativas próximas</span></div>}
      <small>Estimativa heurística baseada nas avaliações MultiPV e nos fatores táticos da variante principal. Não é uma medida oficial do Stockfish.</small>
    </section>
    <div className="screen-engine-lines"><div className="screen-engine-title"><b><Activity size={14}/> Linhas e setas MultiPV</b><label>Orçamento<select value={budgetMode} onChange={event=>setBudgetMode(event.target.value as 'depth'|'time')}><option value="depth">Profundidade</option><option value="time">Tempo</option></select></label>{budgetMode==='depth'?<label>Profundidade<select value={depth} onChange={event=>setDepth(Number(event.target.value))}>{Array.from({length:46},(_,index)=>index+5).map(value=><option key={value} value={value}>{value}</option>)}</select></label>:<label>Tempo por lance <b>{moveTime} ms</b><input type="range" min="100" max="5000" step="100" value={moveTime} onChange={event=>setMoveTime(Number(event.target.value))}/></label>}<label>Precisão máxima <b>{maxAccuracy}%</b><input type="range" min="0" max="100" step="1" value={maxAccuracy} onChange={event=>{const value=Number(event.target.value);setMaxAccuracy(value);const current=loadEnginePreferences();const next={...current,maxAccuracy:value};enginePreferencesRef.current=next;saveEnginePreferences(next)}}/></label><label>Linhas<select value={multiPv} onChange={event=>setMultiPv(Number(event.target.value))}>{[1,2,3,4,5].map(value=><option key={value} value={value}>{value}</option>)}</select></label><button className="engine-secondary" onClick={()=>{const settings=loadEnginePreferences();enginePreferencesRef.current=settings;setDepth(settings.depth);setMultiPv(settings.multiPv);setBudgetMode(settings.budgetMode);setMoveTime(settings.moveTime);setMaxAccuracy(settings.maxAccuracy)}}>Usar limites do Engine Lab</button></div>
      {lines.length?lines.map((line,index)=><div className="screen-engine-line" key={line.multipv}><i style={{background:arrowColors[index%arrowColors.length]}}/><b>#{line.multipv}</b><strong>{line.mate!==null?'M'+line.mate:((line.score??0)>0?'+':'')+(line.score??0).toFixed(2)}</strong><span>{line.pv.slice(0,8).join(' ')}</span><small>Depth {line.depth}</small></div>):<div className="screen-lines-empty"><Swords size={18}/> As linhas aparecem após calibrar e reconhecer uma posição válida.</div>}
    </div>
    {message&&<div className="engine-error" role="status">{message}</div>}
    <small className="analysis-footnote">O histórico PGN é a fonte da partida. A posição inicial pode ser definida por FEN; os lances seguintes são reproduzidos e enviados ao Stockfish como sequência UCI completa. Se a leitura perder a sequência legal, a análise aguarda sincronização em vez de sobrescrever o histórico. Use apenas em estudo, análise pós-jogo ou ambientes onde assistência externa seja permitida. O Korczak Chess não executa lances nem interage com a partida.</small>
  </section>
}
export default memo(ScreenRecognitionPanel)
