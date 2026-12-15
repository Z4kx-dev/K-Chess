# Korczak Chess | Roadmap e controle de progresso

## Regra de progresso
A Fase 0 é preparação e fica fora da porcentagem de implementação. As Fases 1 a 5 têm peso fixo de 20% cada.

| Fase | Peso | Escopo | Estado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação e preparação | Concluída |
| Fase 1 | 20% | Fundação e núcleo de xadrez | Concluída; CI e deploy aprovados |
| Fase 2 | 20% | Stockfish e jogo contra IA | Concluída; build WASM, smoke test UCI e CI aprovados |
| Fase 3 | 20% | Análise e Live | Concluída; 39 testes, CI e deploy aprovados |
| Fase 4 | 20% | Conhecimento e treinamento | Concluída; 46 testes, CI e deploy aprovados |
| Fase 5 | 20% | Perfil e finalização | Não iniciada |

**Progresso aprovado: 80% (Fases 1 a 4 concluídas). O CI e o deploy do GitHub Pages passaram na execução [49521958467](https://github.com/Z4kx-dev/K-Chess/actions/runs/49521958467), no commit `8cad9b3e268cebb28c20ad381085a96755d3c0d6`. A URL pública final ainda não foi verificada separadamente.**

## Fase 1 | Fundação e núcleo de xadrez | 20%

- [x] Inicializar Vite, React e TypeScript strict.
- [x] Configurar Tailwind, lint e scripts de qualidade.
- [x] Configurar base path e deploy para GitHub Pages.
- [x] Implementar layout responsivo e identidade visual K-Chess.
- [x] Implementar tabuleiro, orientação e interação por clique/toque e drag-and-drop.
- [x] Integrar chess.js e validar lances legais.
- [x] Histórico SAN, promoção e estados de partida.
- [x] Histórico preservado durante lances consecutivos e desfazer.
- [x] Importar/exportar FEN e PGN.
- [x] Preferências locais de coordenadas e temas aplicados ao tabuleiro.
- [x] Testes unitários para regras, conversões e casos especiais.
- [x] CI para typecheck, lint, testes e build.

**Critério final de aceite:** CI verde e publicação do build Vite em GitHub Pages. A validação automatizada confirma compilação, tipagem, lint, testes e geração do artefato.

## Fase 2 | Stockfish e jogo contra IA | 20%

- [x] Fixar o código-fonte oficial Stockfish dev-20261213-84eda064 (commit 84eda064146c63fa3b75464ad423d6bffce4d659) e compilar WASM SIMD reproduzível em CI, com rede NNUE e licenças.
- [x] Implementar Worker módulo, carregamento validado do NNUE, isolamento COOP/COEP via Service Worker e protocolo UCI com timeouts, cancelamento e descarte seguro.
- [x] Configurações de força (Skill 0-20, Elo limitado), Hash, Threads adaptadas ao dispositivo, MultiPV (1-5) e orçamento por profundidade ou tempo.
- [x] Engine Lab para análise de posição e partida completa contra IA, com bloqueio dos lances fora do turno humano.
- [x] Perfis Casual, Treinamento, Competitivo, Análise profunda e Personalizado; testes de parsing, ciclo de vida do Worker, mensagens inesperadas, cancelamento, limites e smoke test real do UCI com bestmove.

## Fase 3 | Análise e Live | 20%
- [x] Análise local de FEN e PGN com Stockfish WASM, profundidade configurável, progresso e cancelamento.
- [x] Reconstrução de posições a partir do PGN, preservando FEN inicial personalizado e validando entradas.
- [x] Avaliação em perspectiva das brancas, linhas MultiPV, gráfico de vantagem por meio-lance e tratamento de avaliações de mate.
- [x] Classificação heurística explicável por perda de avaliação: melhor lance, excelente, bom, imprecisão, erro e blunder.
- [x] Cancelamento que resolve a operação pendente e encerra o Worker sem deixar a análise presa.
- [x] Live Chess somente leitura via embed oficial da Lichess TV, com seleção de canal/tema, atualização e link externo; sem autenticação nem envio de lances.
- [x] Testes de regressão para MultiPV, cancelamento, mate, PGN/FEN, limites de entrada e comportamento do iframe.
- [x] Validar integração oficial: Lichess documenta iframe de TV, canais e temas; chamadas diretas à API não são necessárias para este embed.

## Fase 4 | Conhecimento e treinamento | 20%
- [ ] Enciclopédia de aberturas e ECO.
- [ ] Variantes e repertórios locais.
- [ ] Puzzles, Puzzle Rush e rating interno identificado como próprio.
- [ ] Academia teórica/prática e progresso local.

## Fase 5 | Perfil e finalização | 20%
- [ ] Perfil, estatísticas e histórico.
- [ ] Backup/restauração e exportação.
- [ ] Acessibilidade, otimização e regressão completa.
- [ ] Revisão de licenças, privacidade e deploy estável.

## Medição
Cada tarefa recebe peso interno proporcional ao esforço e risco. Pesos de cada fase somam 20%. Só concluir tarefa após critérios de aceite. Mudanças de escopo exigem redistribuição prévia. Teste visual manual não bloqueia avanço quando validação automatizada suficiente está disponível.
