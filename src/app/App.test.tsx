import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App'

beforeEach(() => {
  window.history.replaceState(null, '', '#play')
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '', '#play')
  vi.restoreAllMocks()
})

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
    fireEvent.click(screen.getByRole('button', { name: 'Neo' }))
    expect(document.querySelector('.board-theme-green.piece-set-neo')).toBeTruthy()
  })

  it('navega entre os módulos independentes e atualiza a rota', () => {
    render(<App />)
    const destinations = [
      ['Jogar', '#play'],
      ['Engine Lab', '#engine'],
      ['Análise', '#analysis'],
      ['Live Chess', '#live'],
      ['Leitura de tela', '#screen-recognition'],
      ['Academia', '#academy'],
      ['Conta', '#account'],
    ] as const

    for (const [label, target] of destinations) {
      const navigationButton = screen.getByRole('button', { name: label })
      fireEvent.click(navigationButton)
      expect(window.location.hash).toBe(target)
      expect(screen.getByRole('button', { name: label }).getAttribute('aria-current')).toBe('page')
      if (target === '#play') {
        expect(document.getElementById('play')).toBeTruthy()
      } else {
        expect(screen.getByRole('heading', { name: label })).toBeTruthy()
      }
    }
  })

  it('promove um peão com escolha explícita da peça', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN\/PGN/ }))
    fireEvent.change(screen.getByLabelText('FEN'), { target: { value: '7k/P7/8/8/8/8/8/7K w - - 0 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar FEN' }))
    fireEvent.click(screen.getByRole('gridcell', { name: 'a7 peça branca' }))
    fireEvent.click(screen.getByRole('gridcell', { name: 'a8 vazia' }))
    expect(screen.getByRole('dialog', { name: 'Promover peão' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cavalo' }))
    expect(screen.getByRole('gridcell', { name: 'a8 peça branca' })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Promover peão' })).toBeNull()
  })

  it('promove corretamente também ao soltar uma peça arrastada', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN\/PGN/ }))
    fireEvent.change(screen.getByLabelText('FEN'), { target: { value: '7k/P7/8/8/8/8/8/7K w - - 0 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar FEN' }))
    const pawn = screen.getByRole('gridcell', { name: 'a7 peça branca' }).querySelector('.piece')!
    const target = screen.getByRole('gridcell', { name: 'a8 vazia' })
    const transfer = { setData: () => undefined, getData: () => 'a7' } as unknown as DataTransfer
    fireEvent.drop(target, { dataTransfer: transfer })
    expect(screen.getByRole('dialog', { name: 'Promover peão' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dama' }))
    expect(screen.getByRole('gridcell', { name: 'a8 peça branca' })).toBeTruthy()
    expect(pawn).toBeTruthy()
  })

  it('rejeita uma importação FEN inválida sem substituir a posição', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN\/PGN/ }))
    fireEvent.change(screen.getByLabelText('FEN'), { target: { value: 'isso não é FEN' } })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar FEN' }))
    expect(screen.getByRole('dialog', { name: 'Importar posição ou partida' })).toBeTruthy()
    expect(screen.getByRole('gridcell', { name: 'e2 peça branca' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/FEN|posição/i)
  })

  it('persiste as preferências de tabuleiro no dispositivo', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Azul' }))
    fireEvent.click(screen.getByRole('button', { name: 'Neo' }))
    const stored = JSON.parse(localStorage.getItem('korczak-chess.preferences.v1') ?? '{}')
    expect(stored.boardTheme).toBe('blue')
    expect(stored.pieceSet).toBe('neo')
  })
})
