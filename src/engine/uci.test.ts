import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clampEngineSettings, parseInfoLine, UciEngine } from './uci'

class FakeWorker {
  static instances: FakeWorker[] = []
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  messages: string[] = []
  terminated = false

  constructor() { FakeWorker.instances.push(this) }

  postMessage(message: string) {
    this.messages.push(message)
    if (message === 'uci') queueMicrotask(() => this.emit('uciok'))
    if (message === 'isready') queueMicrotask(() => this.emit('readyok'))
  }

  emit(data: unknown) {
    this.onmessage?.({ data } as MessageEvent)
  }

  terminate() { this.terminated = true }
}

describe('configuração UCI', () => {
  it('limita força, Elo, memória, MultiPV e threads', () => {
    expect(clampEngineSettings({ skillLevel: 25, limitStrength: true, elo: 900, hashMb: 128, multiPv: 9, threads: 20, maxAccuracy: 140 })).toEqual({
      skillLevel: 20, limitStrength: true, elo: 1320, hashMb: 64, multiPv: 5, threads: 8, maxAccuracy: 100,
    })
  })

  it('converte centipawns para peões e mantém a avaliação do ponto de vista das brancas', () => {
    const white = parseInfoLine('info depth 12 score cp 34 nodes 1200 nps 50000 time 24 pv e2e4 e7e5', 'w')
    const black = parseInfoLine('info depth 12 score cp 34 nodes 1200 nps 50000 time 24 pv e7e5', 'b')
    expect(white?.type).toBe('info')
    if (white?.type === 'info') expect(white.score).toBeCloseTo(0.34)
    if (black?.type === 'info') expect(black.score).toBeCloseTo(-0.34)
  })

  it('interpreta mate, MultiPV e variação principal', () => {
    const line = parseInfoLine('info depth 18 multipv 2 score mate -3 nodes 900 pv g8f6')
    expect(line?.type).toBe('info')
    if (line?.type === 'info') {
      expect(line.mate).toBe(-3)
      expect(line.multipv).toBe(2)
      expect(line.pv).toEqual(['g8f6'])
    }
  })

  it('ignora mensagens que não são linhas info', () => {
    expect(parseInfoLine('bestmove e2e4')).toBeNull()
  })
})

