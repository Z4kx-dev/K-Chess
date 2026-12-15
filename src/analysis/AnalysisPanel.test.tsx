import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Chess } from 'chess.js'
import AnalysisPanel, { buildAnalysisPositions, evaluatePosition, mergeMultiPvLines, scoreForAnalysis } from './AnalysisPanel'
import type { EngineLine, UciEngine } from '../engine/uci'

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
})
