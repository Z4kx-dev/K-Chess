# Korczak Chess | Roadmap e controle de progresso

## Regra oficial de distribuição

A Fase 0 é preparação e não entra no cálculo. As Fases 1 a 5 têm peso fixo de 20% cada. O percentual só avança após os critérios de aceite e CI correspondente.

| Fase | Peso | Escopo | Estado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação e preparação | Concluída |
| Fase 1 | 20% | Fundação e núcleo de xadrez | Concluída |
| Fase 2 | 20% | Stockfish e jogo contra IA | Concluída |
| Fase 3 | 20% | Análise profissional e Live Chess | Concluída |
| Fase 4 | 20% | Academia e conhecimento enxadrístico | Implementação concluída; validação final em CI |
| Fase 5 | 20% | Conta, estatísticas e finalização | Não iniciada |

**Progresso aprovado antes desta validação: 60%.** Com a Fase 4 aprovada, o total passa a **80%**. A Fase 5 permanece reservada aos seus próprios entregáveis, sem absorver pendências da Fase 4.

## Fase 1 | Fundação e núcleo de xadrez | 20%

- [x] Layout responsivo, identidade visual e navegação.
- [x] Tabuleiro interativo, peças, orientação, seleção e movimentos.
- [x] Regras legais, promoção, roque, en passant, xeque, mate e empate.
- [x] Histórico SAN, importação/exportação PGN e FEN.
- [x] Preferências locais de aparência e tabuleiro.
- [x] Testes automatizados, TypeScript strict, lint e build.

## Fase 2 | Stockfish e jogo contra IA | 20%

- [x] Stockfish 20dev compilado para WASM com NNUE.
- [x] Worker e protocolo UCI com cancelamento e descarte seguro.
- [x] Dificuldade, Elo, Skill Level, Hash, Threads e MultiPV configuráveis.
- [x] Engine Lab e partidas completas contra a engine.
- [x] Smoke test real do UCI e testes automatizados.

## Fase 3 | Análise profissional e Live Chess | 20%

- [x] Análise de FEN/PGN, MultiPV e avaliação em centipawns/mate.
- [x] Classificação heurística de lances e gráfico de avaliação.
- [x] Navegação de posições e cancelamento de análise.
- [x] Live público somente leitura via embed oficial Lichess TV.
- [x] Testes de regressão para análise e Live.

## Fase 4 | Academia e conhecimento enxadrístico | 20%

- [x] Enciclopédia curada de 22 aberturas com ECO, ideias e linhas principais.
- [x] Árvore compartilhada de variantes e reprodução guiada de 13 linhas SAN.
- [x] Repertórios de brancas e pretas, com notas e persistência local.
- [x] Puzzles Lichess com validação de FEN/solução e fallback offline.
- [x] Puzzle Rush de três minutos, rating próprio, sequências e recorde.
- [x] Oito categorias temáticas de tática com descrições e acesso ao treino temático Lichess.
- [x] Academia com oito aulas, questionários e progresso por competência.
- [x] Persistência versionada e recuperação segura de dados.
- [x] Testes de linhas de estudo, árvore de variantes, taxonomia tática e armazenamento.

**Distribuição interna do esforço da Fase 4 (20 pontos percentuais):**

| Entrega | Peso |
|---|---:|
| Enciclopédia e classificação ECO | 2,5 |
| Variantes em árvore e reprodução de estudos | 4,0 |
| Repertório pessoal | 2,0 |
| Banco de puzzles e validação | 3,5 |
| Categorias temáticas de tática | 2,0 |
| Rating e Puzzle Rush | 2,0 |
| Academia e competências individuais | 3,0 |
| Persistência e recuperação | 1,0 |
| **Total da Fase 4** | **20,0** |

## Fase 5 | Conta, estatísticas e finalização | 20%

- [ ] Cadastro, login e perfil.
- [ ] Persistência definitiva em banco de dados.
- [ ] Estatísticas, evolução e histórico de partidas.
- [ ] Integrações e sincronização de contas externas quando disponíveis.
- [ ] Segurança, privacidade, acessibilidade e otimização.
- [ ] Regressão completa, revisão de licenças e publicação estável.

## Regra de medição

Cada fase de implementação mantém exatamente 20% do esforço total estimado. A distribuição interna é registrada antes de executar cada fase; mudanças de escopo exigem redistribuição documentada antes de começar. Nenhuma tarefa é transferida automaticamente para a Fase 5. Testes visuais manuais não bloqueiam avanço quando a validação automatizada é suficiente.

## Validação

- Fase 4: execução de CI vinculada ao commit de implementação registrada em docs/FASE-4.md.
- GitHub Pages: deploy do artefato será considerado concluído somente quando o job de deploy terminar com sucesso. A URL pública final precisa de verificação separada.
