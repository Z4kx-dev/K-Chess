import { useMemo, useState, type ReactNode } from 'react'
import { Chess, type Square } from 'chess.js'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { OPENINGS } from './data'
import { buildStudyTree, STUDY_LINES, replayStudyLine, type StudyTreeNode } from './study-data'

const FILES = 'abcdefgh'
const GLYPHS: Record<string, string> = { wk:'♔', wq:'♕', wr:'♖', wb:'♗', wn:'♘', wp:'♙', bk:'♚', bq:'♛', br:'♜', bb:'♝', bn:'♞', bp:'♟' }

function moveLabel(node: StudyTreeNode) {
  if (!node.san) return ''
  const moveNumber = Math.ceil(node.ply / 2)
  return node.ply % 2 === 1 ? `${moveNumber}. ${node.san}` : `${moveNumber}... ${node.san}`
}

function renderTree(
  node: StudyTreeNode,
  lineId: string,
  selectedPly: number,
  onSelect: (node: StudyTreeNode) => void,
): ReactNode {
  return <ul role="group">
    {node.children.map(child => <li role="treeitem" aria-expanded={child.children.length > 0} key={`${child.ply}-${child.san}`}>
      <button type="button" className={child.ply === selectedPly && child.lineIds.includes(lineId) ? 'study-tree-move selected' : 'study-tree-move'} aria-current={child.ply === selectedPly && child.lineIds.includes(lineId) ? 'step' : undefined} onClick={() => onSelect(child)}>
        <span>{moveLabel(child)}</span>{child.transpositionCount > 0 ? <small>Transposição</small> : child.lineIds.length > 1 ? <small>{child.lineIds.length} linhas</small> : null}
      </button>
      {child.children.length > 0 && renderTree(child, lineId, selectedPly, onSelect)}
    </li>)}
  </ul>
}

export default function StudyExplorer() {
  const [lineId, setLineId] = useState(STUDY_LINES[0].id)
  const [ply, setPly] = useState(0)
  const line = STUDY_LINES.find(item => item.id === lineId) ?? STUDY_LINES[0]
  const opening = OPENINGS.find(item => item.id === line.openingId)
  const tree = useMemo(() => buildStudyTree(line.openingId), [line.openingId])
  const position = useMemo(() => replayStudyLine(line, ply), [line, ply])
  const game = useMemo(() => new Chess(position.fen), [position.fen])
  const board = game.board()
  const moves = line.moves
  const selectTreeNode = (node: StudyTreeNode) => {
    if (!node.san) return
    const nextLine = node.lineIds.includes(lineId) ? lineId : node.lineIds[0]
    if (nextLine) setLineId(nextLine)
    setPly(node.ply)
  }

  return <div className="learning-content">
    <div className="learning-section-title"><div><span>ESTUDO GUIADO</span><h3>Reproduza linhas e variantes</h3></div><small>{STUDY_LINES.length} linhas verificadas</small></div>
    <div className="study-explorer-layout">
      <div className="study-line-list">{OPENINGS.filter(item => STUDY_LINES.some(study => study.openingId === item.id)).map(item => <section className="study-opening-group" key={item.id}><b>{item.name}</b>{STUDY_LINES.filter(study => study.openingId === item.id).map(study => <button key={study.id} className={study.id === lineId ? 'selected' : ''} onClick={() => { setLineId(study.id); setPly(0) }}><span className="opening-eco">{study.eco}</span><span><b>{study.title}</b><small>{study.side === 'white' ? 'Brancas' : 'Pretas'}</small></span></button>)}</section>)}</div>
      <article className="study-replay">
        <div className="study-replay-heading"><div><span className="opening-eco">{line.eco}</span><h3>{line.title}</h3></div><span className="learning-tag">{line.side === 'white' ? 'Brancas' : 'Pretas'}</span></div>
        <p>{line.focus}</p>
        <section className="study-tree-panel" aria-label="Navegação por variantes">
          <div className="study-tree-heading"><b>Árvore de variantes</b><small>{opening?.name ?? line.openingId} · {tree.children.length} ramificações iniciais</small></div>
          <div className="study-tree-scroll"><ul role="tree" aria-label="Árvore de variantes">{renderTree(tree, lineId, ply, selectTreeNode)}</ul></div>
        </section>
        <div className="learning-board study-board" role="grid" aria-label="Tabuleiro de reprodução">
          {board.flatMap((row, r) => row.map((piece, c) => {
            const square = (FILES[c] + (8-r)) as Square
            return <div key={square} role="gridcell" aria-label={square} className={`learning-square ${(r+c)%2?'dark':'light'}`}>{piece && <span className={piece.color === 'w' ? 'learning-piece white' : 'learning-piece black'}>{GLYPHS[piece.color + piece.type]}</span>}</div>
          }))}
        </div>
        <div className="study-move-list" aria-label="Lances da variante">{moves.map((san, index) => <button type="button" key={index} className={index === ply-1 ? 'current' : ''} aria-current={index === ply-1 ? 'step' : undefined} onClick={() => setPly(index+1)}>{index%2===0 && <i>{Math.floor(index/2)+1}.</i>}{san}</button>)}</div>
        <div className="study-controls"><button className="learning-secondary" onClick={() => setPly(0)} disabled={ply===0} aria-label="Voltar ao início"><RotateCcw size={14}/> Início</button><button className="learning-secondary" onClick={() => setPly(value => Math.max(0,value-1))} disabled={ply===0}><ChevronLeft size={14}/> Anterior</button><span>{ply} / {moves.length} meios-lances</span><button className="gold-button" onClick={() => setPly(value => Math.min(moves.length,value+1))} disabled={ply===moves.length}>Próximo <ChevronRight size={14}/></button></div>
        <small className="study-position-note">Posição reconstruída e validada por chess.js. FEN: {position.fen}</small>
      </article>
    </div>
  </div>
}
