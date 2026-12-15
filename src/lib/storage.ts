const KEY = 'korczak-chess.preferences.v1'
export type Preferences = { coordinates: boolean; boardTheme: 'classic' | 'green' | 'blue'; pieceSet: 'classic' | 'modern' }
const DEFAULTS: Preferences = { coordinates: true, boardTheme: 'classic', pieceSet: 'classic' }

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const value = JSON.parse(raw) as Partial<Preferences>
    return {
      coordinates: typeof value.coordinates === 'boolean' ? value.coordinates : DEFAULTS.coordinates,
      boardTheme: ['classic', 'green', 'blue'].includes(value.boardTheme ?? '') ? value.boardTheme! : DEFAULTS.boardTheme,
      pieceSet: value.pieceSet === 'modern' ? 'modern' : DEFAULTS.pieceSet,
    }
  } catch { return DEFAULTS }
}
export function savePreferences(value: Preferences) {
  try { localStorage.setItem(KEY, JSON.stringify(value)); return true } catch { return false }
}