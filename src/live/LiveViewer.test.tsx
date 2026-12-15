import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import LiveViewer from './LiveViewer'

afterEach(() => cleanup())

describe('visualizador Live', () => {
  it('não carrega conteúdo externo antes da ação do visitante', () => {
    render(<LiveViewer />)
    expect(screen.queryByTitle('Lichess TV, transmissão pública de xadrez')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Carregar transmissão' }))
    const frame = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    expect(frame.getAttribute('src')).toContain('lichess.org/tv/frame')
    expect(frame.getAttribute('src')).toContain('theme=brown')
  })
})
