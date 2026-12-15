export type RepertoireEntry = { openingId: string; color: 'white' | 'black'; notes: string }
export type LearningProgress = {
  completedLessons: string[]
  puzzleRating: number
  puzzlesSolved: number
  puzzleAttempts: number
  currentStreak: number
  bestStreak: number
  bestRush: number
  repertoire: RepertoireEntry[]
}
const KEY = 'korczak-chess.learning.v1'
const DEFAULTS: LearningProgress = {
  completedLessons: [], puzzleRating: 800, puzzlesSolved: 0, puzzleAttempts: 0,
  currentStreak: 0, bestStreak: 0, bestRush: 0, repertoire: [],
}
export function loadLearningProgress(): LearningProgress {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<LearningProgress> | null
    if (!value || typeof value !== 'object') return DEFAULTS
    return {
      completedLessons: Array.isArray(value.completedLessons) ? value.completedLessons.filter((id): id is string => typeof id === 'string') : [],
      puzzleRating: Number.isFinite(value.puzzleRating) ? Math.max(100, Math.min(3000, Number(value.puzzleRating))) : 800,
      puzzlesSolved: Number.isFinite(value.puzzlesSolved) ? Math.max(0, Number(value.puzzlesSolved)) : 0,
      puzzleAttempts: Number.isFinite(value.puzzleAttempts) ? Math.max(0, Number(value.puzzleAttempts)) : 0,
      currentStreak: Number.isFinite(value.currentStreak) ? Math.max(0, Number(value.currentStreak)) : 0,
      bestStreak: Number.isFinite(value.bestStreak) ? Math.max(0, Number(value.bestStreak)) : 0,
      bestRush: Number.isFinite(value.bestRush) ? Math.max(0, Number(value.bestRush)) : 0,
      repertoire: Array.isArray(value.repertoire) ? value.repertoire.filter((item): item is RepertoireEntry =>
        !!item && typeof item === 'object' && typeof item.openingId === 'string' &&
        (item.color === 'white' || item.color === 'black') && typeof item.notes === 'string'
      ) : [],
    }
  } catch { return DEFAULTS }
}
export function saveLearningProgress(value: LearningProgress): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(value)); return true } catch { return false }
}
