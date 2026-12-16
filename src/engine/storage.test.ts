import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_ENGINE_PREFERENCES, ENGINE_PREFERENCES_KEY, loadEnginePreferences, saveEnginePreferences } from './storage'
import { engineSettingsFromPlatformRating } from './rating-profiles'

afterEach(() => localStorage.clear())

describe('perfis de rating por plataforma', () => {
  it('converte referências de rating em força limitada e reproduzível', () => {
    expect(engineSettingsFromPlatformRating({ platform: 'chesscom-rapid', rating: 400 }).skillLevel).toBe(0)
    expect(engineSettingsFromPlatformRating({ platform: 'lichess-rapid', rating: 1700 }).skillLevel).toBe(10)
    expect(engineSettingsFromPlatformRating({ platform: 'fide', rating: 2800 }).skillLevel).toBe(20)
  })
  it('limita entradas fora da faixa de cada plataforma', () => {
    expect(engineSettingsFromPlatformRating({ platform: 'fide', rating: 9000 })).toMatchObject({ rating: 2800, skillLevel: 20, elo: 3190 })
  })
  it('mantém a plataforma escolhida como referência explícita', () => {
    expect(engineSettingsFromPlatformRating({ platform: 'lichess-rapid', rating: 1800 }).platform).toBe('lichess-rapid')
  })
})

describe('persistência de configurações Engine Lab', () => {
  it('usa valores padrão quando não há preferências', () => {
    expect(loadEnginePreferences()).toEqual(DEFAULT_ENGINE_PREFERENCES)
  })
  it('salva e restaura força, orçamento e perfil de rating', () => {
    const value = { ...DEFAULT_ENGINE_PREFERENCES, color: 'b' as const, ratingPlatform: 'fide' as const, platformRating: 2100, depth: 14, maxAccuracy: 54 }
    saveEnginePreferences(value)
    expect(localStorage.getItem(ENGINE_PREFERENCES_KEY)).toBeTruthy()
    expect(loadEnginePreferences()).toMatchObject(value)
  })
  it('recupera-se de JSON corrompido e limita valores inválidos', () => {
    localStorage.setItem(ENGINE_PREFERENCES_KEY, '{')
    expect(loadEnginePreferences()).toEqual(DEFAULT_ENGINE_PREFERENCES)
    localStorage.setItem(ENGINE_PREFERENCES_KEY, JSON.stringify({ skill: 99, elo: 1, hash: 7, multiPv: 12 }))
    expect(loadEnginePreferences()).toMatchObject({ skill: 20, elo: 1320, hash: 16, multiPv: 5, maxAccuracy: 100 })
    localStorage.setItem(ENGINE_PREFERENCES_KEY, JSON.stringify({ maxAccuracy: -20 }))
    expect(loadEnginePreferences().maxAccuracy).toBe(0)
    localStorage.setItem(ENGINE_PREFERENCES_KEY, JSON.stringify({ maxAccuracy: 160 }))
    expect(loadEnginePreferences().maxAccuracy).toBe(100)
    localStorage.setItem(ENGINE_PREFERENCES_KEY, JSON.stringify({ depth: 80 }))
    expect(loadEnginePreferences().depth).toBe(50)
  })
})
