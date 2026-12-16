import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ProviderGames from './ProviderGames'
import { fetchLichessGames } from './public-games'

vi.mock('./public-games', () => ({
  fetchChessComGames: vi.fn(),
  fetchLichessGames: vi.fn(),
}))

afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('consulta de partidas públicas', () => {
  it('busca partidas Lichess e permite inspecionar o PGN', async () => {
    vi.mocked(fetchLichessGames).mockResolvedValue([{
      id: 'https://lichess.org/abc', provider: 'Lichess', url: 'https://lichess.org/abc',
      date: '2026.12.15', white: 'alpha', black: 'beta', result: '1-0', timeControl: 'rapid',
      pgn: '[Event "Rated"]\n\n1. e4 e5',
    }])
    render(<ProviderGames />)
    fireEvent.change(screen.getByLabelText('Nome de usuário'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: /Buscar partidas/ }))
    expect(await screen.findByText('alpha × beta')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver PGN' }))
    expect(screen.getByText(/1\. e4 e5/)).toBeTruthy()
    expect(fetchLichessGames).toHaveBeenCalledWith('alpha', expect.any(AbortSignal))
  })

  it('envia PGN concluído ao painel de análise', async () => {
    const pgn = '[Result "1-0"]\\n\\n1. e4 e5 1-0'
    vi.mocked(fetchLichessGames).mockResolvedValue([{
      id: 'https://lichess.org/abc', provider: 'Lichess', url: 'https://lichess.org/abc',
      date: '2026.12.15', white: 'alpha', black: 'beta', result: '1-0', timeControl: 'rapid', pgn,
    }])
    const onAnalyze = vi.fn()
    render(<ProviderGames onAnalyzePgn={onAnalyze}/>)
    fireEvent.change(screen.getByLabelText('Nome de usuário'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: /Buscar partidas/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ver PGN' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar para Análise' }))
    expect(onAnalyze).toHaveBeenCalledWith(pgn)
  })

  it('não consulta API com campo vazio', () => {
    render(<ProviderGames />)
    expect(screen.getByRole('button', { name: /Buscar partidas/ })).toHaveProperty('disabled', true)
    expect(fetchLichessGames).not.toHaveBeenCalled()
  })
})
