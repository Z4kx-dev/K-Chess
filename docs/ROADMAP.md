# K-Chess | Roadmap e controle de progresso

## Regra de progresso

A Fase 0 é preparação e fica fora da porcentagem de desenvolvimento. As Fases 1 a 5 têm peso fixo de 20% cada. Total: 100%.

| Fase | Peso | Escopo | Estado |
|---|---:|---|---|
| Fase 0 | Fora do cálculo | Fundamentação, arquitetura, documentação e preparação | Concluída |
| Fase 1 | 20% | Fundação e núcleo de xadrez | Não iniciada |
| Fase 2 | 20% | Stockfish e jogo contra IA | Não iniciada |
| Fase 3 | 20% | Análise e Live | Não iniciada |
| Fase 4 | 20% | Conhecimento e treinamento | Não iniciada |
| Fase 5 | 20% | Perfil e finalização | Não iniciada |

**Progresso de implementação do produto: 0% de 100%.** A conclusão da Fase 0 não deve ser confundida com funcionalidades prontas.

## Fase 1 | Fundação e núcleo de xadrez | 20%

- [ ] Inicializar Vite, React e TypeScript strict.
- [ ] Configurar Tailwind, lint, format e scripts.
- [ ] Configurar base path e roteamento para GitHub Pages.
- [ ] Implementar layout responsivo e design tokens.
- [ ] Implementar tabuleiro, peças, orientação e interação.
- [ ] Integrar chess.js e validar lances legais.
- [ ] Histórico SAN, promoção e estados de partida.
- [ ] Importar/exportar FEN e PGN.
- [ ] Preferências locais e persistência inicial.
- [ ] Testes unitários, integração, E2E e build.

**Aceite:** aplicação compilável e publicada; usuário consegue jogar uma partida local válida, navegar no histórico e importar/exportar FEN/PGN sem perda essencial.

## Fase 2 | Stockfish e jogo contra IA | 20%

- [ ] Selecionar build fixa Stockfish 20dev.
- [ ] Verificar licença, avisos e fonte correspondente.
- [ ] Implementar Worker e protocolo UCI.
- [ ] Implementar configurações de força e orçamento.
- [ ] Criar Engine Lab.
- [ ] Integrar partida contra IA.
- [ ] Implementar perfis de engine.
- [ ] Relatórios básicos e controles de análise.
- [ ] Testar performance e cancelamento em mobile.

**Aceite:** engine inicia localmente, responde a posições, pode ser configurada e joga partidas completas sem bloquear a interface.

## Fase 3 | Análise e Live | 20%

- [ ] Análise de posição e partida.
- [ ] MultiPV, avaliação e gráfico.
- [ ] Classificação explicável de lances.
- [ ] Análise de PGN/FEN importados.
- [ ] Validar endpoints oficiais e limites de cada provedor.
- [ ] Implementar provedores públicos aprovados.
- [ ] Visualizador de partidas somente leitura.
- [ ] Estados de conexão, atraso, rate limit e erro.

**Aceite:** análises locais funcionam e partidas públicas compatíveis podem ser acompanhadas sem enviar lances ou oferecer assistência competitiva.

## Fase 4 | Conhecimento e treinamento | 20%

- [ ] Enciclopédia de aberturas e códigos ECO.
- [ ] Navegação por variantes.
- [ ] Repertórios locais.
- [ ] Biblioteca de puzzles.
- [ ] Rating interno de puzzles, claramente identificado como próprio.
- [ ] Puzzle Rush.
- [ ] Academia com aulas teóricas e práticas.
- [ ] Progresso e revisão espaçada local.

**Aceite:** usuário consegue estudar aberturas, manter repertório, resolver puzzles e acompanhar progresso persistido localmente.

## Fase 5 | Perfil e finalização | 20%

- [ ] Perfil local e estatísticas.
- [ ] Histórico de partidas e filtros.
- [ ] Backup, restauração e exportação.
- [ ] Preferências completas.
- [ ] Acessibilidade e navegação por teclado.
- [ ] Otimização mobile e memória.
- [ ] Testes de regressão completos.
- [ ] Revisão de licenças, atribuições e privacidade.
- [ ] Deploy estável e documentação de operação.

**Aceite:** experiência estável em celular e desktop, dados exportáveis, regressões críticas cobertas e publicação documentada.

## Como medir tarefas

- Cada tarefa recebe peso interno proporcional ao esforço e risco.
- Os pesos internos de cada fase devem somar exatamente 20%.
- Uma tarefa só conta como concluída quando seus critérios de aceite passam.
- Trabalho parcialmente pronto não recebe 100% por conveniência.
- Mudanças de escopo exigem redistribuição dos pesos antes de começar.
- A Fase 5 não é depósito de funcionalidades esquecidas.
- Teste visual manual não deve bloquear avanço quando há validação automatizada suficiente; correções podem ser registradas e tratadas no ciclo seguinte.

## Registro de mudanças

Toda mudança de arquitetura relevante deve ser registrada em `docs/decisoes/` como ADR numerada, com contexto, decisão, alternativas e consequências.
