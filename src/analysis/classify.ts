export type MoveGrade = 'Brilhante' | 'Excelente' | 'Bom' | 'Imprecisão' | 'Erro' | 'Blunder' | 'Melhor lance' | 'Sem avaliação'

export function classifyMove(evalBefore: number | null, evalAfter: number | null, mover: 'w' | 'b'): { grade: MoveGrade; loss: number | null } {
  if (evalBefore === null || evalAfter === null) return { grade: 'Sem avaliação', loss: null }
  const loss = Math.max(0, mover === 'w' ? evalBefore - evalAfter : evalAfter - evalBefore)
  if (loss >= 2) return { grade: 'Blunder', loss }
  if (loss >= 1) return { grade: 'Erro', loss }
  if (loss >= 0.5) return { grade: 'Imprecisão', loss }
  if (loss <= 0.05) return { grade: 'Melhor lance', loss }
  if (loss <= 0.2) return { grade: 'Excelente', loss }
  return { grade: 'Bom', loss }
}

export function scoreLabel(score: number | null, mate: number | null) {
  if (mate !== null) return mate > 0 ? `M+${mate}` : `M${mate}`
  if (score === null) return '—'
  return `${score > 0 ? '+' : ''}${score.toFixed(2)}`
}
