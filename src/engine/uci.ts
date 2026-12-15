export type EngineLine = { type:'ready' } | { type:'info'; depth:number; score:number|null; mate:number|null; pv:string[]; nodes:number|null; nps:number|null } | { type:'bestmove'; move:string } | { type:'error'; message:string }

export class UciEngine {
  private worker: Worker
  private listeners = new Set<(line:EngineLine)=>void>()
  private readyResolve?:()=>void
  private uciResolve?:()=>void
  private bestResolve?: (move:string)=>void
  private timeout?:number
  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engines/stockfish-19-lite-single.js`)
    this.worker.onmessage = event => this.parse(String(event.data))
    this.worker.onerror = () => this.emit({type:'error',message:'Falha ao carregar a engine. Verifique a conexão e tente novamente.'})
  }
  onLine(listener:(line:EngineLine)=>void){this.listeners.add(listener);return()=>this.listeners.delete(listener)}
  private emit(line:EngineLine){this.listeners.forEach(listener=>listener(line))}
  private parse(raw:string){
    if(raw==='uciok'){this.uciResolve?.();this.uciResolve=undefined;return}
    if(raw==='readyok'){this.readyResolve?.();this.readyResolve=undefined;this.emit({type:'ready'});return}
    if(raw.startsWith('info ')){
      const depth=Number(raw.match(/\\bdepth (\\d+)/)?.[1]??0)
      const cp=raw.match(/\\bscore cp (-?\\d+)/)?.[1]
      const mate=raw.match(/\\bscore mate (-?\\d+)/)?.[1]
      const pv=raw.match(/\\bpv (.+)$/)?.[1]?.split(' ')??[]
      const nodes=Number(raw.match(/\\bnodes (\\d+)/)?.[1]??0)
      const nps=Number(raw.match(/\\bnps (\\d+)/)?.[1]??0)
      this.emit({type:'info',depth,score:cp===undefined?null:Number(cp)/100,mate:mate===undefined?null:Number(mate),pv,nodes:nodes||null,nps:nps||null})
      return
    }
    if(raw.startsWith('bestmove ')){const move=raw.split(/\\s+/)[1];this.bestResolve?.(move);this.bestResolve=undefined;this.emit({type:'bestmove',move})}
  }
  private send(command:string){this.worker.postMessage(command)}
  async initialize(){
    this.send('uci')
    await new Promise<void>((resolve,reject)=>{
      this.uciResolve=resolve
      this.timeout=window.setTimeout(()=>{this.uciResolve=undefined;reject(new Error('Stockfish não respondeu ao comando UCI.'))},15000)
    })
    if(this.timeout)window.clearTimeout(this.timeout)
    this.send('isready')
    await new Promise<void>((resolve,reject)=>{
      this.readyResolve=resolve
      this.timeout=window.setTimeout(()=>{this.readyResolve=undefined;reject(new Error('Stockfish não ficou pronto a tempo.'))},15000)
    })
    if(this.timeout)window.clearTimeout(this.timeout)
  }
  async configure(options:{skill:number;limitStrength:boolean;elo:number;threads:number;hash:number}){
    this.send('stop')
    this.send(`setoption name Skill Level value ${options.skill}`)
    this.send(`setoption name UCI_LimitStrength value ${options.limitStrength?'true':'false'}`)
    this.send(`setoption name UCI_Elo value ${options.elo}`)
    this.send(`setoption name Threads value ${options.threads}`)
    this.send(`setoption name Hash value ${options.hash}`)
    this.send('isready')
    await new Promise<void>(resolve=>{this.readyResolve=resolve;this.timeout=window.setTimeout(resolve,5000)})
    if(this.timeout)window.clearTimeout(this.timeout)
  }
  async bestMove(fen:string,depth:number):Promise<string>{
    this.send('stop')
    this.send(`position fen ${fen}`)
    const result=new Promise<string>((resolve,reject)=>{
      this.bestResolve=resolve
      this.timeout=window.setTimeout(()=>{this.bestResolve=undefined;reject(new Error('Tempo limite da engine excedido.'))},45000)
    })
    this.send(`go depth ${depth}`)
    try{return await result}finally{if(this.timeout)window.clearTimeout(this.timeout)}
  }
  analyze(fen:string,depth:number){this.send('stop');this.send(`position fen ${fen}`);this.send(`go depth ${depth}`)}
  stop(){this.send('stop');this.bestResolve=undefined}
  dispose(){this.stop();this.worker.terminate();this.listeners.clear()}
}
