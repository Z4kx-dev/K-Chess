import { describe, expect, it } from 'vitest'
import { buildStudyTree, replayStudyLine, STUDY_LINES, validateStudyLines, type StudyLine } from './study-data'

describe('opening study lines', () => {
  it('contains a meaningful set of replayable branches', () => {
    expect(STUDY_LINES.length).toBeGreaterThanOrEqual(10)
    expect(new Set(STUDY_LINES.map(line => line.id)).size).toBe(STUDY_LINES.length)
  })

  it('validates every SAN move with chess.js', () => {
    expect(validateStudyLines().filter(line => !line.valid)).toEqual([])
  })

  it('builds a shared-prefix tree with alternative branches', () => {
    const tree = buildStudyTree('italian')
    expect(tree.children[0]?.san).toBe('e4')
    expect(tree.children[0]?.children[0]?.san).toBe('e5')
    expect(tree.children[0]?.children[0]?.children[0]?.san).toBe('Nf3')
    expect(tree.children[0]?.children[0]?.children[0]?.children[0]?.children[0]?.children.length).toBeGreaterThan(1)
  })

  it('detects transpositions reached through different move orders', () => {
    const lines: StudyLine[] = [
      { id: 'order-a', openingId: 'transposition-test', title: 'Ordem A', eco: 'A00', side: 'white', focus: '', moves: ['Nf3','Nf6','g3','g6','Bg2','Bg7','O-O','O-O'] },
      { id: 'order-b', openingId: 'transposition-test', title: 'Ordem B', eco: 'A00', side: 'white', focus: '', moves: ['g3','g6','Nf3','Nf6','Bg2','Bg7','O-O','O-O'] },
    ]
    const tree = buildStudyTree('transposition-test', lines)
    const nodes: Array<{ fen: string; transpositionCount: number }> = []
    const visit = (node: typeof tree) => { nodes.push(node); node.children.forEach(visit) }
    visit(tree)
    const finalKey = nodes.find(node => node.transpositionCount > 0)?.fen.split(' ').slice(0,4).join(' ')
    expect(finalKey).toBeTruthy()
    expect(nodes.filter(node => node.fen.split(' ').slice(0,4).join(' ') === finalKey && node.transpositionCount > 0)).toHaveLength(2)
  })

  it('replays, steps backward and clamps the requested ply', () => {
    const line = STUDY_LINES[0]
    expect(replayStudyLine(line, 0).ply).toBe(0)
    expect(replayStudyLine(line, 4).ply).toBe(4)
    expect(replayStudyLine(line, 999).ply).toBe(line.moves.length)
    expect(replayStudyLine(line, -4).ply).toBe(0)
  })
})
