# Fase 2 | Stockfish e jogo contra IA

**Estado de aceite: concluída · 20/20 PE · 20% do esforço total.**

## Orçamento e aceite

| ID | Pacote de trabalho | PE | Aceite |
|---|---|---:|---|
| F2.01 | Stockfish 20dev e proveniência | 2.0 | [x] |
| F2.02 | WASM e carregamento | 2.0 | [x] |
| F2.03 | Worker e isolamento | 2.0 | [x] |
| F2.04 | Protocolo UCI | 2.5 | [x] |
| F2.05 | Dificuldade 0–20 | 1.5 | [x] |
| F2.06 | Elo e perfis por plataforma | 1.5 | [x] |
| F2.07 | Orçamento de cálculo | 2.0 | [x] |
| F2.08 | Engine Lab e persistência | 1.5 | [x] |
| F2.09 | Partidas completas contra IA | 3.0 | [x] |
| F2.10 | Relatórios pós-partida | 2.0 | [x] |
| | **Total aceito** | **20.0** | **20/20 PE** |

## Implementações

### F2.01 a F2.04 · Engine, WASM, Worker e UCI

- Stockfish de desenvolvimento oficial fixado no commit `84eda064146c63fa3b75464ad423d6bffce4d659`, tag `stockfish-dev-20261213-84eda064`.
- Build WASM SIMD/pthreads com Emscripten 7.0.0, usando o adaptador `lichess-org/stockfish-web` fixado no commit `fd63ef45525e9f0af3d96a96a962127ca279439b`.
- Rede NNUE identificada pela fonte oficial e verificada por SHA-256 antes de ser entregue ao motor.
- Worker dedicado em `public/engines/stockfish-web.worker.js`; a interface comunica com ele pela classe `UciEngine`.
- Handshake `uci`/`uciok`, `isready`/`readyok`, opções UCI, `position fen`, `go depth`, `go movetime`, linhas `info`, `bestmove` e cancelamento `stop`.
- Timeouts, falhas de carregamento, erro de NNUE, encerramento e descarte do Worker tratados.

A build com pthreads requer HTTPS e cross-origin isolation. O Service Worker COI prepara os cabeçalhos necessários no GitHub Pages. Se o navegador não ativar o isolamento, a interface apresenta uma mensagem explícita e não bloqueia a página; não há fallback silencioso para uma build single-thread que não foi compilada.

### F2.05 a F2.08 · Força, rating e Engine Lab

- Skill Level de 0 a 20.
- Teto de precisão/força da IA de 0 a 100%, em passos de 1%, padrão 100%. O teto escala proporcionalmente o Skill Level e o Elo selecionados antes de enviá-los ao UCI, ativa `UCI_LimitStrength` abaixo de 100% e é persistido no Engine Lab.
- O percentual é um controle aproximado de força, não uma garantia matemática do índice final da partida; o relatório permanece baseado nos lances realmente jogados.
- `UCI_LimitStrength` e `UCI_Elo` limitados ao intervalo suportado pela build, de 1320 a 3190.
- Referências de rating selecionáveis: Chess.com Rapid, Lichess Rapid e FIDE clássico.
- O usuário informa manualmente seu rating de referência. Uma escala interna linear ajusta Skill Level e UCI_Elo.
- Hash de 8/16/32/64 MB, Threads limitadas pelo hardware, MultiPV de 1 a 5 e orçamento por profundidade (5–20) ou tempo (100–5000 ms).
- Perfis Casual, Treinamento, Competitivo, Análise profunda e Personalizado.
- Preferências salvas no navegador em `korczak-chess.engine.v1`, com validação, limites e recuperação de JSON corrompido.

**Limite importante:** os perfis por plataforma são referências manuais de dificuldade. Não consultam contas externas e não convertem ratings entre pools de forma estatisticamente oficial. O valor calculado não é rating FIDE, Chess.com ou Lichess.

### F2.09 · Partidas completas contra IA

- Escolha jogar de brancas ou pretas.
- A interface acompanha a cor escolhida, gira o tabuleiro e identifica os jogadores corretamente.
- A interface bloqueia lances humanos fora do turno e entrega a vez à engine.
- A engine devolve lances UCI aplicados e validados pelo núcleo `chess.js`.
- Xeque-mate, afogamento, empate e demais estados finais encerram o modo de partida e descartam o Worker.
- Nova partida reinicia o estado do tabuleiro; as configurações do Engine Lab permanecem salvas.

### F2.10 · Relatório pós-partida

Após terminar uma partida contra a IA, o usuário pode solicitar uma revisão com Stockfish 20dev:

- Reconstrução das posições a partir do PGN.
- Reavaliação do início e de cada meio-lance, profundidade 8, uma thread e Hash de 16 MB.
- Classificação de lances por perda de avaliação: melhor lance, excelente, bom, imprecisão, erro e blunder.
- Resumo separado para jogador e Stockfish, com contagem de erros, imprecisões e blunders, além da perda média em peões.
- Índice interno estimado de 0 a 100, calculado a partir da perda média, apenas para comparação dentro do K-Chess.
- Progresso, cancelamento, tratamento de falhas e opção de refazer o relatório.
- Limite de 80 meios-lances por relatório para proteger dispositivos modestos.

O índice não é accuracy oficial de nenhuma plataforma e não deve ser comparado diretamente às métricas de Chess.com ou Lichess. As classificações também são heurísticas e variam conforme profundidade e versão do motor.

## Testes e validação

Workflow: [GitHub Actions · 49527807750](https://github.com/Z4kx-dev/K-Chess/actions/runs/49527807750)

Commit de código validado: `9a5056b9b5c2233699ef77dd0e186c658ea4d378`.

- [x] Build da versão oficial Stockfish 20dev e validação da NNUE.
- [x] Smoke test real do protocolo UCI e resposta `bestmove`.
- [x] TypeScript strict.
- [x] ESLint.
- [x] **75 testes aprovados em 14 arquivos.**
- [x] Build de produção.
- [x] Artefato GitHub Pages enviado.
- [x] Deploy GitHub Pages concluído.

## Critério final

**20/20 PE aceitos. Fase 2 concluída em 100% do seu orçamento, equivalente a 20% do projeto total.** Nenhuma tarefa foi transferida para a Fase 5.

Site: https://z4kx-dev.github.io/K-Chess/
