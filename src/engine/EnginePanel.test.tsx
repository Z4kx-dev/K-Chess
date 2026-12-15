import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import EnginePanel from './EnginePanel'
import { ENGINE_PREFERENCES_KEY } from './storage'

afterEach(() => { cleanup(); localStorage.clear() })

describe('Engine Lab e perfis de rating', () => {
  it('aplica uma referência Lichess e persiste as configurações', () => {
    render(<EnginePanel fen="start" pgn="" result="*" turn="w" finished={false} onMove={() => {}} onHumanTurn={() => {}} onHumanColor={() => {}} />)
    fireEvent.change(screen.getByLabelText('Plataforma'), { target: { value: 'lichess-rapid' } })
    const sliders = screen.getAllByRole('slider')
    fireEvent.change(sliders[0], { target: { value: '1700' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar referência' }))
    expect(sliders[1]).toHaveValue('10')
    const stored = JSON.parse(localStorage.getItem(ENGINE_PREFERENCES_KEY) ?? '{}')
    expect(stored.ratingPlatform).toBe('lichess-rapid')
    expect(stored.platformRating).toBe(1700)
    expect(stored.skill).toBe(10)
  })

  it('apresenta os limites de força e o orçamento de cálculo', () => {
    render(<EnginePanel fen="start" pgn="" result="*" turn="w" finished={false} onMove={() => {}} onHumanTurn={() => {}} onHumanColor={() => {}} />)
    expect(screen.getByText(/Skill Level/)).toBeTruthy()
    expect(screen.getByText(/Hash/)).toBeTruthy()
    expect(screen.getByText(/Threads/)).toBeTruthy()
    expect(screen.getByText(/MultiPV/)).toBeTruthy()
    expect(screen.getByText(/Orçamento de busca/)).toBeTruthy()
  })
})
