# Korczak Chess | Roadmap e controle de progresso

## Regra oficial de distribuição

O inventário quantitativo completo está em [PLANO-ESFORCO.md](PLANO-ESFORCO.md). Ele foi registrado antes da execução da Fase 1 e distribui 100 PE em cinco blocos rigorosamente iguais de 20 PE.

A Fase 0 é preparação e não entra no cálculo dos 100%. As Fases 1 a 5 têm peso fixo de 20% cada. Cada fase mantém seu próprio inventário de tarefas e pesos internos, registrado antes da execução. Mudanças de escopo exigem redistribuição documentada antes de começar.

| Fase | Peso | Escopo | Estado auditado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação e preparação | Concluída documentalmente; ADR Vite/Next.js e política de lockfile registradas |
| Fase 1 | 20% | Fundação e núcleo de xadrez | **Concluída: 20/20 PE aceitos; CI e deploy aprovados** |
| Fase 2 | 20% | Stockfish e jogo contra IA | **Concluída: 20/20 PE aceitos; CI e deploy aprovados** |
| Fase 3 | 20% | Análise profissional e Live Chess | Implementação ampliada; aguardando CI final e aceite formal |
| Fase 4 | 20% | Academia e conhecimento enxadrístico | Funcionalidades implementadas; árvore visual de variantes e documentação precisam de revisão |
| Fase 5 | 20% | Conta, estatísticas e finalização | Não iniciada |

**Progresso formal aceito: 40% (Fase 1: 20/20 PE; Fase 2: 20/20 PE).** As implementações antigas das Fases 3 e 4 não são contabilizadas como concluídas até seus próprios critérios de aceite serem auditados. Não transferir pendências automaticamente para a Fase 5.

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

Relatório detalhado: [FASE-3.md](FASE-3.md). Orçamento fixo: 20 PE.

- [x] F3.01 Análise de FEN/PGN, reconstrução de posições, validação, fila, cancelamento e navegação.
- [x] F3.02 MultiPV 1–5, seleção de variantes e reprodução navegável SAN/FEN.
- [x] F3.03 Centipawns, mate, perspectiva e normalização de avaliação.
- [x] F3.04 Classificação heurística por perda de avaliação e testes de limites.
- [x] F3.05 Gráfico de avaliação com seleção por clique/teclado.
- [x] F3.06 Chess.com Published-Data API para arquivos públicos e PGN.
- [x] F3.07 Lichess API para partidas públicas e PGN.
- [x] F3.08 Lichess TV incorporada, feed NDJSON e reconexão com respeito a HTTP 429.
- [x] F3.09 Espectador read-only, sem autenticação ou envio de lances.
- [x] F3.10 Engine Live com Stockfish, atualização de FEN e navegação por até 200 posições.

**Estado:** implementação concluída; aceite de 20/20 PE depende da conclusão verde do workflow da revisão. Nenhum peso foi movido entre fases. Limitações de disponibilidade, cache e latência dos provedores estão registradas no relatório.

## Fase 4 | Academia e conhecimento | 20%

Implementações existentes:
- [x] Enciclopédia curada de aberturas e ECO.
- [x] Linhas SAN e função de construção de árvore.
- [x] Repertórios e notas locais.
- [x] Puzzles, fallback offline e Puzzle Rush.
- [x] Temas táticos e Academia.
- [x] Persistência versionada.
- [x] Testes automatizados e CI previamente aprovados.

Pendências:
- [ ] Conectar árvore de variantes à experiência visual/interativa do StudyExplorer.
- [ ] Harmonizar README e relatórios com o resultado atual de testes.
- [ ] Relatório de aceite e auditoria final.

## Fase 5 | Conta, estatísticas e finalização | 20%

- [ ] Cadastro, login e perfil.
- [ ] Persistência definitiva em banco de dados.
- [ ] Estatísticas, evolução e histórico.
- [ ] Integrações e sincronização quando disponíveis.
- [ ] Segurança, privacidade, acessibilidade e otimização.
- [ ] Regressão completa, licenças e publicação estável.

## Estratégia de qualidade

A estratégia detalhada está em [TEST-STRATEGY.md](TEST-STRATEGY.md). Testes unitários, componentes, integração, smoke test da engine e E2E automatizados são a base de aceite. Revisão visual manual não bloqueia avanço quando há validação automatizada adequada.

## Validação conhecida da Fase 4

- Workflow anterior: https://github.com/Z4kx-dev/K-Chess/actions/runs/49523788906
- Commit de código então validado: 5de786954573faf191316a338551610b07dbf110
- Resultado então registrado: 52/52 testes em 11 arquivos.
- TypeScript strict, ESLint, Stockfish UCI smoke test e build aprovados.
- Artefato GitHub Pages e deploy concluídos; URL pública não verificada separadamente.

Esse resultado histórico não substitui a auditoria das pendências descritas acima.
