import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import LiveEngine from './LiveEngine'

afterEach(() => cleanup())

describe('Engine Live', () => {
  it('does not connect to the external feed before explicit user action', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    render(<LiveEngine />)
    expect(screen.getByRole('button', { name: /Iniciar Engine Live/ })).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
