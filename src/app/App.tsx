import { useCallback, useEffect, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { Activity, ArrowDownUp, ChevronLeft, ChevronRight, CircleHelp, Download, FileUp, RotateCcw, Settings2, Sparkles, Swords, Undo2 } from 'lucide-react'
import { exportPgn, gameStatus, importFen, importPgn, playMove } from '../chess/game'
import { loadPreferences, savePreferences, type Preferences } from '../lib/storage'
import EnginePanel from '../engine/EnginePanel'
import AnalysisPanel from '../analysis/AnalysisPanel'
import LiveViewer from '../live/LiveViewer'
import LearningHub from '../learning/LearningHub'
import AccountCenter from '../account/AccountCenter'
import ScreenRecognitionPanel from '../screen-recognition/ScreenRecognitionPanel'

const glyph: Record<string,string> = { wk:'♔', wq:'♕', wr:'♖', wb:'♗', wn:'♘', wp:'♙', bk:'♚', bq:'♛', br:'♜', bb:'♝', bn:'♞', bp:'♟' }
const files = 'abcdefgh'

export default function App() {
  const [game,setGame] = useState(() => new Chess())
  const [selected,setSelected] = useState<Square|null>(null)
  const [orientation,setOrientation] = useState<'w'|'b'>('w')
  const [humanColor,setHumanColor] = useState<'w'|'b'>('w')
  useEffect(()=>{ setOrientation(humanColor) },[humanColor])
  const [preferences,setPreferences] = useState<Preferences>(loadPreferences)
  const [tab,setTab] = useState<'moves'|'settings'>('moves')
  const [message,setMessage] = useState('')
  const [fenInput,setFenInput] = useState('')
  const [pgnInput,setPgnInput] = useState('')
  const [showImport,setShowImport] = useState(false)
  const [promotion,setPromotion] = useState<{from:Square;to:Square}|null>(null)
  const [humanCanMove,setHumanCanMove] = useState(true)
  const [,setVersion] = useState(0)
  useEffect(()=>{ savePreferences(preferences) },[preferences])
  const history = game.history({verbose:true})
  const rows = game.board()
  const board = orientation === 'w' ? rows : [...rows].reverse().map(row=>[...row].reverse())
  const refresh = (next: Chess) => { setGame(next); setVersion(v=>v+1); setSelected(null); setMessage('') }
  const move = (from:Square,to:Square,promo='q') => {
    try { playMove(game,from,to,promo); refresh(game) } catch { setMessage('Lance ilegal. Escolha uma casa válida.'); setSelected(null) }
  }
  const dropPiece = (from:Square,to:Square) => {
    if (!humanCanMove) return
    const moving = game.get(from)
    const legal = game.moves({square:from,verbose:true}).some(candidate=>candidate.to===to)
    if (!legal || !moving) { setMessage('Lance ilegal. Escolha uma casa válida.'); setSelected(null); return }
    if (moving.type==='p' && ((moving.color==='w' && to[1]==='8') || (moving.color==='b' && to[1]==='1'))) {
      setPromotion({from,to})
      return
    }
    move(from,to)
  }
  const chooseSquare = (square:Square) => {
    if (promotion || !humanCanMove) return
    const piece = game.get(square)
    if (selected) {
      if (selected === square) { setSelected(null); return }
      if (piece?.color === game.turn()) { setSelected(square); return }
      const legal = game.moves({ square:selected, verbose:true }).some(candidate=>candidate.to===square)
      if (!legal) { setMessage('Lance ilegal. Escolha uma casa válida.'); setSelected(null); return }
      const moving = game.get(selected)
      if (moving?.type === 'p' && ((moving.color === 'w' && square[1] === '8') || (moving.color === 'b' && square[1] === '1'))) { setPromotion({from:selected,to:square}); return }
      move(selected,square); return
    }
    if (piece?.color === game.turn()) setSelected(square)
  }
  const reset = () => refresh(new Chess())
  const applyEngineMove = useCallback((uci:string) => { try { playMove(game,uci.slice(0,2) as Square,uci.slice(2,4) as Square,uci.slice(4,5)||'q'); refresh(game) } catch { setMessage('A engine retornou um lance inválido. Reinicie a partida.') } },[game])
  const undo = () => { if (game.undo()) refresh(game) }
  const download = (name:string,text:string,type:string) => {
    const url=URL.createObjectURL(new Blob([text],{type})); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url)
  }
  const importData = (kind:'fen'|'pgn') => {
    try { refresh(kind==='fen'?importFen(fenInput):importPgn(pgnInput)); setShowImport(false); setMessage('Partida importada com sucesso.') }
    catch (e) { setMessage(e instanceof Error?e.message:'Não foi possível importar o arquivo.') }
  }
  const status=gameStatus(game)
  const last=history.at(-1)
  const lastSquares=last? [last.from,last.to]:[]
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#home" aria-label="Korczak Chess, início"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 24 10 8l6 8 6-8 3 16H7Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M9 21h14M12 25h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span><span>KORCZAK CHESS<small>PLAY · STUDY · IMPROVE</small></span></a><div className="top-actions"><span className="online-dot"/> <span>AMBIENTE LOCAL</span><button className="icon-button" aria-label="Configurações" onClick={()=>setTab('settings')}><Settings2 size={18}/></button></div></header>
    <nav className="primary-nav" aria-label="Navegação principal">
      <a href="#play">Jogar</a><a href="#engine">Engine Lab</a><a href="#analysis">Análise</a><a href="#live">Live Chess</a><a href="#screen-recognition">Leitura de tela</a><a href="#academy">Academia</a><a href="#account">Conta</a>
    </nav>
    <main className="workspace" id="home">
      <section className="intro"><div><div className="eyebrow"><Sparkles size={14}/> XADREZ, SEM DISTRAÇÕES</div><h1>Seu próximo lance<br/><em>começa aqui.</em></h1><p>Um espaço para jogar, explorar posições e construir entendimento.</p></div><div className="phase-pill"><span/> ANÁLISE + LIVE CHESS · FASE 3</div></section>
      <section className="play-layout" id="play">
        <div className="board-column">
          <div className="player-card"><div className="avatar dark-avatar">{humanColor==='w'?'♟':'♙'}</div><div><b>Stockfish</b><small>{humanColor==='w'?'Pretas':'Brancas'}</small></div><strong>{game.turn()===(humanColor==='w'?'b':'w')?'●':'○'}</strong></div>
          <div className={'board-frame board-theme-'+preferences.boardTheme+' piece-set-'+preferences.pieceSet}><div className="chessboard" role="grid" aria-label="Tabuleiro de xadrez">
            {board.flatMap((row,r)=>row.map((piece,c)=>{
              const rank=orientation==='w'?8-r:r+1, file=orientation==='w'?files[c]:files[7-c], square=(file+rank) as Square
              const light=(r+c)%2===0, isSelected=selected===square, isLast=lastSquares.includes(square)
              const legal=selected?game.moves({square:selected,verbose:true}).some(m=>m.to===square):false
              return <button key={square} role="gridcell" aria-label={`${square} ${piece?piece.color==='w'?'peça branca':'peça preta':'vazia'}`} className={`square ${light?'light':'dark'} ${isSelected?'selected':''} ${isLast?'last-move':''} ${legal?'legal-target':''}`} onClick={()=>chooseSquare(square)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain') as Square;if(from)dropPiece(from,square)}} aria-pressed={isSelected}>
                {piece&&<span className={`piece ${piece.color==='w'?'white-piece':'black-piece'} ${last?.to===square?'piece-arrival':''}`} draggable={humanCanMove} onDragStart={e=>{e.dataTransfer.setData('text/plain',square);setSelected(square)}}>{preferences.pieceSet==='neo'?<img className="piece-image" src={`https://images.chesscomfiles.com/chess-themes/pieces/neo/300/${piece.color}${piece.type}.png`} alt="" draggable={false}/>:glyph[piece.color+piece.type]}</span>}
                {preferences.coordinates&&c===0&&<span className="rank-coordinate">{rank}</span>}
                {preferences.coordinates&&r===7&&<span className="file-coordinate">{file}</span>}
                {legal&&!piece&&<span className="legal-dot"/>}
              </button>
            }))
            }
          </div></div>
          <div className="player-card bottom-player"><div className="avatar gold-avatar">{humanColor==='w'?'♙':'♟'}</div><div><b>Você</b><small>{humanColor==='w'?'Brancas':'Pretas'} · {humanCanMove?'Seu turno':'Aguardando a engine'}</small></div><strong>{game.turn()===humanColor?'●':'○'}</strong></div>
          <div className="board-tools"><button onClick={()=>setOrientation(v=>v==='w'?'b':'w')}><ArrowDownUp size={16}/> Girar</button><button onClick={undo} disabled={!history.length}><Undo2 size={16}/> Desfazer</button><button onClick={reset}><RotateCcw size={16}/> Nova partida</button></div>
        </div>
        <aside className="side-panel">
          <div className="panel-tabs"><button className={tab==='moves'?'active':''} onClick={()=>setTab('moves')}><Activity size={15}/> Lances</button><button className={tab==='settings'?'active':''} onClick={()=>setTab('settings')}><Settings2 size={15}/> Ajustes</button></div>
          {tab==='moves'?<><div className="status-card"><span className="status-label">ESTADO DA PARTIDA</span><b>{status}</b><small>{history.length} {history.length===1?'lance':'lances'} realizados</small></div><div className="moves-head"><span>HISTÓRICO</span><div><button aria-label="Início" onClick={reset}><ChevronLeft size={15}/></button><button aria-label="Voltar um lance" onClick={undo} disabled={!history.length}><ChevronRight size={15}/></button></div></div><div className="move-list">{history.length?Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="move-row" key={i}><span>{i+1}.</span><b>{history[i*2]?.san??''}</b><b>{history[i*2+1]?.san??''}</b></div>):<div className="empty-moves"><Swords size={24}/><b>A partida começa no primeiro lance.</b><span>Selecione uma peça e depois a casa de destino.</span></div>}</div><div className="panel-footer"><button onClick={()=>setShowImport(true)}><FileUp size={15}/> Importar FEN/PGN</button><button onClick={()=>download('korczak-chess-partida.pgn',exportPgn(game),'application/x-chess-pgn')}><Download size={15}/> Exportar PGN</button><button onClick={()=>download('korczak-chess-posicao.fen',game.fen(),'text/plain')}><Download size={15}/> Exportar FEN</button></div></>:<div className="settings-content"><label className="setting-row"><span>Coordenadas do tabuleiro</span><input type="checkbox" checked={preferences.coordinates} onChange={e=>setPreferences(p=>({...p,coordinates:e.target.checked}))}/></label><div className="setting-group"><span>TEMA DO TABULEIRO</span><div className="theme-options">{(['classic','green','blue'] as const).map(t=><button key={t} className={preferences.boardTheme===t?'chosen':''} onClick={()=>setPreferences(p=>({...p,boardTheme:t}))}>{t==='classic'?'Clássico':t==='green'?'Verde':'Azul'}</button>)}</div></div><div className="setting-group"><span>CONJUNTO DE PEÇAS</span><div className="theme-options">{(['classic','neo'] as const).map(set=><button key={set} className={preferences.pieceSet===set?'chosen':''} onClick={()=>setPreferences(p=>({...p,pieceSet:set}))}>{set==='classic'?'Clássico':'Neo'}</button>)}</div></div><p className="settings-note">As preferências são salvas neste dispositivo.</p></div>}
          {message&&<div className="message" role="status">{message}</div>}
          <div className="integrity-note"><CircleHelp size={15}/><span>Regras oficiais de xadrez Standard. A engine Stockfish pode ser ativada abaixo. O jogo continua local.</span></div>
        </aside>
      </section>
      <div id="engine"><EnginePanel fen={game.fen()} pgn={exportPgn(game)} result={game.isCheckmate()?(game.turn()==='w'?'0-1':'1-0'):game.isDraw()?'1/2-1/2':'*'} turn={game.turn()} finished={game.isGameOver()} onMove={applyEngineMove} onHumanTurn={setHumanCanMove} onHumanColor={setHumanColor}/></div>
      <div id="analysis"><AnalysisPanel currentFen={game.fen()} currentPgn={exportPgn(game)}/></div>
      <div id="live"><LiveViewer/></div>
      <ScreenRecognitionPanel/>
      <div id="academy"><LearningHub/></div>
      <div id="account"><AccountCenter pgn={exportPgn(game)} result={game.isCheckmate()?(game.turn()==='w'?'0-1':'1-0'):game.isDraw()?'1/2-1/2':'*'} finished={game.isGameOver()}/></div>
      {promotion&&<div className="modal-backdrop"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="promotion-title"><h2 id="promotion-title">Promover peão</h2><p>Escolha a peça para a promoção.</p><div className="promotion-options">{(['q','r','b','n'] as const).map(type=><button key={type} aria-label={{q:'Dama',r:'Torre',b:'Bispo',n:'Cavalo'}[type]} onClick={()=>{move(promotion.from,promotion.to,type);setPromotion(null)}}>{glyph[game.turn()+type]}</button>)}</div><button className="modal-cancel" onClick={()=>setPromotion(null)}>Cancelar</button></div></div>}
      {showImport&&<div className="modal-backdrop"><div className="modal import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title"><button className="modal-close" aria-label="Fechar importação" onClick={()=>setShowImport(false)}>×</button><h2 id="import-title">Importar posição ou partida</h2><label>FEN<textarea value={fenInput} onChange={e=>setFenInput(e.target.value)} placeholder="Cole uma posição FEN..."/></label><button className="gold-button" onClick={()=>importData('fen')} disabled={!fenInput.trim()}>Carregar FEN</button><label>PGN<textarea value={pgnInput} onChange={e=>setPgnInput(e.target.value)} placeholder="Cole a partida em PGN..."/></label><button className="gold-button" onClick={()=>importData('pgn')} disabled={!pgnInput.trim()}>Carregar PGN</button></div></div>}
    </main>
    <footer><span>© KORCZAK CHESS</span><span>FEITO PARA PENSAR MELHOR.</span></footer>
  </div>
}