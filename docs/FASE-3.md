# Korczak Chess | Fase 3: análise e Live Chess

**Estado:** concluída, 100%.  
**Peso:** 20 pontos percentuais do projeto.  
**Resultado:** análise local de partidas e posições com Stockfish, linhas MultiPV, gráfico de avaliação, classificação heurística de lances e visualizador público somente leitura.

## 1. Análise de posições e partidas

Implementada em `src/analysis/AnalysisPanel.tsx`.

- Campo PGN aceita uma partida colada pelo usuário; quando vazio, usa o FEN da posição atual do tabuleiro.
- O histórico é reconstruído com `chess.js`, preservando a posição inicial de partidas com FEN customizado.
- Stockfish avalia a posição inicial e cada meio-lance.
- Profundidade configurável de 6 a 14.
- MultiPV configurável de 1 a 5 linhas.
- Exibe progresso, avaliação atual, linhas candidatas e PVs.
- Permite cancelar a análise e encerra o Worker ao terminar ou desmontar o componente.
- Limita a execução a 80 meios-lances por sessão para proteger dispositivos com menos recursos.

## 2. Avaliação e gráfico

- Avaliação exibida na perspectiva das brancas: valores positivos favorecem as brancas e negativos favorecem as pretas.
- Mate forçado é mostrado em notação de mate e normalizado para o gráfico/classificação.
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
- Estado do player: aguardando, carregando, carregado ou falha.
- Link para abrir o canal diretamente no Lichess.
- Nenhum login, token, envio de lance, polling próprio ou interação de jogo é realizado pelo K-Chess.

A incorporação segue a documentação oficial de webmasters do Lichess: https://lichess.org/developers. As diretrizes gerais de uso da API e limites estão em https://lichess.org/page/api-tips. A decisão de usar o embed oficial evita chamadas diretas desnecessárias à API e deixa a seleção/atualização da partida a cargo do provedor.

## 5. Testes e critérios de aceite

- [x] Classificação por perspectiva de brancas/pretas e faixas de perda.
- [x] Formatação de avaliação e mate.
- [x] Renderização do painel de análise, PGN e configuração MultiPV.
- [x] Live não carrega iframe antes do clique do visitante.
- [x] Live monta URL oficial com canal e tema.
- [x] Stockfish WASM recompilado a partir do commit oficial fixado.
- [x] Smoke test UCI com NNUE e resposta `bestmove`.
- [x] TypeScript strict.
- [x] ESLint.
- [x] Vitest: 28 testes em 6 arquivos aprovados.
- [x] Build de produção Vite.
- [x] Artefato GitHub Pages enviado.
- [x] Job de deploy GitHub Pages concluído com sucesso.

## 6. Execução de CI

- Workflow run: https://github.com/Z4kx-dev/K-Chess/actions/runs/49509967146
- Commit validado: `e4155da07fc5ea4609882cea174ed10268587dd5`.
- Stockfish smoke test: `bestmove a2a3 ponder a7a6`.
- Testes: 28/28 aprovados.
- Artefato `github-pages`: 97.205.355 bytes.
- Jobs `quality` e `deploy`: sucesso.

O sucesso do job de deploy confirma a execução da ação de publicação pelo GitHub Actions. A URL pública final não foi verificada separadamente neste registro.

## 7. Arquivos principais

- `src/analysis/AnalysisPanel.tsx`
- `src/analysis/classify.ts`
- `src/analysis/AnalysisPanel.test.tsx`
- `src/analysis/classify.test.ts`
- `src/live/LiveViewer.tsx`
- `src/live/LiveViewer.test.tsx`
- `src/app/App.tsx`
- `src/styles.css`
- `docs/ENGINE.md`
- `docs/ROADMAP.md`

**Conclusão:** todos os itens planejados para a Fase 3 foram implementados e os critérios técnicos de aceite passaram no CI. Progresso acumulado do projeto: 60% (Fases 1, 2 e 3).
