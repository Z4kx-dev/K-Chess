import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import StudyExplorer from './StudyExplorer'

afterEach(() => cleanup())

describe('StudyExplorer', () => {
  it('renders a navigable opening variation tree', () => {
    render(<StudyExplorer />)
    expect(screen.getByRole('tree', { name: 'Árvore de variantes' })).toBeTruthy()
    expect(screen.getAllByRole('treeitem').length).toBeGreaterThan(10)
  })

  it('switches to a different branch and synchronizes the replay position', () => {
    render(<StudyExplorer />)
    fireEvent.click(screen.getByRole('button', { name: /3\.\.\. Nf6/ }))
    expect(screen.getByRole('heading', { name: 'Defesa dos Dois Cavalos' })).toBeTruthy()
    expect(screen.getByText('6 / 15 meios-lances')).toBeTruthy()
    expect(screen.getByRole('button', { name: /3\.\.\. Nf6/ }).getAttribute('aria-current')).toBe('step')
  })
})
