# Korczak Chess | Roadmap e controle de progresso

## Regra oficial de distribuição

O inventário quantitativo completo está em [PLANO-ESFORCO.md](PLANO-ESFORCO.md). Ele foi registrado antes da execução da Fase 1 e distribui 100 PE em cinco blocos rigorosamente iguais de 20 PE.

A Fase 0 é preparação e não entra no cálculo dos 100%. As Fases 1 a 5 têm peso fixo de 20% cada. Cada fase mantém seu próprio inventário de tarefas e pesos internos, registrado antes da execução. Mudanças de escopo exigem redistribuição documentada antes de começar.

| Fase | Peso | Escopo | Estado auditado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação e preparação | Concluída documentalmente; ADR Vite/Next.js e política de lockfile registradas |
| Fase 1 | 20% | Fundação e núcleo de xadrez | **Concluída: 20/20 PE aceitos; CI e deploy aprovados** |
| Fase 2 | 20% | Stockfish e jogo contra IA | **Concluída: 20/20 PE aceitos; CI e deploy aprovados** |
| Fase 3 | 20% | Análise profissional e Live Chess | **Concluída: 20/20 PE aceitos; CI e deploy aprovados** |
| Fase 4 | 20% | Academia e conhecimento enxadrístico | **Concluída: 20/20 PE aceitos; árvore, testes, CI e deploy aprovados** |
| Fase 5 | 20% | Conta, estatísticas e finalização | **Em implementação: perfil local, histórico, estatísticas básicas e backup; autenticação remota/sincronização pendentes** |

**Progresso formal aceito: 80% (Fases 1, 2, 3 e 4: 20/20 PE cada).** A Fase 5 está em implementação, com 0/20 PE formalmente aceitos até a validação integral. Nenhum peso foi transferido entre fases.

## Fase 0 | Fundamentação

- [x] Visão, escopo e exclusões.
- [x] Idioma, plataformas e experiência inicial.
- [x] Identidade visual e módulos.
- [x] Arquitetura local-first e hospedagem estática.
- [x] Decisão formal de stack e exceção ao requisito Next.js.
- [x] Contratos entre módulos.
- [x] Estratégia de persistência e limites reais.
- [x] Segurança, privacidade e licenças.
- [x] Estrutura do repositório.
- [x] Estratégia de testes e CI/CD.
- [x] Roadmap e regra de distribuição de esforço.
- [ ] Gerar e versionar package-lock.json antes da próxima alteração de dependências.

A Fase 0 está concluída como fundamentação. O item do lockfile é uma condição operacional para instalação reproduzível e deve ser resolvido antes de alterar dependências; não é declarado como já entregue.

## Fase 1 | Fundação e núcleo de xadrez | 20%

Relatório de aceite: [FASE-1.md](FASE-1.md). Orçamento detalhado: [PLANO-ESFORCO.md](PLANO-ESFORCO.md).

Implementação desta rodada:
- [x] Navegação por áreas e âncoras funcionais para Jogo, Engine Lab, Análise, Live e Academia.
- [x] Marca vetorial e identidade visual.
- [x] Tabuleiro 8×8, seleção, lances legais, toque/clique e drag-and-drop.
- [x] Dois conjuntos visuais de peças, temas, animação e movimento reduzido.
- [x] Promoção explícita de peça por clique e drag-and-drop.
- [x] Regras Standard, estado da partida, histórico SAN, FEN/PGN.
- [x] Preferências locais e interface responsiva.
- [x] Testes ampliados de domínio e interação.

Aceite final:
- [x] CI verde: TypeScript strict, ESLint, 60 testes em 11 arquivos, Stockfish UCI smoke test e build.
- [x] Artefato GitHub Pages enviado e deploy concluído.
- [x] Relatório de aceite sincronizado: 20/20 PE.
- [x] Nenhuma pendência da Fase 1 empurrada para a Fase 5.

