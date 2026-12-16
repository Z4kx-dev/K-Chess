# Plano global de esforço | Korczak Chess

**Baseline aprovado antes da execução da Fase 1.**  
**Unidade:** ponto de esforço (PE). 1 PE representa 1% do esforço total estimado de implementação.  
**Regra imutável:** cada fase de implementação recebe exatamente 20 PE. A Fase 0 é preparação e não participa da soma.

## Distribuição global

| Fase | PE | Percentual do total |
|---|---:|---:|
| Fase 1 | 20 | 20% |
| Fase 2 | 20 | 20% |
| Fase 3 | 20 | 20% |
| Fase 4 | 20 | 20% |
| Fase 5 | 20 | 20% |
| **Total** | **100** | **100%** |

## Inventário estimado por fase

### Fase 1 | Fundação e núcleo de xadrez | 20 PE

| ID | Pacote de trabalho | Critério de conclusão | PE |
|---|---|---|---:|
| F1.01 | Layout principal e navegação | Estrutura coerente, navegação entre áreas e âncoras funcionais | 2.0 |
| F1.02 | Identidade e componentes | Marca, tokens, botões, painéis, estados e consistência visual | 1.5 |
| F1.03 | Tabuleiro interativo | Grade 8×8, seleção, lances legais, toque e drag-and-drop | 3.0 |
| F1.04 | Peças e animações | Dois conjuntos visuais, destaque de lance e movimento acessível | 1.5 |
| F1.05 | Regras e validação | Lances legais/ilegais, roque, en passant, promoção e validação de posição | 3.0 |
| F1.06 | Estado da partida | Xeque, mate, afogamento, empates e encerramento | 2.0 |
| F1.07 | Histórico e formatos | SAN, importação/exportação PGN e FEN | 1.5 |
| F1.08 | Responsividade e acessibilidade | Celular/desktop, teclado, foco e movimento reduzido | 1.5 |
| F1.09 | Configurações | Tema, peças, coordenadas e persistência local | 1.0 |
| F1.10 | Testes e aceite | Testes de domínio e interface, relatório e CI verde | 3.0 |
| | **Total Fase 1** | | **20.0** |

### Fase 2 | Stockfish e jogo contra IA | 20 PE

| ID | Pacote de trabalho | Critério de conclusão | PE |
|---|---|---|---:|
| F2.01 | Stockfish 20dev e proveniência | Commit, licença, NNUE e build rastreáveis | 2.0 |
| F2.02 | WASM e carregamento | Binários compatíveis, carregamento e fallback documentados | 2.0 |
| F2.03 | Worker e isolamento | Engine não bloqueia UI; ciclo de vida e erros controlados | 2.0 |
| F2.04 | Protocolo UCI | Handshake, opções, posição, busca, bestmove e stop | 2.5 |
| F2.05 | Dificuldade 0–20 | Níveis reproduzíveis e limites corretos | 1.5 |
| F2.06 | Elo e perfis | Elo limitado e perfis de referência identificados por plataforma | 1.5 |
| F2.07 | Orçamento de cálculo | Tempo, profundidade, Hash, Threads e MultiPV respeitados | 2.0 |
| F2.08 | Engine Lab | Controles avançados integrados e persistidos | 1.5 |
| F2.09 | Partidas contra IA | Fluxo completo, cores, turnos, término e reinício | 3.0 |
| F2.10 | Relatórios pós-partida | Resumo, precisão/erros e métricas explicadas | 2.0 |
| | **Total Fase 2** | | **20.0** |

### Fase 3 | Análise profissional e Live Chess | 20 PE

| ID | Pacote de trabalho | Critério de conclusão | PE |
|---|---|---|---:|
| F3.01 | Análise de posições/partidas | FEN/PGN, fila, cancelamento e navegação | 2.5 |
| F3.02 | MultiPV e variantes | Linhas alternativas navegáveis | 2.0 |
| F3.03 | Avaliação | Centipawns, mate, perspectiva e conversão corretas | 1.5 |
| F3.04 | Classificação de lances | Categorias justificadas e testadas | 2.0 |
| F3.05 | Gráfico | Evolução por lance, seleção e estados vazios | 1.5 |
| F3.06 | Chess.com | Integração suportada por dados/fontes oficiais disponíveis | 2.0 |
| F3.07 | Lichess | Integração de dados e tratamento de limites | 2.0 |
| F3.08 | Live e atualização | Atualização robusta, latência e reconexão | 2.0 |
| F3.09 | Espectador read-only | Sem ações que alterem partidas externas | 1.5 |
| F3.10 | Engine Live e histórico | Análise simultânea segura e navegação sincronizada | 3.0 |
| | **Total Fase 3** | | **20.0** |

