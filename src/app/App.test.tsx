import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App'

afterEach(() => { cleanup(); localStorage.clear() })

describe('interface principal', () => {
  it('executa lances legais pelo tabuleiro e atualiza o histórico', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('gridcell', { name: 'e2 peça branca' }))
    fireEvent.click(screen.getByRole('gridcell', { name: 'e4 vazia' }))
    expect(document.querySelector('.move-list')?.textContent).toContain('e4')
    expect(screen.getByText('1 lance realizados')).toBeTruthy()
    expect(document.querySelector('.piece-arrival')).toBeTruthy()
  })

  it('permite selecionar outra peça própria e desfazer sem perder histórico', () => {
    render(<App />)
    const click = (square: string, piece: string) => fireEvent.click(screen.getByRole('gridcell', { name: square + ' ' + piece }))
    click('e2', 'peça branca'); click('e4', 'vazia')
    click('e7', 'peça preta'); click('e5', 'vazia')
    click('g1', 'peça branca'); click('f3', 'vazia')
    expect(document.querySelector('.move-list')?.textContent).toContain('Nf3')
    fireEvent.click(screen.getByRole('button', { name: /Desfazer/ }))
    expect(document.querySelector('.move-list')?.textContent).not.toContain('Nf3')
    expect(screen.getByText('2 lances realizados')).toBeTruthy()
  })

  it('altera o tema e o conjunto visual de peças', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Verde' }))
    fireEvent.click(screen.getByRole('button', { name: 'Moderno' }))
    expect(document.querySelector('.board-theme-green.piece-set-modern')).toBeTruthy()
  })
})