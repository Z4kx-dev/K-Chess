import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Chess } from 'chess.js'
import AnalysisPanel from './AnalysisPanel'
import { buildAnalysisPositions, evaluatePosition, mergeMultiPvLines, previewPrincipalVariation, scoreForAnalysis } from './analysis-utils'
import type { EngineLine, UciEngine } from '../engine/uci'

vi.mock('../engine/uci', () => {
  type MockLine = { type: 'info'; depth: number; score: number; mate: null; pv: string[]; nodes: number; nps: number; timeMs: number; multipv: number } | { type: 'bestmove'; move: string }
  class MockEngine {
    listeners = new Set<(line: MockLine) => void>()
    async initialize() {}
    async configure() {}
    onLine(listener: (line: MockLine) => void) { this.listeners.add(listener); return () => this.listeners.delete(listener) }
    analyze() {
      window.setTimeout(() => {
        const lines: MockLine[] = [
          { type: 'info', depth: 9, score: 0.3, mate: null, pv: ['e2e4'], nodes: 100, nps: 1000, timeMs: 10, multipv: 1 },
          { type: 'info', depth: 9, score: 0.2, mate: null, pv: ['d2d4'], nodes: 100, nps: 1000, timeMs: 10, multipv: 2 },
          { type: 'bestmove', move: 'e2e4' },
        ]
        lines.forEach(line => this.listeners.forEach(listener => listener(line)))
      }, 0)
    }
    stop() {}
    dispose() { this.listeners.clear() }
  }
  return { UciEngine: MockEngine }
})

afterEach(() => cleanup())

const info = (multipv: number, score: number): Extract<EngineLine, { type: 'info' }> => ({ type: 'info', depth: 9, score, mate: null, pv: multipv === 1 ? ['e2e4'] : ['d2d4'], nodes: 100, nps: 1000, timeMs: 10, multipv })

describe('preparação da análise', () => {
  it('reconstrói cada posição de uma partida PGN', () => {
    const positions = buildAnalysisPositions('1. e4 e5 2. Nf3', '')
    expect(positions).toHaveLength(4)
    expect(positions.map(position => position.san)).toEqual(['Início', 'e4', 'e5', 'Nf3'])
    expect(positions[0].fen).toContain(' w KQkq ')
    expect(positions[3].fen).toContain(' b KQkq ')
  })

  it('usa e valida o FEN atual quando não há PGN', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1'
    expect(buildAnalysisPositions('', fen)[0].fen).toBe(fen)
    expect(() => buildAnalysisPositions('', '')).toThrow('Informe uma posição FEN ou uma partida PGN.')
    expect(() => buildAnalysisPositions('x'.repeat(100_001), fen)).toThrow('O PGN excede o limite de 100 KB.')
  })

  it('preserva a posição inicial personalizada declarada no PGN', () => {
    const game = new Chess()
    game.loadPgn('[SetUp "1"]\n[FEN "8/8/8/8/8/8/4k3/6K1 w - - 0 1"]\n\n1. Kh1')
    const positions = buildAnalysisPositions('[SetUp "1"]\n[FEN "8/8/8/8/8/8/4k3/6K1 w - - 0 1"]\n\n1. Kh1', '')
    expect(positions[0].fen).toBe(game.history({ verbose: true })[0].before)
  })

  it('recebe todas as linhas MultiPV e mantém PV1 como avaliação principal', async () => {
    const listener: { current?: (line: EngineLine) => void } = {}
    const engine = { onLine: (callback: (line: EngineLine) => void) => { listener.current = callback; return () => { listener.current = undefined } }, analyze: () => {} } as unknown as UciEngine
    const cancel: { current: (() => void) | null } = { current: null }
    const received: number[] = []
    const pending = evaluatePosition(engine, 'start', 9, line => received.push(line.multipv), callback => { cancel.current = callback })
    listener.current?.(info(1, 0.2))
    listener.current?.(info(2, 0.1))
    expect(received).toEqual([1, 2])
    cancel.current?.()
    await expect(pending).resolves.toBeNull()
  })

  it('mantém e substitui linhas MultiPV pela classificação da variante', () => {
    const lines = mergeMultiPvLines([info(1, 0.2)], info(2, 0.1))
    expect(lines.map(line => line.multipv)).toEqual([1, 2])
    expect(mergeMultiPvLines(lines, info(1, 0.4)).map(line => line.score)).toEqual([0.4, 0.1])
  })

  it('reproduz uma variante MultiPV em SAN e FEN navegáveis', () => {
    const preview = previewPrincipalVariation('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e4', 'e7e5', 'g1f3'])
    expect(preview.map(move => move.san)).toEqual(['e4', 'e5', 'Nf3'])
    expect(preview).toHaveLength(3)
    expect(previewPrincipalVariation('invalid', ['e2e4'])).toEqual([])
  })

  it('converte mate 0 para a perspectiva correta das brancas', () => {
    const whiteMated = new Chess()
    whiteMated.loadPgn('1. f3 e5 2. g4 Qh4#')
    const blackMated = new Chess()
    blackMated.loadPgn('1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#')
    expect(scoreForAnalysis({ ...info(1, 0), score: null, mate: 0 }, whiteMated.fen())).toBe(-100)
    expect(scoreForAnalysis({ ...info(1, 0), score: null, mate: 0 }, blackMated.fen())).toBe(100)
    const mateInThree = scoreForAnalysis({ ...info(1, 0), score: null, mate: 3 }, whiteMated.fen())
    const mateInSeven = scoreForAnalysis({ ...info(1, 0), score: null, mate: 7 }, whiteMated.fen())
    expect(mateInThree).toBeGreaterThan(mateInSeven!)
  })
})

describe('painel de análise', () => {
  it('mostra a revisão PGN e os controles de profundidade e MultiPV', () => {
    render(<AnalysisPanel currentFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" currentPgn="1. e4 e5" />)
    expect(screen.getByRole('heading', { name: 'Revisão de partida e posição' })).toBeTruthy()
    expect(screen.getByLabelText('Partida PGN')).toHaveProperty('value', '1. e4 e5')
    expect(screen.getByRole('button', { name: /Analisar com Stockfish/ })).toBeTruthy()
    expect((screen.getByLabelText('Linhas MultiPV') as HTMLSelectElement).value).toBe('3')
  })

  it('mostra as linhas alternativas após a análise terminar', async () => {
    render(<AnalysisPanel currentFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" currentPgn="1. e4" />)
    fireEvent.click(screen.getByRole('button', { name: /Analisar com Stockfish/ }))
    expect(await screen.findByText(/1 lances avaliados/)).toBeTruthy()
    expect(screen.getByText(/PV 1:/)).toBeTruthy()
    expect(screen.getByText(/PV 2:/)).toBeTruthy()
  })
})
