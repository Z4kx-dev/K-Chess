# Korczak Chess | Roadmap e controle de progresso

## Regra de progresso
A Fase 0 é preparação e fica fora da porcentagem de implementação. As Fases 1 a 5 têm peso fixo de 20% cada.

| Fase | Peso | Escopo | Estado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação e preparação | Concluída |
| Fase 1 | 20% | Fundação e núcleo de xadrez | Implementação concluída; CI e deploy em validação |
| Fase 2 | 20% | Stockfish e jogo contra IA | Parcial; não aprovada |
| Fase 3 | 20% | Análise e Live | Não iniciada |
| Fase 4 | 20% | Conhecimento e treinamento | Não iniciada |
| Fase 5 | 20% | Perfil e finalização | Não iniciada |

**Progresso aprovado: 0% de 100% até a confirmação do deploy da Fase 1.**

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

**Critério final de aceite:** CI verde e publicação do build Vite em GitHub Pages. A validação automatizada deve confirmar compilação, tipagem, lint, testes e geração do artefato. O estado final da fase será atualizado após o resultado do Actions.

## Fase 2 | Stockfish e jogo contra IA | 20%
- [ ] Selecionar build fixa Stockfish 20dev e cumprir GPLv3. (O código atual usa Stockfish.js 19.0.2, portanto não atende ao requisito.)
- [ ] Implementar Worker e protocolo UCI.
- [ ] Configurações de força e orçamento de cálculo.
- [ ] Engine Lab e partida contra IA.
- [ ] Perfis de engine e testes mobile.

## Fase 3 | Análise e Live | 20%
- [ ] Análise de posição/partida, MultiPV, avaliação e gráfico.
- [ ] Classificação explicável de lances e análise PGN/FEN.
- [ ] Validar APIs oficiais, limites e termos.
- [ ] Visualizador público somente leitura com estados de conexão.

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