### Fase 4 | Academia e conhecimento enxadrístico | 20 PE

| ID | Pacote de trabalho | Critério de conclusão | PE |
|---|---|---|---:|
| F4.01 | Enciclopédia e ECO | Catálogo curado, classificações e fontes | 2.0 |
| F4.02 | Árvore de variantes | Árvore navegável, ramificações e transposições tratadas | 2.5 |
| F4.03 | Repertórios | Organização por cor, estilo, notas e persistência | 2.0 |
| F4.04 | Estudos e reprodução | Linhas reproduzíveis e controles de navegação | 2.0 |
| F4.05 | Banco de puzzles | Fonte, validação, fallback e qualidade dos exercícios | 2.0 |
| F4.06 | Táticas temáticas | Categorias, filtros e explicações | 1.5 |
| F4.07 | Rating de puzzles | Atualização, histórico e regras transparentes | 1.5 |
| F4.08 | Puzzle Rush | Cronômetro, sequência, pontuação e recordes | 2.0 |
| F4.09 | Academia | Aulas, trilhas, explicações e avaliações | 2.5 |
| F4.10 | Competências e progresso | Métricas individuais, persistência e testes | 2.0 |
| | **Total Fase 4** | | **20.0** |

### Fase 5 | Conta, estatísticas e finalização | 20 PE

| ID | Pacote de trabalho | Critério de conclusão | PE |
|---|---|---|---:|
| F5.01 | Cadastro e login | Fluxos seguros, recuperação e sessão | 2.0 |
| F5.02 | Perfil | Perfil editável e privacidade | 1.0 |
| F5.03 | Banco definitivo | Schema, migrações, backup e restauração | 2.5 |
| F5.04 | Estatísticas | Métricas consistentes e evolução | 2.0 |
| F5.05 | Histórico de partidas | Salvar, consultar, filtrar e exportar | 2.0 |
| F5.06 | Integrações externas | Vinculação/revogação e limites de provedores | 1.5 |
| F5.07 | Sincronização | Preferências e progresso entre dispositivos | 2.0 |
| F5.08 | Segurança e privacidade | Threat model, validação, consentimento e controles | 2.0 |
| F5.09 | Performance e mobile | Core Web Vitals, bundle e experiência móvel | 1.5 |
| F5.10 | Regressão, integração e deploy | Testes finais, observabilidade e publicação | 3.5 |
| | **Total Fase 5** | | **20.0** |

## Regras de governança

1. Este inventário foi registrado antes da execução da Fase 1.
2. Cada pacote recebe aceite verificável antes de ser marcado como concluído.
3. Não se pode mover trabalho entre fases sem registrar a justificativa, os PE de origem/destino e a redistribuição que mantém cada fase em 20 PE.
4. Descoberta de tarefa omitida exige replanejamento explícito antes da execução. Não se adiciona esforço escondido.
5. A conclusão de uma fase exige 20/20 PE aceitos, não apenas código presente.
6. Tarefas posteriores podem ser iniciadas em paralelo somente se não alterarem o orçamento aprovado nem dependerem de critérios ainda não aceitos.
7. O peso mede esforço estimado, não quantidade de telas, commits, linhas de código ou tempo de calendário.

## Registro de alterações

| Versão | Data | Alteração |
|---|---|---|
| 1.0 | 2026-12-15 | Baseline global de 100 PE, 20 PE por fase, registrado antes da Fase 1 |
| 1.1 | 2026-12-15 | Aceite da Fase 2: 20/20 PE, sem alterar pesos ou escopo global |
| 1.2 | 2026-12-15 | Registro de execução da Fase 3, mantendo os 20 PE aprovados |
| 1.3 | 2026-12-15 | Aceite da Fase 3: 20/20 PE após CI, testes e deploy |
| 1.4 | 2026-12-15 | Aceite da Fase 4: 20/20 PE após integração da árvore, testes e deploy |

## Registro de aceite da Fase 2

