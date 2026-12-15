import { afterEach, describe, expect, it } from 'vitest';
import { loadAccount, saveAccount, validateBackup, type AccountData } from './storage';

afterEach(() => localStorage.clear());

describe('repositório local de conta', () => {
  it('usa fallback local quando IndexedDB não está disponível', async () => {
    const value: AccountData = { version: 1, profile: { id: 'p1', displayName: 'Raphael', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }, games: [] };
    expect(await saveAccount(value)).toBe(true);
    expect(await loadAccount()).toEqual(value);
  });
  it('valida backups versionados e rejeita payloads inválidos', () => {
    expect(validateBackup({ version: 1, profile: null, games: [] })).toBe(true);
    expect(validateBackup({ version: 2, profile: null, games: [] })).toBe(false);
    expect(validateBackup({ version: 1, profile: null, games: [{ pgn: 'x'.repeat(500001), result: '*' }] })).toBe(false);
  });
});
