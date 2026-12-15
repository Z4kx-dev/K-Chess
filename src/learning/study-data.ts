import { Chess } from 'chess.js'

export type StudyLine = {
  id: string
  openingId: string
  title: string
  eco: string
  side: 'white' | 'black'
  focus: string
  moves: string[]
}

export const STUDY_LINES: StudyLine[] = [
  { id:'italian-evans', openingId:'italian', title:'Gambito Evans', eco:'C51', side:'white', focus:'Desenvolvimento rápido e iniciativa pelo centro.', moves:['e4','e5','Nf3','Nc6','Bc4','Bc5','b4','Bxb4','c3','Ba5','d4','exd4','O-O'] },
  { id:'ruy-morphy', openingId:'ruy-lopez', title:'Defesa Morphy', eco:'C78', side:'white', focus:'Pressão central, desenvolvimento e roque antes da expansão.', moves:['e4','e5','Nf3','Nc6','Bb5','a6','Ba4','Nf6','O-O','Be7','Re1','b5','Bb3'] },
  { id:'sicilian-najdorf', openingId:'sicilian', title:'Variante Najdorf', eco:'B90', side:'black', focus:'Estrutura assimétrica e disputa dinâmica pelo centro.', moves:['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6','Be3','e6'] },
  { id:'french-advance', openingId:'french', title:'Variante do Avanço', eco:'C02', side:'black', focus:'Atacar a cadeia central com ...c5 e pressão sobre d4.', moves:['e4','e6','d4','d5','e5','c5','c3','Nc6','Nf3','Qb6'] },
  { id:'caro-classical', openingId:'caro-kann', title:'Variante Clássica', eco:'B18', side:'black', focus:'Desenvolver o bispo antes de fechar a estrutura com ...e6.', moves:['e4','c6','d4','d5','Nc3','dxe4','Nxe4','Bf5','Ng3','Bg6'] },
  { id:'queens-gambit-orthodox', openingId:'queens-gambit', title:'Gambito da Dama Recusado', eco:'D55', side:'black', focus:'Sustentar o centro e concluir o desenvolvimento com segurança.', moves:['d4','d5','c4','e6','Nc3','Nf6','Bg5','Be7','e3','O-O'] },
  { id:'slav-main', openingId:'slav', title:'Eslava: linha principal', eco:'D15', side:'black', focus:'Aceitar o peão de c4 e procurar devolvê-lo em boas condições.', moves:['d4','d5','c4','c6','Nf3','Nf6','Nc3','dxc4','a4','Bf5'] },
  { id:'scotch-main', openingId:'scotch', title:'Escocesa: linha clássica', eco:'C45', side:'white', focus:'Abrir o centro e desenvolver as peças com ganho de tempo.', moves:['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Nf6','Nc3','Bb4'] },
  { id:'london-main', openingId:'london', title:'Sistema Londres: estrutura clássica', eco:'D02', side:'white', focus:'Construir uma estrutura compacta e preparar e3 e Bd3.', moves:['d4','d5','Nf3','Nf6','Bf4','e6','e3','Bd6','Bg3','O-O'] },
  { id:'kings-indian-classical', openingId:'kings-indian', title:'Índia do Rei: estrutura clássica', eco:'E99', side:'black', focus:'Completar o desenvolvimento e preparar a ruptura ...e5.', moves:['d4','Nf6','c4','g6','Nc3','Bg7','e4','d6','Nf3','O-O','Be2','e5'] },
  { id:'italian-two-knights', openingId:'italian', title:'Defesa dos Dois Cavalos', eco:'C58', side:'black', focus:'Contra-atacar no centro e aceitar posições táticas concretas.', moves:['e4','e5','Nf3','Nc6','Bc4','Nf6','d4','exd4','O-O','Nxe4','Re1','d5','Bxd5','Qxd5','Nc3'] },
  { id:'sicilian-dragon', openingId:'sicilian', title:'Variante Dragão', eco:'B70', side:'black', focus:'Fianqueto ativo e corrida de ataques em flancos opostos.', moves:['e4','c5','Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','g6','Be3','Bg7','f3','O-O','Qd2','Nc6','O-O-O'] },
  { id:'french-tarrasch', openingId:'french', title:'Variante Tarrasch', eco:'C05', side:'black', focus:'Estrutura central flexível e pressão contra o centro branco.', moves:['e4','e6','d4','d5','Nd2','c5','exd5','exd5','Ngf3','Nc6','Bb5','Bd6'] },
]

export function replayStudyLine(line: StudyLine, ply = line.moves.length) {
  const game = new Chess()
  const limit = Math.max(0, Math.min(line.moves.length, Math.floor(ply)))
  for (const san of line.moves.slice(0, limit)) game.move(san)
  return { fen: game.fen(), pgn: game.pgn(), ply: limit, total: line.moves.length, turn: game.turn() }
}

export function validateStudyLines() {
  return STUDY_LINES.map(line => {
    try {
      const result = replayStudyLine(line)
      return { id: line.id, valid: true, fen: result.fen }
    } catch (error) {
      return { id: line.id, valid: false, error: error instanceof Error ? error.message : String(error) }
    }
  })
}

export type StudyTreeNode = { san: string | null; ply: number; fen: string; transpositionCount: number; children: StudyTreeNode[]; lineIds: string[] }

function positionKey(fen: string) {
  return fen.split(' ').slice(0, 4).join(' ')
}

export function buildStudyTree(openingId: string, sourceLines: StudyLine[] = STUDY_LINES): StudyTreeNode {
  const root: StudyTreeNode = { san: null, ply: 0, fen: new Chess().fen(), transpositionCount: 0, children: [], lineIds: [] }
  const positions = new Map<string, StudyTreeNode[]>()
  for (const line of sourceLines.filter(item => item.openingId === openingId)) {
    let node = root
    const game = new Chess()
    for (const san of line.moves) {
      game.move(san)
      let child = node.children.find(item => item.san === san)
      if (!child) {
        child = { san, ply: node.ply + 1, fen: game.fen(), transpositionCount: 0, children: [], lineIds: [] }
        node.children.push(child)
      }
      if (!child.lineIds.includes(line.id)) child.lineIds.push(line.id)
      const key = positionKey(game.fen())
      const matching = positions.get(key) ?? []
      if (!matching.includes(child)) matching.push(child)
      positions.set(key, matching)
      node = child
    }
  }
  for (const nodes of positions.values()) {
    if (nodes.length > 1) nodes.forEach(node => { node.transpositionCount = nodes.length - 1 })
  }
  return root
}
