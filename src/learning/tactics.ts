export type TacticCategory = {
  id: string
  label: string
  description: string
  themes: string[]
}

export const TACTIC_CATEGORIES: TacticCategory[] = [
  { id:'mate', label:'Xeque-mate', description:'Sequências forçadas para finalizar a partida.', themes:['mate','mateIn1','mateIn2','mateIn3','mateIn4','mateIn5'] },
  { id:'fork', label:'Garfo', description:'Um lance cria ameaças simultâneas contra dois ou mais alvos.', themes:['fork','doubleAttack'] },
  { id:'pin', label:'Cravada', description:'Uma peça não pode se mover sem expor uma peça mais valiosa.', themes:['pin','absolutePin','relativePin'] },
  { id:'skewer', label:'Espeto', description:'Uma peça valiosa é atacada e, ao sair, revela outro alvo atrás.', themes:['skewer'] },
  { id:'discovery', label:'Ataque descoberto', description:'Mover uma peça revela o ataque de outra peça alinhada.', themes:['discoveredAttack','doubleCheck'] },
  { id:'promotion', label:'Promoção', description:'Um peão alcança a última fileira e se transforma em peça.', themes:['promotion','underPromotion'] },
  { id:'defense', label:'Defesa e desvio', description:'Remover, sobrecarregar ou desviar uma peça defensora.', themes:['defensiveMove','deflection','overloading','interference'] },
  { id:'endgame', label:'Finais', description:'Técnica de rei, peões e conversão de vantagem.', themes:['endgame','rookEndgame','pawnEndgame','queenEndgame'] },
]

export function categorizePuzzleThemes(themes: string[]) {
  const normalized = new Set(themes.map(theme => theme.trim()))
  return TACTIC_CATEGORIES.filter(category => category.themes.some(theme => normalized.has(theme)))
}
