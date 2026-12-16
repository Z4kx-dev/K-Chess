import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import EnginePanel from './EnginePanel'
import { ENGINE_PREFERENCES_KEY } from './storage'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window, 'crossOriginIsolated')
})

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


  it('sincroniza a cor escolhida com a orientação do tabuleiro', () => {
    const onHumanColor = vi.fn()
    render(<EnginePanel fen="start" pgn="" result="*" turn="w" finished={false} onMove={() => {}} onHumanTurn={() => {}} onHumanColor={onHumanColor}/>)
    fireEvent.change(screen.getByLabelText('Seu lado'), { target: { value: 'b' } })
    expect(onHumanColor).toHaveBeenLastCalledWith('b')
  })

  it('apresenta os limites de força e o orçamento de cálculo', () => {
    render(<EnginePanel fen="start" pgn="" result="*" turn="w" finished={false} onMove={() => {}} onHumanTurn={() => {}} onHumanColor={() => {}} />)
    expect(screen.getAllByText(/Skill Level/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Hash/)).toBeTruthy()
    expect(screen.getByText(/Threads/)).toBeTruthy()
    expect(screen.getByText(/MultiPV/)).toBeTruthy()
    expect(screen.getByText(/Orçamento de busca/)).toBeTruthy()
    expect(screen.getByLabelText('Precisão máxima da IA')).toHaveValue('100')
    fireEvent.change(screen.getByLabelText('Precisão máxima da IA'), { target: { value: '54' } })
    expect(JSON.parse(localStorage.getItem(ENGINE_PREFERENCES_KEY) ?? '{}').maxAccuracy).toBe(54)
  })
})

class RespondingWorker {
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  constructor() { queueMicrotask(() => this.emit({ type: 'engine-ready' })) }
  postMessage(message: string) {
    if (message === 'uci') queueMicrotask(() => this.emit('uciok'))
    if (message === 'isready') queueMicrotask(() => this.emit('readyok'))
    if (message.startsWith('go depth')) queueMicrotask(() => {
      this.emit('info depth 8 score cp 30 nodes 10 nps 1000 time 2 pv e2e4')
      this.emit('bestmove e2e4')
    })
  }
  emit(data: unknown) { this.onmessage?.({ data } as MessageEvent) }
  terminate() {}
}

describe('fluxo de relatório após partida contra IA', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', RespondingWorker)
    Object.defineProperty(window, 'crossOriginIsolated', { configurable: true, value: true })
  })
  it('encerra a partida e disponibiliza a revisão Stockfish', async () => {
    const callbacks = { onMove: () => {}, onHumanTurn: () => {}, onHumanColor: () => {} }
    const view = render(<EnginePanel fen="start" pgn="" result="*" turn="w" finished={false} {...callbacks}/>)
    fireEvent.click(screen.getByRole('button', { name: /Jogar contra IA/ }))
    await waitFor(() => expect(screen.getByText('PARTIDA ATIVA')).toBeTruthy())
    view.rerender(<EnginePanel fen="fen-final" pgn="1. e4" result="1-0" turn="b" finished={true} {...callbacks}/>)
    fireEvent.click(await screen.findByRole('button', { name: /Gerar relatório/ }))
    expect(await screen.findByText('Momentos críticos')).toBeTruthy()
    expect(screen.getByText('Vitória das brancas')).toBeTruthy()
    expect(screen.getAllByText(/Índice interno estimado/)).toHaveLength(2)
  })
})
