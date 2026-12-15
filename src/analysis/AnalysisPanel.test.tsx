import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import AnalysisPanel from './AnalysisPanel'

afterEach(() => cleanup())

describe('painel de análise', () => {
  it('mostra a revisão PGN e o controle de profundidade', () => {
    render(<AnalysisPanel currentFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" currentPgn="1. e4 e5" />)
    expect(screen.getByRole('heading', { name: 'Revisão de partida e posição' })).toBeTruthy()
    expect(screen.getByLabelText('Partida PGN')).toHaveProperty('value', '1. e4 e5')
    expect(screen.getByRole('button', { name: /Analisar com Stockfish/ })).toBeTruthy()
    expect((screen.getByLabelText('Linhas MultiPV') as HTMLSelectElement).value).toBe('3')
  })
})