| Pacote | PE aceitos | Evidência |
|---|---:|---|
| F2.01 Stockfish 20dev e proveniência | 2.0/2.0 | Commit oficial, tag, build e NNUE verificadas no CI |
| F2.02 WASM e carregamento | 2.0/2.0 | Build WASM, inicialização e tratamento de isolamento/NNUE |
| F2.03 Worker e isolamento | 2.0/2.0 | Worker dedicado, descarte, falhas e cancelamento testados |
| F2.04 Protocolo UCI | 2.5/2.5 | Handshake, opções, posição, go, bestmove e stop |
| F2.05 Dificuldade 0–20 | 1.5/1.5 | Skill Level e limites validados |
| F2.06 Elo e perfis | 1.5/1.5 | Referências Chess.com Rapid, Lichess Rapid e FIDE |
| F2.07 Orçamento de cálculo | 2.0/2.0 | Tempo, profundidade, Hash, Threads e MultiPV |
| F2.08 Engine Lab | 1.5/1.5 | Controles avançados e persistência local |
| F2.09 Partidas contra IA | 3.0/3.0 | Cores, turnos, estado final e reinício |
| F2.10 Relatórios pós-partida | 2.0/2.0 | Análise de PGN, resumo por cor e métricas explicadas |
| **Total** | **20.0/20.0** | [Workflow 49527807750](https://github.com/Z4kx-dev/K-Chess/actions/runs/49527807750), CI e deploy aprovados |

Os pesos aprovados antes da execução foram mantidos. Os perfis de rating e o índice do relatório são heurísticas internas com limitações explicitadas em [FASE-2.md](FASE-2.md); não são ratings nem métricas oficiais de provedores.



## Registro de aceite da Fase 3

| Pacote | PE aceitos | Evidência |
|---|---:|---|
| F3.01 Análise FEN/PGN | 2.5/2.5 | Reconstrução, validação, cancelamento e navegação |
| F3.02 MultiPV e variantes | 2.0/2.0 | Linhas alternativas e reprodução SAN/FEN |
| F3.03 Avaliação | 1.5/1.5 | Centipawns, mate e perspectiva |
| F3.04 Classificação | 2.0/2.0 | Categorias heurísticas e testes |
| F3.05 Gráfico | 1.5/1.5 | Gráfico selecionável por clique/teclado |
| F3.06 Chess.com | 2.0/2.0 | Dados públicos e PGN |
| F3.07 Lichess | 2.0/2.0 | Partidas públicas, PGN e rate limit |
| F3.08 Live | 2.0/2.0 | Lichess TV, NDJSON e reconexão |
| F3.09 Espectador | 1.5/1.5 | Modo read-only |
| F3.10 Engine Live | 3.0/3.0 | Stockfish, feed e histórico de posições |
| **Total** | **20.0/20.0** | [Workflow 49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205) |

## Registro de aceite da Fase 4

| Pacote | PE aceitos | Evidência |
|---|---:|---|
| F4.01 Enciclopédia e ECO | 2.0/2.0 | 22 aberturas, ECO e SAN validados |
| F4.02 Árvore de variantes | 2.5/2.5 | Árvore interativa, ramificações e transposições |
| F4.03 Repertórios | 2.0/2.0 | Cor, notas, remoção e persistência |
| F4.04 Estudos | 2.0/2.0 | 13 linhas e reprodução navegável |
| F4.05 Puzzles | 2.0/2.0 | API, validação, fallback e rate limit |
| F4.06 Táticas | 1.5/1.5 | Oito categorias, filtro e explicações |
| F4.07 Rating | 1.5/1.5 | Rating interno, limites e estatísticas |
| F4.08 Puzzle Rush | 2.0/2.0 | Três minutos, pontuação e recorde |
| F4.09 Academia | 2.5/2.5 | Oito aulas, questionários e explicações |
| F4.10 Competências e progresso | 2.0/2.0 | Indicadores, persistência e recuperação |
| **Total** | **20.0/20.0** | [Workflow 49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205) |

**Progresso formal aceito: 80/100 PE.** Fases 1 a 4 aceitas com 20/20 PE cada. Fase 5 permanece com 20 PE reservados. A execução conjunta concluiu 96/96 testes em 19 arquivos, TypeScript strict, ESLint, Stockfish UCI smoke test, build de produção e deploy GitHub Pages. Nenhum peso foi movido entre fases.


## Registro de implementação parcial da Fase 5

A branch `phase-5-account-statistics-finalization` adiciona perfil local, IndexedDB com fallback, backup/restore validado, histórico de partidas encerradas e estatísticas básicas. O registro é de implementação, não de aceite de esforço: nenhum PE da Fase 5 é declarado aceito até CI, regressão e todos os critérios do inventário estarem concluídos. Cadastro/login remoto, banco multiusuário e sincronização dependem de infraestrutura de backend/identidade ainda não configurada. Consulte [FASE-5.md](FASE-5.md).
