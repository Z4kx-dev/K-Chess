# Korczak Chess | Fase 3: análise e Live Chess

**Estado:** concluída e validada, 100%.  
**Peso:** 20 pontos percentuais do projeto.  
**Progresso acumulado:** 60% (Fases 1, 2 e 3).  
**Resultado:** análise local de partidas e posições com Stockfish, linhas MultiPV, gráfico de avaliação, classificação heurística de lances e visualizador público somente leitura.

## 1. Análise de posições e partidas

Implementada em `src/analysis/AnalysisPanel.tsx`, com funções de suporte em `src/analysis/analysis-utils.ts`.

- Campo PGN aceita uma partida colada pelo usuário; quando vazio, usa o FEN da posição atual do tabuleiro.
- O histórico é reconstruído com `chess.js`, preservando a posição inicial de partidas com FEN customizado.
- FENs são validados e o PGN tem limite de 100 KB antes do processamento.
- Stockfish avalia a posição inicial e cada meio-lance.
- Profundidade configurável de 6 a 14.
- MultiPV configurável de 1 a 5 linhas. As variantes alternativas são recebidas, ordenadas e exibidas, inclusive após a conclusão da análise.
- Exibe progresso, avaliação atual, linhas candidatas e PVs.
- Permite cancelar a análise. O cancelamento resolve a operação pendente, limpa o timeout e descarta o Worker.
- O Worker também é descartado ao terminar ou desmontar o componente.
- Limita a execução a 80 meios-lances por sessão para proteger dispositivos com menos recursos.

## 2. Avaliação e gráfico

- Avaliação exibida na perspectiva das brancas: valores positivos favorecem as brancas e negativos favorecem as pretas.
- Pontuações UCI são convertidas da perspectiva do lado a mover para a perspectiva das brancas.
- Mate forçado é mostrado em notação de mate e normalizado para o gráfico/classificação, preservando a distância.
- Mate em zero é tratado usando o estado real de xeque-mate e o lado a mover, evitando atribuição incorreta do vencedor.
- Gráfico SVG representa a evolução da avaliação ao longo dos meios-lances.
- A escala visual é limitada a ±8 peões para preservar legibilidade; mate aparece no extremo correspondente.

## 3. Classificação de lances

Implementada em `src/analysis/classify.ts`.

A perda é calculada pela diferença entre a avaliação anterior e posterior ao lance, sempre do ponto de vista do jogador que realizou o lance.

| Perda estimada | Classificação |
|---:|---|
| Até 0,05 | Melhor lance |
| Acima de 0,05 até 0,20 | Excelente |
| Acima de 0,20 até 0,49 | Bom |
| 0,50 a 0,99 | Imprecisão |
| 1,00 a 1,99 | Erro |
| 2,00 ou mais | Blunder |

Esses limites são heurísticos, não uma métrica oficial de Lichess, Chess.com ou FIDE. O resultado depende de profundidade, versão da engine e características da posição. A interface exibe avaliação, classificação e perda estimada por lance.

## 4. Live Chess público

Implementado em `src/live/LiveViewer.tsx`.

- Incorpora a Lichess TV oficial em modo somente leitura.
- Canais selecionáveis: melhores partidas, Blitz, Bullet, rápidas, clássicas e UltraBullet.
- Temas de visualização selecionáveis.
- O iframe só é carregado após ação explícita do visitante.
- Estado do player: aguardando, carregando, carregado ou falha. O estado carregado confirma apenas o carregamento do iframe, não a disponibilidade interna do stream.
- O botão Atualizar recria o iframe mesmo quando canal e tema permanecem iguais.
- Trocar canal ou tema atualiza o endereço incorporado e reinicia o estado de carregamento.
- Link para abrir o canal diretamente no Lichess.
- Nenhum login, token, envio de lance, polling próprio ou interação de jogo é realizado pelo K-Chess.

A incorporação segue a documentação oficial de webmasters do Lichess: https://lichess.org/developers. A documentação oficial descreve o iframe de TV e seus parâmetros de tema/canal. A decisão de usar o embed oficial evita chamadas diretas desnecessárias à API e deixa a seleção/atualização da partida a cargo do provedor.

## 5. Testes e critérios de aceite

- [x] Reconstrução de PGN e preservação de FEN inicial customizado.
- [x] Validação de FEN e limite de 100 KB para PGN.
- [x] Classificação por perspectiva de brancas/pretas e faixas de perda.
- [x] Formatação de avaliação, mate zero e distância de mate.
- [x] MultiPV: recebimento, merge, ordenação e exibição das variantes.
- [x] Cancelamento: resolução da operação pendente e limpeza do ciclo de vida.
- [x] Renderização do painel de análise, PGN e configuração MultiPV.
- [x] Live não carrega iframe antes do clique do visitante.
- [x] Live monta URL oficial com canal e tema.
- [x] Atualização manual recria iframe; troca de canal reinicia carregamento.
- [x] Stockfish WASM recompilado a partir do commit oficial fixado.
- [x] Smoke test UCI com NNUE e resposta `bestmove`.
- [x] TypeScript strict.
- [x] ESLint sem avisos de Fast Refresh.
- [x] Vitest: **39 testes em 6 arquivos aprovados**.
- [x] Build de produção Vite.
- [x] Artefato GitHub Pages enviado.
- [x] Jobs `quality` e `deploy` concluídos com sucesso.

## 6. Execução final de CI

- Workflow run: https://github.com/Z4kx-dev/K-Chess/actions/runs/49512028044
- Commit validado: `ad2c7e6918185aca903b65eefcce4c5ac823976a`.
- Stockfish smoke test: `bestmove a2a3 ponder a7a6`.
- Testes: **39/39 aprovados em 6 arquivos**.
- Typecheck, lint e build de produção: sucesso.
- Artefato `github-pages`: 97.205.704 bytes.
- Job `quality`: sucesso.
- Job `deploy`: sucesso.

O sucesso do job de deploy confirma que o GitHub Actions executou a publicação do artefato no GitHub Pages. A URL pública final não foi verificada separadamente neste registro.

## 7. Arquivos principais

- `src/analysis/AnalysisPanel.tsx`
- `src/analysis/analysis-utils.ts`
- `src/analysis/classify.ts`
- `src/analysis/classify.test.ts`
- `src/analysis/AnalysisPanel.test.tsx`
- `src/live/LiveViewer.tsx`
- `src/live/LiveViewer.test.tsx`
- `src/app/App.tsx`
- `src/styles.css`
- `docs/ENGINE.md`
- `docs/ROADMAP.md`

**Conclusão:** todos os itens definidos para a Fase 3 foram implementados, revisados e aprovados pela execução final de CI e deploy. A Fase 3 está concluída em 100%; o progresso aprovado do projeto é 60%.
