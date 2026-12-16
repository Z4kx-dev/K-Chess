import { afterEach, describe, expect, it } from 'vitest';
import { loadAccount, saveAccount, validateBackup, type AccountData } from './storage';

afterEach(() => localStorage.clear());

describe('repositório local de conta', () => {
  it('usa fallback local quando IndexedDB não está disponível', async () => {
    const value: AccountData = { version: 1, profile: { id: 'p1', displayName: 'Jogador', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }, games: [] };
    expect(await saveAccount(value)).toBe(true);
    expect(await loadAccount()).toEqual(value);
  });

  it('valida backup versionado e aceita uma partida íntegra', () => {
    const valid = {
      version: 1,
      profile: { id: 'p1', displayName: 'Jogador', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
      games: [{ id: 'g1', pgn: '[Result "1-0"]\n1. e4 e5 1-0', result: '1-0', playedAt: '2026-01-02T00:00:00.000Z', plies: 2 }],
    };
    expect(validateBackup(valid)).toBe(true);
  });

  it('rejeita versão desconhecida, perfil inválido, datas inválidas e jogos malformados', () => {
    expect(validateBackup({ version: 2, profile: null, games: [] })).toBe(false);
    expect(validateBackup({ version: 1, profile: { id: '', displayName: '', createdAt: 'x', updatedAt: 'x' }, games: [] })).toBe(false);
    expect(validateBackup({ version: 1, profile: null, games: [{ id: 'g1', pgn: 'x', result: '*', playedAt: 'ontem', plies: 1 }] })).toBe(false);
    expect(validateBackup({ version: 1, profile: null, games: [{ id: 'g1', pgn: 'x', result: 'invalid', playedAt: '2026-01-01T00:00:00.000Z', plies: 1 }] })).toBe(false);
  });

  it('rejeita PGN acima do limite e quantidade excessiva de registros', () => {
    expect(validateBackup({ version: 1, profile: null, games: [{ id: 'g1', pgn: 'x'.repeat(500001), result: '*', playedAt: '2026-01-01T00:00:00.000Z', plies: 1 }] })).toBe(false);
    expect(validateBackup({ version: 1, profile: null, games: Array.from({ length: 10001 }, (_, i) => ({ id: String(i), pgn: '', result: '*', playedAt: '2026-01-01T00:00:00.000Z', plies: 0 })) })).toBe(false);
  });

  it('não persiste dados inválidos', async () => {
    const invalid = { version: 1, profile: null, games: [{ pgn: 'quebrado' }] } as unknown as AccountData;
    expect(await saveAccount(invalid)).toBe(false);
  });
});
