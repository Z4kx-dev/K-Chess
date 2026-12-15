import { useMemo, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { OPENINGS } from './data'
import { STUDY_LINES, replayStudyLine } from './study-data'

const FILES = 'abcdefgh'
const GLYPHS: Record<string, string> = { wk:'♔', wq:'♕', wr:'♖', wb:'♗', wn:'♘', wp:'♙', bk:'♚', bq:'♛', br:'♜', bb:'♝', bn:'♞', bp:'♟' }

export default function StudyExplorer() {
  const [lineId, setLineId] = useState(STUDY_LINES[0].id)
  const [ply, setPly] = useState(0)
  const line = STUDY_LINES.find(item => item.id === lineId) ?? STUDY_LINES[0]
  const position = useMemo(() => replayStudyLine(line, ply), [line, ply])
  const game = useMemo(() => new Chess(position.fen), [position.fen])
  const board = game.board()
  const moves = line.moves
  return <div className="learning-content">
    <div className="learning-section-title"><div><span>ESTUDO GUIADO</span><h3>Reproduza linhas e variantes</h3></div><small>{STUDY_LINES.length} linhas verificadas</small></div>
    <div className="study-explorer-layout">
      <div className="study-line-list">{OPENINGS.filter(opening=>STUDY_LINES.some(item=>item.openingId===opening.id)).map(opening=><section className="study-opening-group" key={opening.id}><b>{opening.name}</b>{STUDY_LINES.filter(item=>item.openingId===opening.id).map(item=><button key={item.id} className={item.id===lineId?'selected':''} onClick={()=>{setLineId(item.id);setPly(0)}}><span className="opening-eco">{item.eco}</span><span><b>{item.title}</b><small>{item.side==='white'?'Brancas':'Pretas'}</small></span></button>)}</section>)}</div>
      <article className="study-replay">
        <div className="study-replay-heading"><div><span className="opening-eco">{line.eco}</span><h3>{line.title}</h3></div><span className="learning-tag">{line.side==='white'?'Brancas':'Pretas'}</span></div>
        <p>{line.focus}</p>
        <div className="learning-board study-board" role="grid" aria-label="Tabuleiro de reprodução">
          {board.flatMap((row, r) => row.map((piece, c) => {
            const square = (FILES[c] + (8-r)) as Square
            return <div key={square} role="gridcell" aria-label={square} className={`learning-square ${(r+c)%2?'dark':'light'}`}>{piece&&<span className={piece.color==='w'?'learning-piece white':'learning-piece black'}>{GLYPHS[piece.color+piece.type]}</span>}</div>
          }))}
        </div>
        <div className="study-move-list" aria-label="Lances da variante">{moves.map((san,index)=><button key={index} className={index===ply-1?'current':''} onClick={()=>setPly(index+1)}>{index%2===0&&<i>{Math.floor(index/2)+1}.</i>}{san}</button>)}</div>
        <div className="study-controls"><button className="learning-secondary" onClick={()=>setPly(0)} disabled={ply===0} aria-label="Voltar ao início"><RotateCcw size={14}/> Início</button><button className="learning-secondary" onClick={()=>setPly(value=>Math.max(0,value-1))} disabled={ply===0}><ChevronLeft size={14}/> Anterior</button><span>{ply} / {moves.length} meios-lances</span><button className="gold-button" onClick={()=>setPly(value=>Math.min(moves.length,value+1))} disabled={ply===moves.length}>Próximo <ChevronRight size={14}/></button></div>
        <small className="study-position-note">Posição reconstruída e validada por chess.js. FEN: {position.fen}</small>
      </article>
    </div>
  </div>
}
