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

  it('usa os carrega peças Neo locais com códigos oficiais em minúsculas', () => {
    render(<App />)
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.piece-set-neo .piece-image'))
    expect(images).toHaveLength(32)
    expect(images.every(image => { const filename = image.src.split('/').pop() ?? ''; return image.src.includes('/pieces/neo/') && /^[wb][kqrbnp]\.png$/.test(filename) })).toBe(true)
  })

  it('mantém tabuleiro e peças Neo fixos sem seletor de tema', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }))
    expect(document.querySelector('.board-theme-neo.piece-set-neo')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Verde' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Azul' })).toBeNull()
  })

  it('navega entre os módulos independentes e atualiza a rota', () => {
    render(<App />)
    const destinations = [
      ['Jogar', '#play'],
      ['Engine Lab', '#engine'],
      ['Análise', '#analysis'],
      ['Live Chess', '#live'],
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
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN/ }))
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
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN/ }))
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
    fireEvent.click(screen.getByRole('button', { name: /Importar FEN/ }))
    fireEvent.change(screen.getByLabelText('FEN'), { target: { value: 'isso não é FEN' } })
    fireEvent.click(screen.getByRole('button', { name: 'Carregar FEN' }))
    expect(screen.getByRole('dialog', { name: 'Importar posição ou partida' })).toBeTruthy()
    expect(screen.getByRole('gridcell', { name: 'e2 peça branca' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/FEN|posição/i)
  })

  it('persiste as preferências de tabuleiro no dispositivo e força peças Neo', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Ajustes/ }))
    const stored = JSON.parse(localStorage.getItem('korczak-chess.preferences.v1') ?? '{}')
    expect(stored.boardTheme).toBe('neo')
    expect(stored.pieceSet).toBe('neo')
  })
})
