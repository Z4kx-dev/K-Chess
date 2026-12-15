import type { RatingPlatform } from './rating-profiles'

export type EnginePreferences = {
  color: 'w' | 'b'
  profile: number
  skill: number
  limitStrength: boolean
  elo: number
  hash: number
  threads: number
  budgetMode: 'depth' | 'time'
  depth: number
  moveTime: number
  multiPv: number
  ratingPlatform: RatingPlatform
  platformRating: number
  maxAccuracy: number
}

export const ENGINE_PREFERENCES_KEY = 'korczak-chess.engine.v1'
export const DEFAULT_ENGINE_PREFERENCES: EnginePreferences = {
  color: 'w', profile: 0, skill: 4, limitStrength: true, elo: 1500, hash: 16,
  threads: 1, budgetMode: 'depth', depth: 8, moveTime: 1000, multiPv: 1,
  ratingPlatform: 'chesscom-rapid', platformRating: 900, maxAccuracy: 100,
}

export function loadEnginePreferences(): EnginePreferences {
  try {
    const raw = localStorage.getItem(ENGINE_PREFERENCES_KEY)
    if (!raw) return DEFAULT_ENGINE_PREFERENCES
    const value = JSON.parse(raw) as Partial<EnginePreferences>
    const platform = value.ratingPlatform === 'lichess-rapid' || value.ratingPlatform === 'fide' ? value.ratingPlatform : 'chesscom-rapid'
    return {
      ...DEFAULT_ENGINE_PREFERENCES,
      ...value,
      color: value.color === 'b' ? 'b' : 'w',
      profile: Math.max(0, Math.min(4, Math.round(value.profile ?? 0))),
      skill: Math.max(0, Math.min(20, Math.round(value.skill ?? 4))),
      elo: Math.max(1320, Math.min(3190, Math.round(value.elo ?? 1500))),
      hash: [8, 16, 32, 64].includes(value.hash ?? 16) ? value.hash! : 16,
      threads: Math.max(1, Math.min(8, Math.round(value.threads ?? 1))),
      budgetMode: value.budgetMode === 'time' ? 'time' : 'depth',
      depth: Math.max(5, Math.min(20, Math.round(value.depth ?? 8))),
      moveTime: Math.max(100, Math.min(5000, Math.round(value.moveTime ?? 1000))),
      multiPv: Math.max(1, Math.min(5, Math.round(value.multiPv ?? 1))),
      ratingPlatform: platform,
      platformRating: Math.max(400, Math.min(3000, Math.round(value.platformRating ?? 900))),
      maxAccuracy: Math.max(0, Math.min(100, Math.round(value.maxAccuracy ?? 100))),
    }
  } catch {
    return DEFAULT_ENGINE_PREFERENCES
  }
}

export function saveEnginePreferences(preferences: EnginePreferences) {
  try { localStorage.setItem(ENGINE_PREFERENCES_KEY, JSON.stringify(preferences)) } catch { /* storage may be unavailable or full */ }
}
