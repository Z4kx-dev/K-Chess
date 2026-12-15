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

  it('aplica canal e tema escolhidos e atualiza o estado de carregamento', () => {
    render(<LiveViewer />)
    fireEvent.change(screen.getByLabelText('Canal'), { target: { value: 'blitz' } })
    fireEvent.change(screen.getByLabelText('Tema'), { target: { value: 'blue' } })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar transmissão' }))
    const frame = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    expect(frame.getAttribute('src')).toContain('channel=blitz')
    expect(frame.getAttribute('src')).toContain('theme=blue')
    expect(screen.getByRole('link', { name: /Abrir no Lichess/ }).getAttribute('href')).toBe('https://lichess.org/tv/blitz')
    fireEvent.load(frame)
    expect(screen.getByText(/Player incorporado/)).toBeTruthy()
  })

  it('recarrega a mesma transmissão quando o visitante pede atualização', () => {
    render(<LiveViewer />)
    fireEvent.click(screen.getByRole('button', { name: 'Carregar transmissão' }))
    const initial = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar transmissão' }))
    const refreshed = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    expect(refreshed).not.toBe(initial)
    expect(refreshed.getAttribute('src')).toBe(initial.getAttribute('src'))
    expect(screen.getByText('Carregando player...')).toBeTruthy()
  })

  it('recarrega o player quando o canal muda depois da incorporação', () => {
    render(<LiveViewer />)
    fireEvent.click(screen.getByRole('button', { name: 'Carregar transmissão' }))
    const initial = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    fireEvent.load(initial)
    fireEvent.change(screen.getByLabelText('Canal'), { target: { value: 'rapid' } })
    const updated = screen.getByTitle('Lichess TV, transmissão pública de xadrez')
    expect(updated.getAttribute('src')).toContain('channel=rapid')
    expect(screen.getByText('Carregando player...')).toBeTruthy()
  })
})
