import { memo, useEffect, useState } from 'react'
import ProviderGames from './ProviderGames'
import PublicGameMonitor from './PublicGameMonitor'
import { ExternalLink, Radio } from 'lucide-react'

const channels = [
  { value: 'best', label: 'Melhores partidas' },
  { value: 'blitz', label: 'Blitz' },
  { value: 'bullet', label: 'Bullet' },
  { value: 'rapid', label: 'Rápidas' },
  { value: 'classical', label: 'Clássicas' },
  { value: 'ultraBullet', label: 'UltraBullet' },
]

function LiveViewer({ onAnalyzePgn = () => undefined }: { onAnalyzePgn?: (pgn: string) => void } = {}) {
  const [channel, setChannel] = useState('best')
  const [enabled, setEnabled] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [connection, setConnection] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const [theme, setTheme] = useState('brown')
  useEffect(() => { if (enabled) setConnection('loading') }, [channel, theme, enabled])
  const sourceUrl = `https://lichess.org/tv/${channel}`
  const embedUrl = `https://lichess.org/tv/frame?theme=${theme}&bg=dark${channel === 'best' ? '' : `&channel=${channel}`}`
  return <section className="live-panel" aria-labelledby="live-title">
    <div className="analysis-heading"><div><span className="engine-kicker"><Radio size={14}/> LIVE CHESS · PÚBLICO</span><h2 id="live-title">Partidas ao vivo</h2></div><span className="live-readonly">SOMENTE LEITURA</span></div>
    <p className="analysis-description">Acompanhe uma partida pública do canal de transmissão do Lichess. O tabuleiro é incorporado do próprio provedor, sem login, envio de lances ou acesso à sua conta.</p>
    <div className="live-controls"><label>Canal<select value={channel} onChange={event=>setChannel(event.target.value)}>{channels.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Tema<select value={theme} onChange={event=>setTheme(event.target.value)}><option value="brown">Madeira</option><option value="blue">Azul</option><option value="green">Verde</option><option value="purple">Roxo</option></select></label><button className="gold-button" onClick={()=>{setEnabled(true);setConnection('loading');setRefresh(value=>value+1)}}>{enabled?'Atualizar transmissão':'Carregar transmissão'}</button></div>
    {enabled ? <div className="live-frame-wrap"><iframe title="Lichess TV, transmissão pública de xadrez" key={`${channel}-${theme}-${refresh}`} src={embedUrl} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>setConnection('loaded')} onError={()=>setConnection('error')}/><div className="live-frame-footer"><span><i/> {connection==='loaded'?'Player incorporado · leitura pública':connection==='error'?'Falha ao carregar o player':connection==='loading'?'Carregando player...':'Aguardando player'}</span><a href={sourceUrl} target="_blank" rel="noreferrer">Abrir no Lichess <ExternalLink size={13}/></a></div></div> : <div className="live-placeholder"><Radio size={25}/><b>Transmissão não iniciada</b><span>Escolha um canal e carregue o visualizador público.</span></div>}
    <PublicGameMonitor onAnalyzePgn={onAnalyzePgn}/>
    <ProviderGames onAnalyzePgn={onAnalyzePgn}/>
    <small className="analysis-footnote">Fonte: Lichess TV oficial. A disponibilidade, seleção de partidas e atualização dependem do serviço externo. Se o provedor estiver indisponível, abra o canal diretamente no Lichess. Korczak Chess não controla nem transmite as partidas.</small>
  </section>
}

export default memo(LiveViewer)