describe('ciclo de vida do Worker UCI', () => {
  beforeEach(() => {
    FakeWorker.instances = []
    vi.stubGlobal('Worker', FakeWorker)
    Object.defineProperty(window, 'crossOriginIsolated', { configurable: true, value: true })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('bloqueia a criação do Worker quando o navegador não está isolado', () => {
    Object.defineProperty(window, 'crossOriginIsolated', { configurable: true, value: false })
    expect(() => new UciEngine()).toThrow(/isolamento|HTTPS|COOP|Service Worker/i)
    expect(FakeWorker.instances).toHaveLength(0)
  })

  it('converte o teto de precisão em limites efetivos de Skill Level e Elo', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv: 1, threads: 1, maxAccuracy: 0 })
    expect(worker.messages).toContain('setoption name Skill Level value 0')
    expect(worker.messages).toContain('setoption name UCI_LimitStrength value true')
    expect(worker.messages).toContain('setoption name UCI_Elo value 1320')
    await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv: 1, threads: 1, maxAccuracy: 100 })
    expect(worker.messages).toContain('setoption name Skill Level value 20')
    expect(worker.messages).toContain('setoption name UCI_LimitStrength value false')
    expect(worker.messages).toContain('setoption name UCI_Elo value 3190')
    engine.dispose()
  })

  it('converte o teto de precisão em limites efetivos de Skill Level e Elo', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv: 1, threads: 1, maxAccuracy: 54 })
    expect(worker.messages).toContain('setoption name Skill Level value 11')
    expect(worker.messages).toContain('setoption name UCI_LimitStrength value true')
    expect(worker.messages).toContain('setoption name UCI_Elo value 2330')
    engine.dispose()
  })

  it('reduz a profundidade e o tempo reais de busca conforme o teto de força', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    await engine.configure({ skillLevel: 20, limitStrength: false, elo: 3190, hashMb: 16, multiPv: 1, threads: 1, maxAccuracy: 50 })
    engine.analyze('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 16 })
    expect(worker.messages).toContain('go depth 8')
    engine.analyze('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'time', moveTimeMs: 1000 })
    expect(worker.messages).toContain('go movetime 500')
    engine.dispose()
  })

  it('aguarda o WASM, negocia UCI, aplica Threads e encerra o Worker', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup

    await engine.configure({ skillLevel: 12, limitStrength: true, elo: 1900, hashMb: 32, multiPv: 3, threads: 2, maxAccuracy: 100 })
    expect(worker.messages).toContain('uci')
    expect(worker.messages).toContain('setoption name Threads value 2')
    expect(worker.messages).toContain('setoption name MultiPV value 3')
    expect(worker.messages).toContain('isready')

    engine.dispose()
    expect(worker.terminated).toBe(true)
  })


  it('serializa barreiras isready concorrentes sem perder readyok', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup

    await Promise.all([
      engine.configure({ skillLevel: 8, limitStrength: true, elo: 1700, hashMb: 16, multiPv: 2, threads: 1 }),
      engine.analyzePgn('1. e4 e5', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 8 }),
    ])

    expect(worker.messages.filter(message => message === 'isready')).toHaveLength(3)
    expect(worker.messages).toContain('position startpos moves e2e4 e7e5')
    engine.dispose()
  })

  it('envia posição, orçamento de profundidade e resolve o bestmove UCI', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    const pending = engine.bestMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 12 })
    expect(worker.messages).toContain('position fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
    expect(worker.messages).toContain('go depth 12')
    worker.emit('bestmove e2e4 ponder e7e5')
    await expect(pending).resolves.toBe('e2e4')
    engine.analyze('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 50 })
    expect(worker.messages).toContain('go depth 50')
    engine.analyze('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 80 })
    expect(worker.messages).toContain('go depth 50')
    engine.dispose()
  })

  it('reproduz uma partida PGN inteira como sequência UCI desde a posição inicial', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    const pgn = `[Event "Test"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6`
    await engine.analyzePgn(pgn, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 16 })
    expect(worker.messages).toContain('position startpos moves e2e4 e7e5 g1f3 b8c6 f1b5 a7a6')
    expect(worker.messages.some(message => message.startsWith('position fen'))).toBe(false)
    engine.dispose()
  })

  it('analisa a resposta das pretas depois do lance das brancas', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    await engine.analyzePgn('1. e4', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 12 })
    expect(worker.messages).toContain('position startpos moves e2e4')
    expect(worker.messages.at(-1)).toBe('go depth 12')
    const listener = vi.fn()
    engine.onLine(listener)
    worker.emit('info depth 10 score cp 25 pv e7e5')
    const blackLine = listener.mock.calls.at(-1)?.[0]
    expect(blackLine?.type).toBe('info')
    if (blackLine?.type === 'info') expect(blackLine.score).toBeCloseTo(-0.25)
    engine.dispose()
  })

  it('descarta linhas antigas e mantém apenas a análise da posição mais recente', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    const listener = vi.fn()
    engine.onLine(listener)
    const first = engine.analyzePgn('1. e4', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 10 })
    const latest = engine.analyzePgn('1. e4 e5', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { mode: 'depth', depth: 11 })
    worker.emit('info depth 9 score cp 40 pv e2e4')
    await Promise.all([first, latest])
    expect(worker.messages).toContain('position startpos moves e2e4 e7e5')
    expect(worker.messages).toContain('go depth 11')
    engine.dispose()
  })

  it('reproduz PGN a partir de uma posição inicial personalizada', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    const baseFen = '4k3/8/8/8/8/8/8/4K3 w - - 0 1'
    await engine.analyzePgn(`[SetUp "1"]\n[FEN "${baseFen}"]\n\n1. Kd2 Kd7`, baseFen, { mode: 'time', moveTimeMs: 500 })
    expect(worker.messages).toContain('position fen 4k3/8/8/8/8/8/8/4K3 w - - 0 1 moves e1d2 e8d7')
    engine.dispose()
  })

  it('envia orçamento de tempo e permite interromper a busca', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup
    engine.analyze('8/8/8/8/8/8/4K3/6k1 b - - 0 1', { mode: 'time', moveTimeMs: 750 })
    expect(worker.messages).toContain('go movetime 750')
    engine.stop()
    expect(worker.messages.at(-1)).toBe('stop')
    engine.dispose()
  })

  it('rejeita inicialização quando o Worker reporta erro', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-error', message: 'NNUE ausente' })
    await expect(startup).rejects.toThrow('NNUE ausente')
    engine.dispose()
  })

  it('cancela uma busca pendente sem deixar a Promise presa', async () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const startup = engine.initialize()
    worker.emit({ type: 'engine-ready' })
    await startup

    const pending = engine.bestMove('8/8/8/8/8/8/4K3/6k1 w - - 0 1', { mode: 'depth', depth: 8 })
    expect(worker.messages).toContain('go depth 8')
    engine.stop()
    await expect(pending).resolves.toBeNull()
    expect(worker.messages).toContain('stop')
    engine.dispose()
  })

  it('ignora mensagens UCI inesperadas sem quebrar o Worker', () => {
    const engine = new UciEngine()
    const worker = FakeWorker.instances[0]
    const listener = vi.fn()
    engine.onLine(listener)

    worker.emit('mensagem inesperada do motor')

    expect(listener).not.toHaveBeenCalled()
    expect(worker.terminated).toBe(false)
    engine.dispose()
    expect(worker.terminated).toBe(true)
  })
})
