import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AccountCenter from './AccountCenter';

const mocks = vi.hoisted(() => ({
  loadAccount: vi.fn(),
  saveAccount: vi.fn(),
  createProfile: vi.fn(),
  validateBackup: vi.fn(),
}));

vi.mock('./storage', () => mocks);

const emptyAccount = { version: 1 as const, profile: null, games: [] };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadAccount.mockResolvedValue(emptyAccount);
  mocks.saveAccount.mockResolvedValue(true);
  mocks.createProfile.mockReturnValue({
    id: 'profile-1',
    displayName: 'Jogador',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  mocks.validateBackup.mockReturnValue(true);
});

describe('centro de conta', () => {
  it('salva o nome de exibição no perfil local', async () => {
    render(<AccountCenter pgn="" result="*" finished={false} />);
    const field = await screen.findByPlaceholderText('Como deseja aparecer?');
    fireEvent.change(field, { target: { value: 'Jogador' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar perfil/i }));

    await waitFor(() => expect(mocks.saveAccount).toHaveBeenCalled());
    expect(mocks.saveAccount.mock.calls[0][0].profile.displayName).toBe('Jogador');
  });

  it('registra a partida encerrada e conta os lances individuais', async () => {
    const pgn = '[Event "Teste"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0';
    render(<AccountCenter pgn={pgn} result="1-0" finished />);
    await waitFor(() => expect(mocks.saveAccount).toHaveBeenCalledTimes(1));
    expect(mocks.saveAccount.mock.calls[0][0].games[0]).toMatchObject({ pgn, result: '1-0', plies: 4 });
  });

  it('não duplica uma partida no mesmo estado, mas registra uma nova partida igual após reinício', async () => {
    const pgn = '[Event "Teste"]\n[Result "1-0"]\n\n1. e4 e5 1-0';
    const view = render(<AccountCenter pgn={pgn} result="1-0" finished />);
    await waitFor(() => expect(mocks.saveAccount).toHaveBeenCalledTimes(1));

    view.rerender(<AccountCenter pgn={pgn} result="1-0" finished />);
    expect(mocks.saveAccount).toHaveBeenCalledTimes(1);

    view.rerender(<AccountCenter pgn={pgn} result="*" finished={false} />);
    view.rerender(<AccountCenter pgn={pgn} result="1-0" finished />);
    await waitFor(() => expect(mocks.saveAccount).toHaveBeenCalledTimes(2));
  });
});
