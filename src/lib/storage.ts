const KEY = 'kchess.preferences.v1'
export type Preferences = { sound: boolean; coordinates: boolean; boardTheme: 'classic' | 'green' | 'blue' }
const DEFAULTS: Preferences = { sound: false, coordinates: true, boardTheme: 'classic' }

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const value = JSON.parse(raw) as Partial<Preferences>
    return { ...DEFAULTS, ...value,
      boardTheme: ['classic', 'green', 'blue'].includes(value.boardTheme ?? '') ? value.boardTheme! : DEFAULTS.boardTheme,
      sound: typeof value.sound === 'boolean' ? value.sound : DEFAULTS.sound,
      coordinates: typeof value.coordinates === 'boolean' ? value.coordinates : DEFAULTS.coordinates }
  } catch { return DEFAULTS }
}
export function savePreferences(value: Preferences) {
  try { localStorage.setItem(KEY, JSON.stringify(value)); return true } catch { return false }
}