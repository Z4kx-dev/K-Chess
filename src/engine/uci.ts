export type EngineLine =
  | { type: 'ready' }
  | { type: 'info'; depth: number; score: number | null; mate: number | null; pv: string[]; nodes: number | null; nps: number | null; timeMs: number | null; multipv: number }
  | { type: 'bestmove'; move: string }
  | { type: 'error'; message: string }

export type EngineSettings = {
  skillLevel: number
  limitStrength: boolean
  elo: number
  hashMb: number
  multiPv: number
}

export type SearchBudget =
  | { mode: 'depth'; depth: number }
  | { mode: 'time'; moveTimeMs: number }

export function clampEngineSettings(settings: EngineSettings): EngineSettings {
  return {
    skillLevel: Math.max(0, Math.min(20, Math.round(settings.skillLevel))),
    limitStrength: settings.limitStrength,
    elo: Math.max(1320, Math.min(3190, Math.round(settings.elo))),
    hashMb: Math.max(1, Math.min(64, Math.round(settings.hashMb))),
    multiPv: Math.max(1, Math.min(5, Math.round(settings.multiPv))),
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
  return {
    type: 'info',
    depth,
    score: cp === undefined ? null : sign * Number(cp) / 100,
    mate: mateRaw === undefined ? null : sign * Number(mateRaw),
    pv,
    nodes: nodes || null,
    nps: nps || null,
    timeMs: timeMs || null,
    multipv,
  }
}

type Waiter = { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }

export class UciEngine {
  private worker: Worker
  private listeners = new Set<(line: EngineLine) => void>()
  private uciWaiter?: Waiter
  private readyWaiter?: Waiter
  private bestMoveResolve?: (move: string | null) => void
  private bestMoveTimer?: ReturnType<typeof setTimeout>
  private sideToMove: 'w' | 'b' = 'w'
  private disposed = false

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engines/stockfish-19-lite-single.js`)
    this.worker.onmessage = event => this.parse(String(event.data))
    this.worker.onerror = () => {
      const error = new Error('Falha ao carregar Stockfish. Verifique a conexão e tente novamente.')
      this.uciWaiter?.reject(error)
      this.readyWaiter?.reject(error)
      this.bestMoveResolve?.(null)
      this.emit({ type: 'error', message: error.message })
    }
  }

  onLine(listener: (line: EngineLine) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private emit(line: EngineLine) {
    this.listeners.forEach(listener => listener(line))
  }

  private parse(raw: string) {
    if (raw === 'uciok') {
      this.finishWaiter(this.uciWaiter)
      this.uciWaiter = undefined
      return
    }
    if (raw === 'readyok') {
      this.finishWaiter(this.readyWaiter)
      this.readyWaiter = undefined
      this.emit({ type: 'ready' })
      return
    }
    const info = parseInfoLine(raw, this.sideToMove)
    if (info) {
      this.emit(info)
      return
    }
    if (raw.startsWith('bestmove ')) {
      const move = raw.split(/\s+/)[1] ?? '(none)'
      if (this.bestMoveTimer) clearTimeout(this.bestMoveTimer)
      this.bestMoveTimer = undefined
      this.bestMoveResolve?.(move)
      this.bestMoveResolve = undefined
      this.emit({ type: 'bestmove', move })
    }
  }

  private finishWaiter(waiter?: Waiter) {
    if (!waiter) return
    clearTimeout(waiter.timer)
    waiter.resolve()
  }

  private waitFor(kind: 'uci' | 'ready', timeoutMs = 15000) {
    return new Promise<void>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: setTimeout(() => {
          if (kind === 'uci') this.uciWaiter = undefined
          else this.readyWaiter = undefined
          reject(new Error(kind === 'uci' ? 'Stockfish não respondeu ao protocolo UCI.' : 'Stockfish não ficou pronto a tempo.'))
        }, timeoutMs),
      }
      if (kind === 'uci') this.uciWaiter = waiter
      else this.readyWaiter = waiter
    })
  }

  private send(command: string) {
    if (!this.disposed) this.worker.postMessage(command)
  }

  async initialize() {
    const uci = this.waitFor('uci')
    this.send('uci')
    await uci
    await this.ready()
  }

  private async ready() {
    const pending = this.waitFor('ready')
    this.send('isready')
    await pending
  }

  async configure(settings: EngineSettings) {
    const safe = clampEngineSettings(settings)
    this.send(`setoption name Skill Level value ${safe.skillLevel}`)
    this.send(`setoption name UCI_LimitStrength value ${safe.limitStrength ? 'true' : 'false'}`)
    this.send(`setoption name UCI_Elo value ${safe.elo}`)
    this.send(`setoption name Hash value ${safe.hashMb}`)
    this.send(`setoption name MultiPV value ${safe.multiPv}`)
    await this.ready()
  }

  private cancelPendingMove() {
    if (this.bestMoveTimer) clearTimeout(this.bestMoveTimer)
    this.bestMoveTimer = undefined
    this.bestMoveResolve?.(null)
    this.bestMoveResolve = undefined
  }

  async bestMove(fen: string, budget: SearchBudget): Promise<string | null> {
    this.stop()
    this.sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w'
    this.send(`position fen ${fen}`)
    const result = new Promise<string | null>(resolve => {
      this.bestMoveResolve = resolve
      this.bestMoveTimer = setTimeout(() => {
        this.bestMoveResolve = undefined
        this.bestMoveTimer = undefined
        resolve(null)
        this.emit({ type: 'error', message: 'A busca excedeu o tempo limite. Reduza a profundidade ou o tempo de cálculo.' })
      }, 60000)
    })
    this.send(budget.mode === 'depth' ? `go depth ${Math.max(1, Math.min(24, budget.depth))}` : `go movetime ${Math.max(100, Math.min(10000, budget.moveTimeMs))}`)
    return result
  }

  analyze(fen: string, budget: SearchBudget) {
    this.stop()
    this.sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w'
    this.send(`position fen ${fen}`)
    this.send(budget.mode === 'depth' ? `go depth ${Math.max(1, Math.min(24, budget.depth))}` : `go movetime ${Math.max(100, Math.min(10000, budget.moveTimeMs))}`)
  }

  stop() {
    this.cancelPendingMove()
    this.send('stop')
  }

  dispose() {
    if (this.disposed) return
    this.stop()
    this.disposed = true
    this.worker.terminate()
    this.listeners.clear()
  }
}
