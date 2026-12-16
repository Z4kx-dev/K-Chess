import { Chess } from 'chess.js'
import { assertEngineIsolation } from './isolation'
export type EngineLine =
  | { type: 'ready' }
  | { type: 'info'; depth: number; score: number | null; mate: number | null; pv: string[]; nodes: number | null; nps: number | null; timeMs: number | null; multipv: number }
  | { type: 'bestmove'; move: string }
  | { type: 'error'; message: string }

export type EngineSettings = { skillLevel: number; limitStrength: boolean; elo: number; hashMb: number; multiPv: number; threads: number; maxAccuracy?: number }
export type SearchBudget = { mode: 'depth'; depth: number } | { mode: 'time'; moveTimeMs: number }

export function clampEngineSettings(settings: EngineSettings): EngineSettings {
  return {
    skillLevel: Math.max(0, Math.min(20, Math.round(settings.skillLevel))),
    limitStrength: settings.limitStrength,
    elo: Math.max(1320, Math.min(3190, Math.round(settings.elo))),
    hashMb: Math.max(1, Math.min(64, Math.round(settings.hashMb))),
    multiPv: Math.max(1, Math.min(5, Math.round(settings.multiPv))),
    threads: Math.max(1, Math.min(8, Math.round(settings.threads))),
    maxAccuracy: Math.max(0, Math.min(100, Math.round(settings.maxAccuracy ?? 100))),
  }
}

export function parseInfoLine(raw: string, sideToMove: 'w' | 'b' = 'w'): EngineLine | null {
  if (!raw.startsWith('info ')) return null
  const read = (pattern: RegExp) => raw.match(pattern)?.[1]
  const depth = Number(read(/\bdepth (\d+)/) ?? 0)
  const cp = read(/\bscore cp (-?\d+)/)
  const mateRaw = read(/\bscore mate (-?\d+)/)
  const sign = sideToMove === 'w' ? 1 : -1
  const pv = read(/\bpv (.+)$/)?.split(' ') ?? []
  const nodes = Number(read(/\bnodes (\d+)/) ?? 0)
  const nps = Number(read(/\bnps (\d+)/) ?? 0)
  const timeMs = Number(read(/\btime (\d+)/) ?? 0)
  const multipv = Number(read(/\bmultipv (\d+)/) ?? 1)
  return { type: 'info', depth, score: cp === undefined ? null : sign * Number(cp) / 100, mate: mateRaw === undefined ? null : sign * Number(mateRaw), pv, nodes: nodes || null, nps: nps || null, timeMs: timeMs || null, multipv }
}

type Waiter = { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }
type WaitKind = 'startup' | 'uci' | 'ready'

export class UciEngine {
  private worker: Worker
  private listeners = new Set<(line: EngineLine) => void>()
  private startupWaiter?: Waiter
  private uciWaiter?: Waiter
  private readyWaiter?: Waiter
  private bestMoveResolve?: (move: string | null) => void
  private bestMoveTimer?: ReturnType<typeof setTimeout>
  private sideToMove: 'w' | 'b' = 'w'
  private disposed = false
  private analysisRevision = 0
  private analysisQueue: Promise<void> = Promise.resolve()
  private readyQueue: Promise<void> = Promise.resolve()
  private acceptingInfo = true
  private strengthCeiling = 100

  constructor() {
    assertEngineIsolation()
    this.worker = new Worker(`${import.meta.env.BASE_URL}engines/stockfish-web.worker.js`, { type: 'module' })
    this.worker.onmessage = event => {
      const data: unknown = event.data
      if (data && typeof data === 'object' && 'type' in data) {
        const message = data as { type: string; message?: string }
        if (message.type === 'engine-ready') {
          this.finishWaiter(this.startupWaiter)
          this.startupWaiter = undefined
          return
        }
        if (message.type === 'engine-error') {
          this.fail(new Error(message.message ?? 'Falha ao iniciar Stockfish.'))
          return
        }
      }
      this.parse(String(data))
    }
    this.worker.onerror = event => this.fail(new Error(event.message || 'Falha ao carregar o Worker do Stockfish. Verifique se stockfish-web.worker.js está acessível.'))
  }

