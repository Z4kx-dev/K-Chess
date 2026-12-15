export type LocalProfile = { id: string; displayName: string; createdAt: string; updatedAt: string };
export type SavedGame = { id: string; pgn: string; result: '1-0'|'0-1'|'1/2-1/2'|'*'; playedAt: string; plies: number };
export type AccountData = { version: 1; profile: LocalProfile | null; games: SavedGame[] };
const DB_NAME = 'korczak-chess-account';
const STORE = 'data';
const KEY = 'account-v1';
const MAX_GAMES = 10000;
const MAX_PGN_LENGTH = 500000;
const RESULTS = ['1-0', '0-1', '1/2-1/2', '*'];
const empty = (): AccountData => ({ version: 1, profile: null, games: [] });

function isDate(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
}
function isProfile(value: unknown): value is LocalProfile | null {
  if (value === null) return true;
  if (!value || typeof value !== 'object') return false;
  const profile = value as Partial<LocalProfile>;
  return typeof profile.id === 'string' && profile.id.length > 0 && profile.id.length <= 128
    && typeof profile.displayName === 'string' && profile.displayName.trim().length > 0
    && profile.displayName.length <= 32 && isDate(profile.createdAt) && isDate(profile.updatedAt);
}
function isSavedGame(value: unknown): value is SavedGame {
  if (!value || typeof value !== 'object') return false;
  const game = value as Partial<SavedGame>;
  return typeof game.id === 'string' && game.id.length > 0 && game.id.length <= 128
    && typeof game.pgn === 'string' && game.pgn.length <= MAX_PGN_LENGTH
    && typeof game.result === 'string' && RESULTS.includes(game.result)
    && isDate(game.playedAt) && Number.isSafeInteger(game.plies) && (game.plies ?? -1) >= 0;
}
function valid(value: unknown): value is AccountData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<AccountData>;
  return data.version === 1 && isProfile(data.profile)
    && Array.isArray(data.games) && data.games.length <= MAX_GAMES
    && data.games.every(isSavedGame);
}
function localRead(): AccountData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : empty();
  } catch { return empty(); }
}
function localWrite(value: AccountData) {
  try { localStorage.setItem(KEY, JSON.stringify(value)); return true; }
  catch { return false; }
}
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB indisponível')); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir banco local'));
    request.onblocked = () => reject(new Error('A atualização do armazenamento está bloqueada por outra aba.'));
  });
}
async function readDb(): Promise<AccountData> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
    request.onsuccess = () => { db.close(); resolve(valid(request.result) ? request.result : empty()); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}
async function writeDb(value: AccountData): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}
export async function loadAccount(): Promise<AccountData> {
  try {
    const data = await readDb();
    if (data.profile || data.games.length) return data;
    const legacy = localRead();
    if (legacy.profile || legacy.games.length) await writeDb(legacy);
    return legacy;
  } catch { return localRead(); }
}
export async function saveAccount(data: AccountData): Promise<boolean> {
  if (!valid(data)) return false;
  try { await writeDb(data); localWrite(data); return true; }
  catch { return localWrite(data); }
}
export function createProfile(displayName: string): LocalProfile {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), displayName: displayName.trim().slice(0, 32), createdAt: now, updatedAt: now };
}
export function validateBackup(value: unknown): value is AccountData { return valid(value); }
