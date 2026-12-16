import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PublicGameMonitor from './PublicGameMonitor'
import { fetchLichessCurrentGame, fetchLichessGamePgn, streamLichessGame } from './lichess-api'

vi.mock('./lichess-api', () => ({
  fetchLichessCurrentGame: vi.fn(),
  fetchLichessGamePgn: vi.fn(),
  streamLichessGame: vi.fn(),
}))

afterEach(() => { cleanup(); vi.clearAllMocks() })

const currentGame = {
  id: 'AbCd1234',
  status: 'started',
  initialFen: 'startpos',
  speed: 'blitz',
  rated: true,
  players: { white: { user: { name: 'alpha' } }, black: { user: { name: 'beta' } } },
}

describe('monitor de partidas pela API pública', () => {
  it('não consulta o provedor antes da ação explícita', () => {
    render(<PublicGameMonitor onAnalyzePgn={vi.fn()}/>)
    expect(screen.getByRole('button', { name: 'Acompanhar' })).toHaveProperty('disabled', true)
    expect(fetchLichessCurrentGame).not.toHaveBeenCalled()
  })

  it('acompanha posições públicas sem executar análise durante a partida', async () => {
    vi.mocked(fetchLichessCurrentGame).mockResolvedValue(currentGame)
    vi.mocked(streamLichessGame).mockImplementation(async (_id, onPosition) => {
      onPosition({ fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', lastMove: 'e2e4', whiteClock: 29000, blackClock: 30000 })
      return { finished: false, status: 'started' }
    })
    const onAnalyze = vi.fn()
    render(<PublicGameMonitor onAnalyzePgn={onAnalyze}/>)
    fireEvent.change(screen.getByLabelText('Usuário Lichess'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acompanhar' }))
    expect(await screen.findByText('alpha × beta')).toBeTruthy()
    expect(screen.getByText('Último lance: e2e4')).toBeTruthy()
    expect(onAnalyze).not.toHaveBeenCalled()
    expect(streamLichessGame).toHaveBeenCalledWith('AbCd1234', expect.any(Function), expect.any(AbortSignal))
  })

  it('envia o PGN ao painel de análise somente depois da partida terminar', async () => {
    vi.mocked(fetchLichessCurrentGame).mockResolvedValue({ ...currentGame, status: 'mate' })
    vi.mocked(fetchLichessGamePgn).mockResolvedValue('[Result "1-0"]\n\n1. e4 e5 2. Qh5 1-0')
    const onAnalyze = vi.fn()
    render(<PublicGameMonitor onAnalyzePgn={onAnalyze}/>)
    fireEvent.change(screen.getByLabelText('Usuário Lichess'), { target: { value: 'alpha' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acompanhar' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar para Análise' }))
    expect(onAnalyze).toHaveBeenCalledWith('[Result "1-0"]\n\n1. e4 e5 2. Qh5 1-0')
    expect(streamLichessGame).not.toHaveBeenCalled()
  })
})
