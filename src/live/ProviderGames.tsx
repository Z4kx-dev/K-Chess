import { useState } from 'react'
import { ExternalLink, Search } from 'lucide-react'
import { fetchChessComGames, fetchLichessGames, type PublicGame } from './public-games'

export default function ProviderGames({ onAnalyzePgn = () => undefined }: { onAnalyzePgn?: (pgn: string) => void } = {}) {
  const [provider, setProvider] = useState<'chesscom' | 'lichess'>('lichess')
  const [username, setUsername] = useState('')
  const [games, setGames] = useState<PublicGame[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<PublicGame | null>(null)

  const search = async () => {
    if (loading) return
    setLoading(true); setError(''); setGames([]); setSelected(null)
    const controller = new AbortController()
    try {
      const result = provider === 'chesscom'
        ? await fetchChessComGames(username, controller.signal)
        : await fetchLichessGames(username, controller.signal)
      setGames(result)
      if (!result.length) setError('Nenhuma partida pública encontrada no arquivo mais recente.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível consultar o provedor.')
    } finally { setLoading(false) }
  }

  return <section className="provider-games" aria-labelledby="provider-games-title">
    <div className="analysis-heading"><div><span className="engine-kicker">DADOS PÚBLICOS · API OFICIAL</span><h3 id="provider-games-title">Partidas de jogadores</h3></div><span className="live-readonly">SOMENTE LEITURA</span></div>
    <p className="analysis-description">Consulte partidas públicas concluídas por nome de usuário. Nenhuma senha, token ou acesso à conta é solicitado.</p>
    <div className="live-controls">
      <label>Plataforma<select value={provider} onChange={event => setProvider(event.target.value as 'chesscom' | 'lichess')} disabled={loading}><option value="lichess">Lichess</option><option value="chesscom">Chess.com</option></select></label>
      <label>Nome de usuário<input value={username} onChange={event => setUsername(event.target.value)} placeholder="Ex.: hikaru" maxLength={30} disabled={loading}/></label>
      <button className="gold-button" onClick={search} disabled={loading || !username.trim()}><Search size={14}/>{loading ? 'Consultando...' : 'Buscar partidas'}</button>
    </div>
    {error && <div className="engine-error" role="status">{error}</div>}
    {games.length > 0 && <div className="provider-game-list">{games.map(game => <article key={game.id}><div><b>{game.white} × {game.black}</b><small>{game.date} · {game.timeControl} · {game.result}</small></div><button className="engine-secondary" onClick={() => setSelected(game)}>Ver PGN</button><a href={game.url} target="_blank" rel="noreferrer" aria-label="Abrir partida no provedor"><ExternalLink size={14}/></a></article>)}</div>}
    {selected && <div className="provider-pgn"><div><b>PGN · {selected.white} × {selected.black}</b><div><button className="gold-button" onClick={() => onAnalyzePgn(selected.pgn)} disabled={!selected.pgn || selected.result === '*'}>Enviar para Análise</button><button className="engine-secondary" onClick={() => setSelected(null)}>Fechar</button></div></div><pre>{selected.pgn || 'PGN indisponível para esta partida.'}</pre></div>}
    <small className="analysis-footnote">Integração pública e somente leitura. A API do Chess.com atualiza arquivos em ciclos de até 12 horas e não fornece a posição de uma partida em andamento. O Lichess oferece acompanhamento público com atraso de três lances. O K-Chess não é afiliado a essas plataformas.</small>
  </section>
}