  onLine(listener: (line: EngineLine) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit(line: EngineLine) { this.listeners.forEach(listener => listener(line)) }
  private getWaiter(kind: WaitKind) { return kind === 'startup' ? this.startupWaiter : kind === 'uci' ? this.uciWaiter : this.readyWaiter }
  private setWaiter(kind: WaitKind, waiter?: Waiter) {
    if (kind === 'startup') this.startupWaiter = waiter
    else if (kind === 'uci') this.uciWaiter = waiter
    else this.readyWaiter = waiter
  }
  private finishWaiter(waiter?: Waiter) {
    if (!waiter) return
    clearTimeout(waiter.timer)
    waiter.resolve()
  }
  private rejectWaiter(kind: WaitKind, error: Error) {
    const waiter = this.getWaiter(kind)
    if (!waiter) return
    clearTimeout(waiter.timer)
    this.setWaiter(kind)
    waiter.reject(error)
  }
  private waitFor(kind: WaitKind, timeoutMs = 15000) {
    return new Promise<void>((resolve, reject) => {
      const waiter: Waiter = { resolve, reject, timer: setTimeout(() => {
        this.setWaiter(kind)
        reject(new Error(kind === 'startup' ? 'A engine demorou demais para carregar. Verifique a conexão e o suporte a WASM multithread.' : kind === 'uci' ? 'Stockfish não respondeu ao protocolo UCI.' : 'Stockfish não ficou pronto a tempo.'))
      }, timeoutMs) }
      this.setWaiter(kind, waiter)
    })
  }
  private fail(error: Error) {
    this.rejectWaiter('startup', error)
    this.rejectWaiter('uci', error)
    this.rejectWaiter('ready', error)
    this.cancelPendingMove()
    this.emit({ type: 'error', message: error.message })
  }
  private parse(raw: string) {
    if (raw === 'uciok') { this.finishWaiter(this.uciWaiter); this.uciWaiter = undefined; return }
    if (raw === 'readyok') { this.finishWaiter(this.readyWaiter); this.readyWaiter = undefined; this.emit({ type: 'ready' }); return }
    const info = parseInfoLine(raw, this.sideToMove)
    if (info) { if (this.acceptingInfo) this.emit(info); return }
    if (raw.startsWith('bestmove ')) {
      const move = raw.split(/\s+/)[1] ?? '(none)'
      if (this.bestMoveTimer) clearTimeout(this.bestMoveTimer)
      this.bestMoveTimer = undefined
      this.bestMoveResolve?.(move)
      this.bestMoveResolve = undefined
      this.emit({ type: 'bestmove', move })
    }
  }
  private send(command: string) { if (!this.disposed) this.worker.postMessage(command) }

  async initialize() {
    assertEngineIsolation()
    await this.waitFor('startup', 180000)
    const uci = this.waitFor('uci', 30000)
    this.send('uci')
    await uci
    await this.ready()
  }
  private ready() {
    // UCI has one readyok stream. Concurrent configure/analysis calls must not
    // overwrite each other's waiter or leave a request waiting until timeout.
    const pending = this.readyQueue.catch(() => undefined).then(async () => {
      if (this.disposed) throw new Error('Engine encerrada.')
      const response = this.waitFor('ready', 60000)
      this.send('isready')
      await response
    })
    this.readyQueue = pending
    return pending
  }
  async configure(settings: EngineSettings) {
    const safe = clampEngineSettings(settings)
    this.strengthCeiling = safe.maxAccuracy ?? 100
    const strengthCeiling = safe.maxAccuracy ?? 100
    // Abaixo de 100%, ativa a limitação nativa do Stockfish e reduz os
    // controles efetivos de força. Não representa uma taxa exata de acertos.
    const cappedSkill = Math.round(safe.skillLevel * strengthCeiling / 100)
    const cappedElo = 1320 + Math.round((safe.elo - 1320) * strengthCeiling / 100)
    const limitStrength = safe.limitStrength || strengthCeiling < 100
    this.send(`setoption name Skill Level value ${cappedSkill}`)
    this.send(`setoption name UCI_LimitStrength value ${limitStrength ? 'true' : 'false'}`)
    this.send(`setoption name UCI_Elo value ${cappedElo}`)
    this.send(`setoption name Threads value ${safe.threads}`)
    this.send(`setoption name Hash value ${safe.hashMb}`)
    this.send(`setoption name MultiPV value ${safe.multiPv}`)
    await this.ready()
  }
  private limitSearchBudget(budget: SearchBudget): SearchBudget {
    if (this.strengthCeiling >= 100) return budget
    if (budget.mode === 'depth') {
      return { mode: 'depth', depth: Math.max(1, Math.min(50, Math.round(budget.depth * this.strengthCeiling / 100))) }
    }
    return { mode: 'time', moveTimeMs: Math.max(100, Math.min(10000, Math.round(budget.moveTimeMs * this.strengthCeiling / 100))) }
  }
  private cancelPendingMove() {
    if (this.bestMoveTimer) clearTimeout(this.bestMoveTimer)
    this.bestMoveTimer = undefined
    this.bestMoveResolve?.(null)
    this.bestMoveResolve = undefined
  }
  async bestMove(fen: string, budget: SearchBudget): Promise<string | null> {
    this.stop()
    this.acceptingInfo = true
    this.sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w'
    this.send(`position fen ${fen}`)
    const limitedBudget = this.limitSearchBudget(budget)
    const result = new Promise<string | null>(resolve => {
      this.bestMoveResolve = resolve
      this.bestMoveTimer = setTimeout(() => {
        this.bestMoveResolve = undefined
        this.bestMoveTimer = undefined
        this.send('stop')
        resolve(null)
        this.emit({ type: 'error', message: 'A busca excedeu o tempo limite. Reduza a profundidade ou o tempo de cálculo.' })
      }, limitedBudget.mode === 'depth' ? Math.max(60000, Math.min(600000, limitedBudget.depth * 12000)) : 60000)
    })
    this.send(limitedBudget.mode === 'depth' ? `go depth ${limitedBudget.depth}` : `go movetime ${limitedBudget.moveTimeMs}`)
    return result
  }
  analyzePgn(pgn: string, baseFen: string, budget: SearchBudget): Promise<void> {
    // PGN is authoritative. Serialize searches behind a stop/isready barrier so
    // info lines from the previous side-to-move cannot repaint the new arrows.
    const standardStart = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const hasFenHeader = /\[FEN\s+"/i.test(pgn)
    const moveText = pgn.replace(/^\s*\[[^\]]+\]\s*$/gm, '').trim()
    const replayPgn = baseFen !== standardStart && !hasFenHeader
      ? `[SetUp "1"]\n[FEN "${baseFen}"]\n\n${moveText}`
      : pgn
    const game = new Chess()
    if (replayPgn.trim()) game.loadPgn(replayPgn)
    else if (baseFen !== standardStart) game.load(baseFen)
    const moves = game.history({ verbose: true }).map(move => move.from + move.to + (move.promotion ?? ''))
    const position = baseFen === standardStart
      ? `position startpos${moves.length ? ' moves ' + moves.join(' ') : ''}`
      : `position fen ${baseFen}${moves.length ? ' moves ' + moves.join(' ') : ''}`
    const revision = ++this.analysisRevision
    this.acceptingInfo = false
    this.analysisQueue = this.analysisQueue.catch(() => undefined).then(async () => {
      if (this.disposed || revision !== this.analysisRevision) return
      this.send('stop')
      await this.ready()
      if (this.disposed || revision !== this.analysisRevision) return
      this.sideToMove = game.turn()
      this.acceptingInfo = true
      const limitedBudget = this.limitSearchBudget(budget)
      this.send(position)
      this.send(limitedBudget.mode === 'depth' ? `go depth ${limitedBudget.depth}` : `go movetime ${limitedBudget.moveTimeMs}`)
    })
    return this.analysisQueue
  }
  analyze(fen: string, budget: SearchBudget) {
    // Compatibility for single-position consumers outside PGN-backed live analysis.
    this.stop()
    this.acceptingInfo = true
    this.sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w'
    this.send(`position fen ${fen}`)
    const limitedBudget = this.limitSearchBudget(budget)
    this.send(limitedBudget.mode === 'depth' ? `go depth ${limitedBudget.depth}` : `go movetime ${limitedBudget.moveTimeMs}`)
  }
  stop() { this.analysisRevision++; this.acceptingInfo = false; this.cancelPendingMove(); this.send('stop') }
  dispose() {
    if (this.disposed) return
    this.stop()
    this.disposed = true
    this.rejectWaiter('startup', new Error('Engine encerrada.'))
    this.rejectWaiter('uci', new Error('Engine encerrada.'))
    this.rejectWaiter('ready', new Error('Engine encerrada.'))
    this.worker.terminate()
    this.listeners.clear()
  }
}
