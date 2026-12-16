const KEY = 'korczak-chess.preferences.v1'
export type Preferences = { coordinates: boolean; boardTheme: 'neo'; pieceSet: 'neo' }
const DEFAULTS: Preferences = { coordinates: true, boardTheme: 'neo', pieceSet: 'neo' }

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const value = JSON.parse(raw) as Partial<Preferences>
    return {
      coordinates: typeof value.coordinates === 'boolean' ? value.coordinates : DEFAULTS.coordinates,
      boardTheme: 'neo',
      pieceSet: 'neo',
    }
  } catch { return DEFAULTS }
}
export function savePreferences(value: Preferences) {
  try { localStorage.setItem(KEY, JSON.stringify({ coordinates: value.coordinates, boardTheme: 'neo', pieceSet: 'neo' })); return true } catch { return false }
}
