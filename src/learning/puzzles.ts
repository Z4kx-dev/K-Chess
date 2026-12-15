import { Chess, type PieceSymbol, type Square } from 'chess.js'
import { acquireLichessRequest, releaseLichessRequest } from '../live/public-games'

export type Puzzle = {
  id: string
  fen: string
  solution: string[]
  rating: number
  themes: string[]
  source: 'Lichess' | 'offline'
}

const OFFLINE_PUZZLES: Puzzle[] = [
  { id:'offline-mate-001', fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1', solution:['g6g7'], rating:800, themes:['mateIn1','mate'], source:'offline' },
  { id:'offline-mate-002', fen:'k7/8/1QK5/8/8/8/8/8 w - - 0 1', solution:['b6b7'], rating:850, themes:['mateIn1','mate'], source:'offline' },
]

function uci(move: { from: string; to: string; promotion?: string }) {
  return move.from + move.to + (move.promotion ?? '')
}

function validatePuzzle(puzzle: Puzzle): Puzzle {
  const game = new Chess(puzzle.fen)
  if (!puzzle.solution.length) throw new Error('Puzzle sem solução.')
  for (const expected of puzzle.solution) {
    const from = expected.slice(0,2) as Square
    const to = expected.slice(2,4) as Square
    const piece = game.get(from)
    const promotes = piece?.type === 'p' && ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))
    const move = game.move({ from, to, ...(promotes ? { promotion: (expected.slice(4,5) || 'q') as PieceSymbol } : {}) })
    if (!move || uci(move) !== expected) throw new Error('A solução contém um lance ilegal.')
  }
  return puzzle
}

export function getOfflinePuzzle(index = 0): Puzzle {
  const puzzle = OFFLINE_PUZZLES[index % OFFLINE_PUZZLES.length]
  return validatePuzzle(puzzle)
}

export function parseLichessPuzzle(payload: unknown): Puzzle {
  if (!payload || typeof payload !== 'object') throw new Error('Resposta inválida da Lichess.')
  const data = payload as {
    game?: { pgn?: string }
    puzzle?: { id?: string; initialPly?: number; solution?: string[]; rating?: number; themes?: string[] }
  }
  if (!data.game?.pgn || !data.puzzle || !Array.isArray(data.puzzle.solution)) throw new Error('A Lichess não retornou um puzzle completo.')
  const initialPly = Number(data.puzzle.initialPly)
  if (!Number.isInteger(initialPly) || initialPly < 0) throw new Error('Posição inicial do puzzle inválida.')
  const source = new Chess()
  source.loadPgn(data.game.pgn, { strict: false })
  const history = source.history()
  if (initialPly > history.length) throw new Error('Histórico do puzzle incompleto.')
  const game = new Chess()
  for (const san of history.slice(0, initialPly)) game.move(san)
  const solution = data.puzzle.solution.map(move => String(move).toLowerCase())
  return validatePuzzle({
    id: data.puzzle.id ?? 'lichess-puzzle',
    fen: game.fen(),
    solution,
    rating: Number.isFinite(data.puzzle.rating) ? Number(data.puzzle.rating) : 1500,
    themes: Array.isArray(data.puzzle.themes) ? data.puzzle.themes.map(String) : [],
    source: 'Lichess',
  })
}

let puzzleCooldownUntil = 0

export async function fetchPuzzle(kind: 'daily' | 'next' = 'next'): Promise<Puzzle> {
  if (Date.now() < puzzleCooldownUntil) {
    const seconds = Math.ceil((puzzleCooldownUntil - Date.now()) / 1000)
    throw new Error(`Aguarde ${seconds} segundos antes de consultar puzzles novamente.`)
  }
  if (!acquireLichessRequest()) throw new Error('Já existe uma consulta Lichess em andamento ou a Engine Live está ativa.')
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 12_000)
  try {
    const endpoint = kind === 'daily' ? 'https://lichess.org/api/puzzle/daily' : 'https://lichess.org/api/puzzle/next'
    const response = await fetch(endpoint, { headers: { Accept: 'application/json' }, signal: controller.signal })
    if (response.status === 429) {
      puzzleCooldownUntil = Date.now() + 60_000
      throw new Error('A Lichess limitou as consultas. Aguarde um minuto.')
    }
    if (!response.ok) throw new Error(`Lichess respondeu HTTP ${response.status}.`)
    return parseLichessPuzzle(await response.json())
  } finally {
    window.clearTimeout(timeout)
    releaseLichessRequest()
  }
}
