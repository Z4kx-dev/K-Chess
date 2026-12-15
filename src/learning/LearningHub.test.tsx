import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import LearningHub from './LearningHub'

beforeEach(() => localStorage.clear())
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('LearningHub', () => {
  it('filters the opening encyclopedia by name and ECO', () => {
    render(<LearningHub />)
    fireEvent.change(screen.getByPlaceholderText(/Buscar nome/), { target: { value: 'C50' } })
    expect(screen.getByRole('button', { name: /Abertura Italiana/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Defesa Siciliana/ })).toBeNull()
  })

  it('adds a repertoire entry and keeps its notes in local storage', async () => {
    render(<LearningHub />)
    fireEvent.change(screen.getByPlaceholderText(/Anotações pessoais/), { target: { value: 'Estudar planos de d4.' } })
    fireEvent.click(screen.getByRole('button', { name: /Adicionar linha/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Repertório' }))
    expect(await screen.findByText('Abertura Italiana')).toBeTruthy()
    expect(screen.getByDisplayValue('Estudar planos de d4.')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('korczak-chess.learning.v1') ?? '{}').repertoire).toHaveLength(1)
  })

  it('completes a lesson only after a correct answer and persists competency progress', async () => {
    render(<LearningHub />)
    fireEvent.click(screen.getByRole('button', { name: 'Academia' }))
    fireEvent.click(screen.getByRole('button', { name: /B\. d4, e4, d5 e e5/ }))
    expect(await screen.findByText(/Resposta correta/)).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('korczak-chess.learning.v1') ?? '{}').completedLessons).toContain('center')
  })

  it('filters the tactical training catalog by category', () => {
    render(<LearningHub />)
    fireEvent.click(screen.getByRole('button', { name: 'Puzzles' }))
    fireEvent.change(screen.getByLabelText('Filtrar categoria'), { target: { value: 'fork' } })
    expect(screen.getByRole('link', { name: /Garfo/ })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Cravada/ })).toBeNull()
  })

  it('locks the board when a Puzzle Rush round is ended', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'))
    render(<LearningHub />)
    fireEvent.click(screen.getByRole('button', { name: 'Puzzles' }))
    fireEvent.click(screen.getByRole('button', { name: /Puzzle Rush/ }))
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Rush de 3 minutos/ }))
    expect(await screen.findByText('Banco offline')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar Rush' }))
    expect(screen.getByRole('gridcell', { name: 'g6' })).toHaveProperty('disabled', true)
  })

  it('falls back to a validated offline puzzle and records a solved exercise', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'))
    render(<LearningHub />)
    fireEvent.click(screen.getByRole('button', { name: 'Puzzles' }))
    fireEvent.click(screen.getByRole('button', { name: 'Carregar puzzle do dia' }))
    expect(await screen.findByText('Banco offline')).toBeTruthy()
    fireEvent.click(screen.getByRole('gridcell', { name: 'g6' }))
    fireEvent.click(screen.getByRole('gridcell', { name: 'g7' }))
    expect(await screen.findByText(/Correto! Você encontrou a sequência/)).toBeTruthy()
    expect(screen.getByText('805', { selector: '.puzzle-rating b' })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('korczak-chess.learning.v1') ?? '{}').puzzlesSolved).toBe(1)
  })
})