Workflow validado: [49526036718](https://github.com/Z4kx-dev/K-Chess/actions/runs/49526036718).

## Fase 2 | Stockfish e jogo contra IA | 20%

Relatório de aceite: [FASE-2.md](FASE-2.md). Detalhes técnicos: [ENGINE.md](ENGINE.md).

- [x] F2.01 Stockfish 20dev oficial, commit, licença e NNUE rastreáveis.
- [x] F2.02 WASM SIMD/pthreads, carregamento e falhas de isolamento documentadas.
- [x] F2.03 Worker dedicado, ciclo de vida, erros e cancelamento.
- [x] F2.04 Protocolo UCI completo, incluindo bestmove e stop.
- [x] F2.05 Skill Level 0–20.
- [x] F2.06 Referências de rating Chess.com Rapid, Lichess Rapid e FIDE, com limites e ressalvas.
- [x] F2.07 Orçamento por profundidade/tempo, Hash, Threads e MultiPV.
- [x] F2.08 Engine Lab com configurações persistidas.
- [x] F2.09 Partidas com escolha de cor, controle de turnos, término e reinício.
- [x] F2.10 Relatório pós-partida com avaliação de posições, categorias e métricas explicadas.

Aceite: **20/20 PE**. Workflow [49527807750](https://github.com/Z4kx-dev/K-Chess/actions/runs/49527807750), 75 testes em 14 arquivos, Stockfish UCI smoke test, build e deploy aprovados.

## Fase 3 | Análise profissional e Live Chess | 20%

Relatório: [FASE-3.md](FASE-3.md). Orçamento fixo: 20 PE.

- [x] F3.01 Análise FEN/PGN, reconstrução, fila, cancelamento e navegação.
- [x] F3.02 MultiPV 1–5 e variantes SAN/FEN navegáveis.
- [x] F3.03 Centipawns, mate e perspectiva.
- [x] F3.04 Classificação heurística dos lances.
- [x] F3.05 Gráfico de avaliação selecionável.
- [x] F3.06 Chess.com Published-Data API e inspeção PGN.
- [x] F3.07 Lichess API e inspeção PGN.
- [x] F3.08 Lichess TV, feed NDJSON e reconexão com rate limit.
- [x] F3.09 Espectador somente leitura.
- [x] F3.10 Engine Live Stockfish e histórico de até 200 posições.

**Aceite:** 20/20 PE. CI e deploy aprovados no workflow [49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205). Limitações de disponibilidade e cache dos provedores permanecem documentadas.

## Fase 4 | Academia e conhecimento enxadrístico | 20%

Relatório: [FASE-4.md](FASE-4.md). Orçamento fixo: 20 PE.

- [x] F4.01 Enciclopédia curada com 22 aberturas e ECO.
- [x] F4.02 Árvore visual interativa com ramificações e detecção de transposições.
- [x] F4.03 Repertório por cor, notas e persistência local.
- [x] F4.04 13 linhas de estudo reproduzíveis e navegação SAN/FEN.
- [x] F4.05 Puzzles Lichess, validação e fallback offline.
- [x] F4.06 Oito categorias táticas, explicações e filtro.
- [x] F4.07 Rating interno com limites e estatísticas.
- [x] F4.08 Puzzle Rush de três minutos, recordes e encerramento seguro.
- [x] F4.09 Oito aulas com questionários e explicações.
- [x] F4.10 Progresso por competência e persistência versionada.

**Aceite:** 20/20 PE. Árvore, integração, testes, CI e deploy aprovados no workflow [49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205).

## Fase 5 | Conta, estatísticas e finalização | 20%

- [ ] Cadastro, login e perfil.
- [ ] Persistência definitiva em banco de dados.
- [ ] Estatísticas, evolução e histórico.
- [ ] Integrações e sincronização quando disponíveis.
- [ ] Segurança, privacidade, acessibilidade e otimização.
- [ ] Regressão completa, licenças e publicação estável.

## Estratégia de qualidade

A estratégia detalhada está em [TEST-STRATEGY.md](TEST-STRATEGY.md). Testes unitários, componentes, integração, smoke test da engine e E2E automatizados são a base de aceite. Revisão visual manual não bloqueia avanço quando há validação automatizada adequada.

## Validação conjunta das Fases 3 e 4

- Workflow: [49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205)
- Commit: `02bbeeffa15b78d54804a884acf902dc584193da`.
- 96 testes aprovados em 19 arquivos.
- TypeScript strict, ESLint, Stockfish 20dev UCI smoke test e build de produção aprovados.
- Artefato GitHub Pages enviado: 97.234.067 bytes.
- Jobs quality e deploy concluídos com sucesso.
