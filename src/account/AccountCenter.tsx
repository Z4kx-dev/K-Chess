import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Download, Upload, UserRound, Trophy, History, ShieldCheck, Trash2, Save } from 'lucide-react';
import { createProfile, loadAccount, saveAccount, validateBackup, type AccountData } from './storage';

type Props = { pgn: string; result: '1-0'|'0-1'|'1/2-1/2'|'*'; finished: boolean };
export default function AccountCenter({ pgn, result, finished }: Props) {
  const [data, setData] = useState<AccountData>({ version: 1, profile: null, games: [] });
  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');
  const lastRecordedPgn = useRef<string | null>(null);
  useEffect(() => { let active = true; void loadAccount().then(value => { if (active) { setData(value); setName(value.profile?.displayName ?? ''); setLoaded(true); } }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!finished) { lastRecordedPgn.current = null; return; }
    if (!loaded || !pgn.trim() || lastRecordedPgn.current === pgn) return;
    lastRecordedPgn.current = pgn;
    let plies = 0;
    try { const parsed = new Chess(); parsed.loadPgn(pgn); plies = parsed.history().length; }
    catch { /* Um PGN inválido não deve impedir o registro do resultado. */ }
    const game = { id: crypto.randomUUID(), pgn, result, playedAt: new Date().toISOString(), plies };
    const next = { ...data, games: [game, ...data.games].slice(0, 10000) };
    setData(next); void saveAccount(next);
  }, [data, finished, loaded, pgn, result]);
  const stats = useMemo(() => ({ total: data.games.length, wins: data.games.filter(g => g.result === '1-0' || g.result === '0-1').length, draws: data.games.filter(g => g.result === '1/2-1/2').length, unfinished: data.games.filter(g => g.result === '*').length }), [data.games]);
  const persist = async (next: AccountData, message: string) => { setData(next); const ok = await saveAccount(next); setNotice(ok ? message : 'Não foi possível salvar neste dispositivo. Verifique o espaço disponível.'); };
  const saveProfile = () => {
    const clean = name.trim();
    if (!clean) { setNotice('Informe um nome para o perfil.'); return; }
    const profile = data.profile ? { ...data.profile, displayName: clean.slice(0,32), updatedAt: new Date().toISOString() } : createProfile(clean);
    void persist({ ...data, profile }, 'Perfil salvo neste dispositivo.');
  };
  const backup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'korczak-chess-backup.json'; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try { const value: unknown = JSON.parse(await file.text()); if (!validateBackup(value)) throw new Error('Arquivo ou versão inválida.'); await persist(value, 'Backup restaurado.'); setName(value.profile?.displayName ?? ''); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Falha ao restaurar backup.'); }
  };
  const clear = () => { if (!window.confirm('Apagar perfil, histórico e estatísticas deste dispositivo? Exporte um backup antes, se necessário.')) return; void persist({ version: 1, profile: null, games: [] }, 'Dados locais apagados.'); setName(''); };
  return <section className="account-center">
    <div className="account-heading"><div><span className="account-kicker"><UserRound size={14}/> CONTA E PROGRESSO</span><h2>Seu espaço Korczak</h2></div><span className="account-local"><ShieldCheck size={14}/> ARMAZENAMENTO LOCAL</span></div>
    <p className="account-disclaimer">Perfil local sem autenticação ou sincronização em nuvem. Seus dados permanecem neste navegador. Não use este perfil como mecanismo de segurança nem como conta online.</p>
    <div className="account-grid">
      <div className="account-card"><h3><UserRound size={17}/> Perfil</h3><label>Nome de exibição<input value={name} maxLength={32} onChange={event=>setName(event.target.value)} placeholder="Como deseja aparecer?"/></label><button className="account-action" onClick={saveProfile}><Save size={15}/> Salvar perfil</button>{data.profile&&<small>Criado em {new Date(data.profile.createdAt).toLocaleDateString('pt-BR')}</small>}</div>
      <div className="account-card"><h3><Trophy size={17}/> Estatísticas</h3><div className="account-stats"><div><b>{stats.total}</b><span>Partidas</span></div><div><b>{stats.wins}</b><span>Decisivas</span></div><div><b>{stats.draws}</b><span>Empates</span></div></div><small>Resultados importados/locais são registrados quando uma partida termina. Vitórias não são atribuídas a uma cor nesta versão.</small></div>
    </div>
    <div className="account-card account-history"><h3><History size={17}/> Histórico recente</h3>{data.games.length ? data.games.slice(0,8).map(game=><div className="account-game" key={game.id}><span>{new Date(game.playedAt).toLocaleString('pt-BR')}</span><b>{game.result}</b><span>{game.plies} lances</span></div>) : <p>Nenhuma partida concluída registrada ainda.</p>}</div>
    <div className="account-actions"><button className="account-action" onClick={backup}><Download size={15}/> Exportar backup</button><label className="account-action account-upload"><Upload size={15}/> Restaurar backup<input type="file" accept="application/json,.json" onChange={event=>{ void restore(event.target.files?.[0]); event.target.value=''; }}/></label><button className="account-action danger" onClick={clear}><Trash2 size={15}/> Apagar dados locais</button></div>
    {notice&&<p className="account-notice" role="status">{notice}</p>}
  </section>;
}
