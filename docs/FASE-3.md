# Korczak Chess | Fase 3: análise profissional e Live Chess

**Estado:** aceita, 20/20 PE concluídos. CI, testes, build e deploy aprovados.  
**Orçamento:** 20/20 PE planejados, equivalentes a 20% do projeto.  
**Progresso acumulado após aceite:** 60% (Fases 1, 2 e 3).  
**Limite de escopo:** somente dados públicos e recursos oficiais em modo de leitura. O K-Chess não autentica contas externas nem envia lances.

## 1. Análise de posições e partidas | F3.01 · 2,5 PE

Implementada em `src/analysis/AnalysisPanel.tsx` e `src/analysis/analysis-utils.ts`.

- Analisa FEN da posição atual ou PGN colado.
- Reconstrói posições a partir do histórico legal com `chess.js`, preservando FEN inicial customizado.
- Valida FEN e limita PGN a 100 KB e análise a 80 meios-lances.
- Executa Stockfish em Worker, com profundidade ajustável de 6 a 14.
- Exibe progresso, avaliação, linhas MultiPV e classificação por lance.
- Cancelamento encerra a busca, resolve a operação pendente e descarta o Worker.
- Trata timeout, erro do motor e desmontagem do componente.

## 2. MultiPV e variantes navegáveis | F3.02 · 2 PE

- MultiPV de 1 a 5 linhas.
- Recebe, combina, ordena e substitui cada linha pelo índice MultiPV.
- Seleção interativa de variante.
- Reproduz os lances UCI em SAN e permite navegar lance a lance.
- Cada passo da variante expõe a FEN resultante para inspeção e reprodução.
- Uma linha inválida ou ilegal encerra a prévia sem corromper a posição.

## 3. Avaliação em centipawns e mate | F3.03 · 1,5 PE

- Parsing UCI de `score cp` e `score mate`.
- Conversão da perspectiva do lado a mover para a perspectiva das brancas.
- Valores positivos favorecem as brancas; negativos favorecem as pretas.
- Mate mantém sua distância na notação e recebe normalização apenas para o gráfico.
- Mate zero é interpretado com o estado real de xeque-mate e o lado a mover.

## 4. Classificação de lances | F3.04 · 2 PE

A perda é calculada pela perspectiva do jogador que realizou o lance.

| Perda estimada | Categoria |
|---:|---|
| Até 0,05 | Melhor lance |
| Acima de 0,05 até 0,20 | Excelente |
| Acima de 0,20 até 0,49 | Bom |
| 0,50 a 0,99 | Imprecisão |
| 1,00 a 1,99 | Erro |
| 2,00 ou mais | Blunder |

Os limites são heurísticos, não uma métrica oficial de Chess.com, Lichess ou FIDE. Dependem da profundidade, da versão da engine e da posição.

## 5. Gráfico de avaliação | F3.05 · 1,5 PE

- Gráfico SVG da evolução da avaliação por meio-lance.
- Escala visual limitada a ±8 peões para legibilidade.
- Marcadores identificam cada posição e destacam imprecisões, erros e blunders.
- Seleção por clique ou teclado mostra o lance e a avaliação correspondente.
- Mate é representado no extremo da escala, mantendo a notação exata na tabela.

## 6. Integração Chess.com | F3.06 · 2 PE

Implementada em `src/live/public-games.ts` e `src/live/ProviderGames.tsx`.

- Consulta perfil público e lista de arquivos de partidas pela Published-Data API oficial.
- Busca sequencial do arquivo mensal mais recente, sem paralelismo desnecessário.
- Exibe até dez partidas recentes do arquivo disponível: jogadores, data, resultado, ritmo, link externo e PGN.
- PGN pode ser inspecionado dentro do K-Chess.
- Trata usuário inválido, perfil ausente, respostas HTTP inesperadas e HTTP 429.
- A atualização do arquivo depende do cache e do ciclo de publicação do Chess.com; não é um feed em tempo real.

## 7. Integração Lichess | F3.07 · 2 PE

- Consulta partidas públicas de usuário pelo endpoint oficial de exportação de jogos.
- Importa PGN e apresenta jogadores, data, resultado, controle de tempo e link externo.
- A consulta é sequencial e trata HTTP 404/429.
- Em HTTP 429, a interface informa a pausa de um minuto recomendada pelo Lichess.
- Não solicita token para dados públicos.

## 8. Live e atualização | F3.08 · 2 PE

- Mantém o visualizador oficial Lichess TV com seleção de canal e tema.
- O iframe só é criado após ação explícita do visitante.
- Botão de atualização recria o player; mudança de canal/tema reinicia o estado.
- O monitor de partida pessoal usa a API pública Lichess por nome de usuário, sem autenticação.
- O status do iframe indica somente o carregamento do player, não garante que exista partida disponível.

## 9. Espectador somente leitura | F3.09 · 1,5 PE

- Nenhum token, login, envio de lance ou ação de controle de partida externa.
- As APIs e o feed são consultados apenas para leitura de dados públicos.
- Links para abrir a partida/canal diretamente no provedor.
- A interface identifica explicitamente o modo somente leitura e a ausência de afiliação.

## 10. Monitor de partida via API pública | F3.10 · 3 PE

Implementado em `src/live/PublicGameMonitor.tsx` e `src/live/lichess-api.ts`.

- Consulta a partida atual ou a última partida pública de um usuário Lichess sem token.
- Abre o stream oficial NDJSON de posições para acompanhar a partida.
- Valida FENs recebidas antes de atualizar o mini-tabuleiro.
- Exibe jogadores, ritmo, estado, relógios e último lance.
- A API aplica atraso oficial de três lances para reduzir o uso por bots de trapaça.
- Ao detectar o encerramento, busca o PGN final e oferece envio direto ao painel de Análise.
- Não executa Stockfish nem fornece sugestões durante uma partida em andamento.
- O monitor pode ser interrompido pelo usuário e cancela a requisição ativa.

## Testes e aceite

Testes automatizados adicionados/expandidos para:
- reconstrução PGN/FEN e FEN inicial customizado;
- conversão de mate e perspectiva de avaliação;
- classificação e limites das categorias;
- MultiPV, reprodução SAN/FEN de variantes e navegação;
- renderização e fluxo do painel de análise;
- importação de partidas públicas Chess.com/Lichess, validação de usuário e HTTP 429;\n- consulta da partida atual Lichess, parsing NDJSON, detecção de fim e exportação PGN;
- iframe Live somente após clique, canais, temas e atualização manual.

**Aceite final:** 20/20 PE aceitos. Workflow [49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205) concluiu Stockfish UCI smoke test, TypeScript strict, ESLint, 96 testes do repositório, build de produção, upload do artefato e deploy GitHub Pages. As integrações externas continuam sujeitas à disponibilidade, CORS, cache e manutenção dos provedores.

## Limitações explícitas

- Chess.com PubAPI é leitura de dados publicados e não oferece atualização em tempo real das partidas.
- Chess.com PubAPI não fornece feed público da partida atual; seus arquivos publicados podem levar até 12 horas para atualizar.\n- O monitor Lichess usa atraso de três lances e não oferece análise Stockfish durante a partida.
- Ratings e avaliações exibidos são dados do provedor ou cálculos locais, não certificações oficiais do K-Chess.
- A qualidade e latência da Engine Live dependem do dispositivo, do navegador e do feed externo.


**Commit validado:** `02bbeeffa15b78d54804a884acf902dc584193da`. A mesma execução validou a integração final da Fase 3 com a Fase 4.