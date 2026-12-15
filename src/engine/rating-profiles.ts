export type RatingPlatform = 'chesscom-rapid' | 'lichess-rapid' | 'fide'
export type PlatformRatingProfile = { platform: RatingPlatform; rating: number }

export const RATING_PLATFORMS: Record<RatingPlatform, { label: string; min: number; max: number; step: number }> = {
  'chesscom-rapid': { label: 'Chess.com Rapid', min: 400, max: 3000, step: 25 },
  'lichess-rapid': { label: 'Lichess Rapid', min: 400, max: 3000, step: 25 },
  fide: { label: 'FIDE clássico', min: 800, max: 2800, step: 25 },
}

/**
 * Maps a platform rating to conservative Stockfish controls.
 * This is a difficulty heuristic, not a statistical conversion between rating pools.
 */
export function engineSettingsFromPlatformRating(profile: PlatformRatingProfile) {
  const platform = RATING_PLATFORMS[profile.platform]
  const rating = Math.max(platform.min, Math.min(platform.max, Math.round(profile.rating)))
  const normalized = (rating - platform.min) / (platform.max - platform.min)
  const skillLevel = Math.max(0, Math.min(20, Math.round(normalized * 20)))
  const elo = Math.max(1320, Math.min(3190, Math.round(1320 + normalized * 1870)))
  return { platform: profile.platform, rating, skillLevel, elo }
}
