import { memo, useEffect, useMemo, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { BookOpen, BookmarkPlus, Check, ChevronRight, Clock3, GraduationCap, Library, Lightbulb, LoaderCircle, Puzzle as PuzzleIcon, Search, Sparkles, Target, Trash2, Trophy } from 'lucide-react'
import { OPENINGS, LESSONS } from './data'
import { fetchPuzzle, getOfflinePuzzle, type Puzzle } from './puzzles'
import { loadLearningProgress, saveLearningProgress, type LearningProgress } from './storage'
import StudyExplorer from './StudyExplorer'
import { categorizePuzzleThemes, TACTIC_CATEGORIES } from './tactics'

type Section = 'openings' | 'studies' | 'repertoire' | 'puzzles' | 'academy'
const FILES = 'abcdefgh'

function PuzzleBoard({ game, disabled, onMove }: { game: Chess; disabled: boolean; onMove: (from: Square, to: Square) => void }) {
  const [selected, setSelected] = useState<Square | null>(null)
  const orientation = game.turn() === 'w' ? 'w' : 'b'
  const rows = game.board()
  const board = orientation === 'w' ? rows : [...rows].reverse().map(row => [...row].reverse())
  return <div className="learning-board" role="grid" aria-label="Tabuleiro do exercício">
    {board.flatMap((row, r) => row.map((piece, c) => {
      const rank = orientation === 'w' ? 8 - r : r + 1
      const file = orientation === 'w' ? FILES[c] : FILES[7 - c]
      const square = (file + rank) as Square
      const legal = selected ? game.moves({ square: selected, verbose: true }).some(move => move.to === square) : false
      const glyph: Record<string, string> = { wk:'♔', wq:'♕', wr:'♖', wb:'♗', wn:'♘', wp:'♙', bk:'♚', bq:'♛', br:'♜', bb:'♝', bn:'♞', bp:'♟' }
      return <button key={square} role="gridcell" aria-label={square} className={`learning-square ${(r + c) % 2 ? 'dark' : 'light'} ${selected === square ? 'selected' : ''} ${legal ? 'target' : ''}`} disabled={disabled} onClick={() => {
        if (disabled) return
        if (selected) {
          if (selected === square) { setSelected(null); return }
          onMove(selected, square)
          setSelected(null)
          return
        }
        if (piece?.color === game.turn()) setSelected(square)
      }}>
        {piece && <span className={piece.color === 'w' ? 'learning-piece white' : 'learning-piece black'}>{glyph[piece.color + piece.type]}</span>}
      </button>
    })) }
  </div>
}

function LearningHub() {
  const [section, setSection] = useState<Section>('openings')
  const [progress, setProgress] = useState<LearningProgress>(loadLearningProgress)
  const [openingSearch, setOpeningSearch] = useState('')
  const [familyFilter, setFamilyFilter] = useState('Todas')
  const [selectedOpeningId, setSelectedOpeningId] = useState('italian')
  const [repertoireColor, setRepertoireColor] = useState<'white'|'black'>('white')
  const [repertoireNote, setRepertoireNote] = useState('')
  const [lessonId, setLessonId] = useState(LESSONS[0].id)
  const [answer, setAnswer] = useState<number | null>(null)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [puzzleGame, setPuzzleGame] = useState<Chess | null>(null)
  const [solutionIndex, setSolutionIndex] = useState(0)
  const [puzzleMessage, setPuzzleMessage] = useState('')
  const [puzzleLoading, setPuzzleLoading] = useState(false)
  const [puzzleSolved, setPuzzleSolved] = useState(false)
  const [puzzleMode, setPuzzleMode] = useState<'daily'|'rush'>('daily')
  const [tacticFilter, setTacticFilter] = useState('Todas')
  const [offlineIndex, setOfflineIndex] = useState(0)
  const [rushActive, setRushActive] = useState(false)
  const [rushSeconds, setRushSeconds] = useState(180)
  const [rushScore, setRushScore] = useState(0)

  useEffect(() => { saveLearningProgress(progress) }, [progress])
  useEffect(() => {
    if (!rushActive) return
    const timer = window.setInterval(() => setRushSeconds(seconds => {
      if (seconds <= 1) {
        window.clearInterval(timer)
        setRushActive(false)
        setProgress(previous => ({ ...previous, bestRush: Math.max(previous.bestRush, rushScore) }))
        return 0
      }
      return seconds - 1
    }), 1000)
    return () => window.clearInterval(timer)
  }, [rushActive, rushScore])

  const families = useMemo(() => ['Todas', ...Array.from(new Set(OPENINGS.map(opening => opening.family)))], [])
  const filteredOpenings = useMemo(() => OPENINGS.filter(opening => {
    const term = openingSearch.trim().toLocaleLowerCase('pt-BR')
    const matches = !term || [opening.name, opening.eco, opening.family, opening.description].join(' ').toLocaleLowerCase('pt-BR').includes(term)
    return matches && (familyFilter === 'Todas' || opening.family === familyFilter)
  }), [openingSearch, familyFilter])
  const selectedOpening = OPENINGS.find(opening => opening.id === selectedOpeningId) ?? OPENINGS[0]
  const openingPreview = useMemo(() => {
    const game = new Chess()
    selectedOpening.moves.forEach(san => game.move(san))
    return { fen: game.fen(), pgn: game.pgn() }
  }, [selectedOpening])
  const selectedLesson = LESSONS.find(lesson => lesson.id === lessonId) ?? LESSONS[0]
  const lessonPercent = Math.round((progress.completedLessons.length / LESSONS.length) * 100)
  const competencyProgress = Array.from(new Set(LESSONS.map(lesson => lesson.category))).map(category => {
    const lessons = LESSONS.filter(lesson => lesson.category === category)
    const completed = lessons.filter(lesson => progress.completedLessons.includes(lesson.id)).length
    return { category, completed, total: lessons.length, percent: Math.round(completed / lessons.length * 100) }
  })
  const puzzleCategories = categorizePuzzleThemes(puzzle?.themes ?? [])

  const addToRepertoire = () => {
    if (progress.repertoire.some(entry => entry.openingId === selectedOpening.id && entry.color === repertoireColor)) return
    setProgress(previous => ({ ...previous, repertoire: [...previous.repertoire, { openingId: selectedOpening.id, color: repertoireColor, notes: repertoireNote.trim() }] }))
    setRepertoireNote('')
  }
  const updateRepertoire = (openingId: string, color: 'white'|'black', notes: string) => setProgress(previous => ({
    ...previous, repertoire: previous.repertoire.map(entry => entry.openingId === openingId && entry.color === color ? { ...entry, notes } : entry),
  }))
  const removeRepertoire = (openingId: string, color: 'white'|'black') => setProgress(previous => ({
    ...previous, repertoire: previous.repertoire.filter(entry => !(entry.openingId === openingId && entry.color === color)),
  }))

  const loadNewPuzzle = async (kind: 'daily'|'next') => {
    setPuzzleLoading(true); setPuzzleSolved(false); setPuzzleMessage(''); setSolutionIndex(0)
    try {
      const next = await fetchPuzzle(kind)
      setPuzzle(next); setPuzzleGame(new Chess(next.fen))
      setPuzzleMessage('Encontre a melhor continuação.')
    } catch (error) {
      const fallback = getOfflinePuzzle(offlineIndex)
      setOfflineIndex(index => index + 1)
      setPuzzle(fallback); setPuzzleGame(new Chess(fallback.fen))
      setPuzzleMessage(`Sem conexão com a Lichess. Exercício local ativado. ${error instanceof Error ? error.message : ''}`)
    } finally { setPuzzleLoading(false) }
  }
  const recordSuccess = () => setProgress(previous => {
    const streak = previous.currentStreak + 1
    return { ...previous, puzzleRating: Math.min(3000, previous.puzzleRating + 5), puzzlesSolved: previous.puzzlesSolved + 1, puzzleAttempts: previous.puzzleAttempts + 1, currentStreak: streak, bestStreak: Math.max(previous.bestStreak, streak) }
  })
  const recordFailure = () => setProgress(previous => ({ ...previous, puzzleRating: Math.max(100, previous.puzzleRating - 3), puzzleAttempts: previous.puzzleAttempts + 1, currentStreak: 0 }))
  const endRush = () => {
    setRushActive(false)
    setProgress(previous => ({ ...previous, bestRush: Math.max(previous.bestRush, rushScore) }))
  }
  const startRush = async () => {
    setPuzzleMode('rush'); setRushScore(0); setRushSeconds(180); setRushActive(true)
    await loadNewPuzzle('next')
  }
  const handlePuzzleMove = (from: Square, to: Square) => {
    if (!puzzle || !puzzleGame || puzzleSolved || puzzleLoading) return
    const next = new Chess(puzzleGame.fen())
    let played
    try {
      const piece = next.get(from)
      const promotes = piece?.type === 'p' && ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))
      played = next.move({ from, to, ...(promotes ? { promotion: 'q' } : {}) })
    } catch { return }
    if (!played) return
    const playedUci = played.from + played.to + (played.promotion ?? '')
    if (playedUci !== puzzle.solution[solutionIndex]) {
      setPuzzleMessage('Não é a solução. Reavalie os xeques, capturas e ameaças.')
      recordFailure()
      if (rushActive) endRush()
      return
    }
    let index = solutionIndex + 1
    const puzzleSide = puzzle.fen.split(' ')[1] as 'w'|'b'
    while (index < puzzle.solution.length && next.turn() !== puzzleSide) {
      const reply = puzzle.solution[index]
      const from = reply.slice(0,2) as Square
      const to = reply.slice(2,4) as Square
      const piece = next.get(from)
      const promotes = piece?.type === 'p' && ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))
      next.move({ from, to, ...(promotes ? { promotion: (reply.slice(4,5) || 'q') as 'q'|'r'|'b'|'n' } : {}) })
      index += 1
    }
    setPuzzleGame(next); setSolutionIndex(index)
    if (index >= puzzle.solution.length) {
      setPuzzleSolved(true); setPuzzleMessage('Correto! Você encontrou a sequência.'); recordSuccess()
      if (rushActive) { setRushScore(score => score + 1); void loadNewPuzzle('next') }
    } else setPuzzleMessage('Boa! Continue calculando a sequência.')
  }

  const nav: { id: Section; label: string; icon: typeof BookOpen }[] = [
    { id:'openings', label:'Aberturas', icon:BookOpen },
    { id:'studies', label:'Estudos', icon:BookOpen },
    { id:'repertoire', label:'Repertório', icon:BookmarkPlus },
    { id:'puzzles', label:'Puzzles', icon:Target },
    { id:'academy', label:'Academia', icon:GraduationCap },
  ]

  return <section className="learning-hub" aria-labelledby="learning-title">
    <div className="learning-heading">
      <div><span className="engine-kicker"><GraduationCap size={14}/> CONHECIMENTO · FASE 4</span><h2 id="learning-title">Estude com intenção. Evolua com método.</h2><p>Um espaço de estudo local-first para transformar conhecimento em decisões no tabuleiro.</p></div>
      <div className="learning-progress-ring"><b>{lessonPercent}%</b><span>Academia</span></div>
    </div>
    <div className="learning-stats">
      <div><Library size={16}/><b>{OPENINGS.length}</b><span>aberturas catalogadas</span></div>
      <div><BookmarkPlus size={16}/><b>{progress.repertoire.length}</b><span>linhas no repertório</span></div>
      <div><Target size={16}/><b>{progress.puzzleRating}</b><span>rating interno de puzzles</span></div>
      <div><Trophy size={16}/><b>{progress.puzzlesSolved}</b><span>puzzles resolvidos</span></div>
    </div>
    <nav className="learning-tabs" aria-label="Seções de estudo">
      {nav.map(item => { const Icon = item.icon; return <button key={item.id} className={section===item.id?'active':''} onClick={()=>setSection(item.id)}><Icon size={15}/>{item.label}</button> })}
    </nav>

    {section==='openings' && <div className="learning-content">
      <div className="learning-section-title"><div><span>ENCICLOPÉDIA</span><h3>Aberturas e códigos ECO</h3></div><small>{filteredOpenings.length} de {OPENINGS.length} linhas</small></div>
      <div className="opening-filters"><label className="learning-search"><Search size={15}/><input value={openingSearch} onChange={event=>setOpeningSearch(event.target.value)} placeholder="Buscar nome, código ECO ou ideia..."/></label><select value={familyFilter} onChange={event=>setFamilyFilter(event.target.value)}>{families.map(family=><option key={family}>{family}</option>)}</select></div>
      <div className="opening-layout">
        <div className="opening-list">{filteredOpenings.map(opening=><button key={opening.id} className={selectedOpening.id===opening.id?'selected':''} onClick={()=>setSelectedOpeningId(opening.id)}><span className="opening-eco">{opening.eco}</span><span><b>{opening.name}</b><small>{opening.family}</small></span><ChevronRight size={15}/></button>)}{!filteredOpenings.length&&<p className="learning-empty">Nenhuma abertura encontrada.</p>}</div>
        <article className="opening-detail"><div className="opening-detail-head"><div><span className="opening-eco large">{selectedOpening.eco}</span><h3>{selectedOpening.name}</h3></div><span className="learning-tag">{selectedOpening.family}</span></div><p>{selectedOpening.description}</p><div className="opening-moves"><span>LINHA PRINCIPAL · SAN</span><p>{selectedOpening.moves.map((move,index)=><b key={index}>{index%2===0&&<i>{Math.floor(index/2)+1}.</i>} {move} </b>)}</p><small>FEN após a sequência: {openingPreview.fen}</small></div><div className="opening-ideas"><b>Ideias estratégicas</b>{selectedOpening.ideas.map(idea=><p key={idea}>• {idea}</p>)}</div><div className="opening-ideas"><b>Variantes para explorar</b><div className="opening-variation-list">{selectedOpening.variations.map(variation=><span key={variation}>{variation}</span>)}</div></div><div className="repertoire-add"><label>Adicionar ao repertório como<select value={repertoireColor} onChange={event=>setRepertoireColor(event.target.value as 'white'|'black')}><option value="white">Brancas</option><option value="black">Pretas</option></select></label><textarea value={repertoireNote} onChange={event=>setRepertoireNote(event.target.value)} placeholder="Anotações pessoais (opcional)"/><button className="gold-button" onClick={addToRepertoire} disabled={progress.repertoire.some(entry=>entry.openingId===selectedOpening.id&&entry.color===repertoireColor)}><BookmarkPlus size={15}/> Adicionar linha</button></div></article>
      </div>
    </div>}

    {section==='studies' && <StudyExplorer />}

    {section==='repertoire' && <div className="learning-content"><div className="learning-section-title"><div><span>SEU ESTUDO</span><h3>Repertório pessoal</h3></div><small>Salvo neste dispositivo</small></div><p className="learning-intro">Organize as aberturas que deseja estudar com cada cor. Suas anotações ficam no navegador e não exigem conta.</p>{progress.repertoire.length? <div className="repertoire-list">{progress.repertoire.map(entry=>{const opening=OPENINGS.find(item=>item.id===entry.openingId);if(!opening)return null;return <article key={entry.openingId+entry.color}><div className="repertoire-card-head"><div><span className="opening-eco">{opening.eco}</span><b>{opening.name}</b><small>{entry.color==='white'?'Repertório de brancas':'Repertório de pretas'}</small></div><button aria-label="Remover do repertório" onClick={()=>removeRepertoire(entry.openingId,entry.color)}><Trash2 size={15}/></button></div><p>{opening.moves.join(' ')}</p><textarea value={entry.notes} onChange={event=>updateRepertoire(entry.openingId,entry.color,event.target.value)} placeholder="Suas ideias, planos e variantes..."/></article>})}</div>:<div className="learning-empty large"><BookmarkPlus size={24}/><b>Seu repertório ainda está vazio.</b><span>Abra a Enciclopédia, escolha uma abertura e adicione-a com as brancas ou pretas.</span><button onClick={()=>setSection('openings')}>Explorar aberturas</button></div>}</div>}

    {section==='puzzles' && <div className="learning-content"><div className="learning-section-title"><div><span>TREINO TÁTICO</span><h3>Resolva posições</h3></div><small>Rating próprio · local</small></div><div className="puzzle-mode-tabs"><button className={puzzleMode==='daily'?'active':''} onClick={()=>{if(rushActive)endRush();setPuzzleMode('daily')}}>Puzzle do dia / treino</button><button className={puzzleMode==='rush'?'active':''} onClick={()=>{if(rushActive)endRush();setPuzzleMode('rush')}}>Puzzle Rush · 3 min</button></div><label className="tactic-filter">Filtrar categoria<select aria-label="Filtrar categoria" value={tacticFilter} onChange={event=>setTacticFilter(event.target.value)}><option value="Todas">Todas as categorias</option>{TACTIC_CATEGORIES.map(category=><option key={category.id} value={category.id}>{category.label}</option>)}</select></label><div className="tactic-catalog" aria-label="Categorias de treinamento tático">{TACTIC_CATEGORIES.filter(category=>tacticFilter==='Todas'||category.id===tacticFilter).map(category=><a key={category.id} href={`https://lichess.org/training/${category.themes[0]}`} target="_blank" rel="noreferrer"><b>{category.label}</b><span>{category.description}</span></a>)}</div><div className="puzzle-layout"><div className="puzzle-board-column">{puzzle&&puzzleGame?<><PuzzleBoard game={puzzleGame} disabled={puzzleSolved||puzzleLoading||(puzzleMode==='rush'&&!rushActive)} onMove={handlePuzzleMove}/><div className="puzzle-board-caption"><span>{puzzleGame.turn()==='w'?'Brancas':'Pretas'} jogam</span><span>{puzzle.source==='Lichess'?'Fonte: Lichess':'Banco offline'}</span></div></>:<div className="puzzle-board-empty"><PuzzleIcon size={30}/><b>Pronto para calcular?</b><span>Carregue um exercício para começar.</span></div>}</div><div className="puzzle-side"><div className="puzzle-rating"><span>SEU RATING INTERNO</span><b>{progress.puzzleRating}</b><small>{progress.puzzlesSolved} resolvidos · sequência {progress.currentStreak}</small></div>{puzzle&&<div className="puzzle-meta"><span>Rating da posição: {puzzle.rating}</span><span>Temas originais: {puzzle.themes.slice(0,5).join(', ')||'Tática geral'}</span><div className="puzzle-category-tags">{puzzleCategories.length?puzzleCategories.map(category=><span key={category.id} title={category.description}>{category.label}</span>):<span>Tática geral</span>}</div></div>}<div className="puzzle-message" role="status">{puzzleLoading?<><LoaderCircle size={15}/> Buscando exercício...</>:puzzleMessage||'Procure primeiro xeques, capturas e ameaças.'}</div>{puzzleMode==='rush'?<><div className="rush-clock"><Clock3 size={16}/><b>{Math.floor(rushSeconds/60)}:{String(rushSeconds%60).padStart(2,'0')}</b><span>{rushScore} pontos</span></div>{!rushActive?<button className="gold-button" onClick={()=>void startRush()}><Sparkles size={15}/> Iniciar Rush de 3 minutos</button>:<button className="learning-secondary" onClick={endRush}>Encerrar Rush</button>}<small>Recorde: {progress.bestRush} pontos. Um erro encerra a rodada.</small></>:<><button className="gold-button" onClick={()=>void loadNewPuzzle(puzzle?'next':'daily')} disabled={puzzleLoading}><Target size={15}/>{puzzle?'Próximo puzzle':'Carregar puzzle do dia'}</button><button className="learning-secondary" onClick={()=>void loadNewPuzzle('next')} disabled={puzzleLoading}>Puzzle aleatório</button></>}<div className="puzzle-record"><span>Melhor sequência</span><b>{progress.bestStreak}</b><span>Tentativas registradas</span><b>{progress.puzzleAttempts}</b></div></div></div></div>}

    {section==='academy' && <div className="learning-content"><div className="learning-section-title"><div><span>FORMAÇÃO PROGRESSIVA</span><h3>Academia Korczak</h3></div><small>{progress.completedLessons.length}/{LESSONS.length} aulas</small></div><div className="academy-progress"><div><span>Progresso do curso</span><b>{lessonPercent}%</b></div><div className="academy-progress-track"><span style={{width:`${lessonPercent}%`}}/></div></div><div className="competency-grid" aria-label="Competências individuais">{competencyProgress.map(item=><div key={item.category}><div><b>{item.category}</b><span>{item.completed}/{item.total}</span></div><div className="academy-progress-track"><span style={{width:`${item.percent}%`}}/></div></div>)}</div><div className="academy-layout"><div className="academy-lessons">{LESSONS.map((lesson,index)=><button key={lesson.id} className={lessonId===lesson.id?'selected':''} onClick={()=>{setLessonId(lesson.id);setAnswer(null)}}><span className="academy-number">{progress.completedLessons.includes(lesson.id)?<Check size={15}/>:String(index+1).padStart(2,'0')}</span><span><small>{lesson.category} · {lesson.level}</small><b>{lesson.title}</b><i>{lesson.minutes} min</i></span></button>)}</div><article className="academy-lesson"><div className="academy-lesson-meta"><span>{selectedLesson.category}</span><span><Clock3 size={13}/>{selectedLesson.minutes} min</span></div><h3>{selectedLesson.title}</h3>{selectedLesson.body.map(paragraph=><p key={paragraph}>{paragraph}</p>)}<div className="academy-quiz"><span><Lightbulb size={15}/> VERIFIQUE SEU ENTENDIMENTO</span><b>{selectedLesson.question}</b><div>{selectedLesson.options.map((option,index)=><button key={option} className={answer===index?(index===selectedLesson.answer?'correct':'incorrect'):''} onClick={()=>{setAnswer(index);if(index===selectedLesson.answer)setProgress(previous=>({...previous,completedLessons:previous.completedLessons.includes(selectedLesson.id)?previous.completedLessons:[...previous.completedLessons,selectedLesson.id]}))}}>{String.fromCharCode(65+index)}. {option}</button>)}</div>{answer!==null&&<p className={answer===selectedLesson.answer?'quiz-feedback correct':'quiz-feedback incorrect'}>{answer===selectedLesson.answer?'Resposta correta. Aula concluída!':'Ainda não. Tente novamente.'} {answer===selectedLesson.answer&&selectedLesson.explanation}</p>}</div><div className="academy-lesson-footer"><span>{progress.completedLessons.includes(selectedLesson.id)?'Aula concluída':'Responda corretamente para concluir'}</span><button onClick={()=>{const index=LESSONS.findIndex(lesson=>lesson.id===lessonId);setLessonId(LESSONS[(index+1)%LESSONS.length].id);setAnswer(null)}}>Próxima aula <ChevronRight size={15}/></button></div></article></div></div>}
  </section>
}
\nexport default memo(LearningHub)\n