# Fase 1 | Fundação e núcleo de xadrez

**Orçamento:** 20 PE (20% do projeto).  
**Dependência:** Fase 0.  
**Escopo:** interface principal, identidade, tabuleiro, regras Standard, estado de partida, histórico, configurações e testes.

## Inventário e aceite

Os pesos são os pacotes F1.01 a F1.10 de [PLANO-ESFORCO.md](PLANO-ESFORCO.md). A fase só é aceita quando todos os 20 PE forem demonstrados.

| ID | Entrega | Peso | Aceite |
|---|---|---:|---|
| F1.01 | Layout principal e navegação | 2.0 | Navegação funcional para jogar e para os módulos existentes |
| F1.02 | Identidade e componentes | 1.5 | Marca, tokens e estados visuais consistentes |
| F1.03 | Tabuleiro interativo | 3.0 | 64 casas, seleção, lances por toque/clique e drag-and-drop |
| F1.04 | Peças e animações | 1.5 | Conjuntos clássico/moderno, animação de lance e respeito a movimento reduzido |
| F1.05 | Regras e validação | 3.0 | Lances legais/ilegais, promoção, roque, en passant e importação validada |
| F1.06 | Estado da partida | 2.0 | Xeque, mate, afogamento e empates |
| F1.07 | Histórico e formatos | 1.5 | Histórico SAN e importação/exportação FEN/PGN |
| F1.08 | Responsividade e acessibilidade | 1.5 | Layout móvel/desktop, foco visível e controles acessíveis |
| F1.09 | Configurações | 1.0 | Tema, conjunto de peças, coordenadas e persistência local |
| F1.10 | Testes e aceite | 3.0 | Testes de domínio e UI, TypeScript, lint, build e CI verdes |
| | **Total** | **20.0** | |

## Implementação entregue

- Aplicação principal React/TypeScript com identidade Korczak Chess.
- Navegação por âncoras para Jogo, Engine Lab, Análise, Live Chess e Academia.
- Tabuleiro Standard 8×8 com seleção, casas legais, destaques, clique/toque e drag-and-drop.
- Dois conjuntos tipográficos de peças e três temas de tabuleiro.
- Promoção de peão com escolha explícita de dama, torre, bispo ou cavalo, inclusive ao arrastar.
- Regras fornecidas por chess.js: movimento legal, roque, en passant, promoção, xeque, mate, afogamento e empates.
- Histórico SAN, desfazer, nova partida, importação/exportação FEN e PGN.
- Preferências locais versionadas e recuperação segura de valores inválidos.
- Layout responsivo, foco visível e respeito a `prefers-reduced-motion`.
- Testes unitários do domínio e testes de interação da interface.

## Limites conhecidos e separação de fases

- Oponentes Stockfish, controles de engine e partida contra IA pertencem à Fase 2.
- Análise de engine, gráfico e Live pertencem à Fase 3.
- Enciclopédia, estudos, puzzles e Academia pertencem à Fase 4.
- Login, sincronização e banco remoto pertencem à Fase 5.
- As áreas posteriores podem estar visíveis no produto atual por terem sido desenvolvidas antes desta revisão de pesos. Sua existência não altera o orçamento da Fase 1.

## Evidências automatizadas

A execução de CI associada à implementação deve confirmar:
1. TypeScript strict.
2. ESLint.
3. Testes Vitest de domínio e interface.
4. Smoke test Stockfish existente, sem regressão.
5. Build de produção e artefato Pages.

Revisão visual manual é complementar e não bloqueia o avanço quando os testes automatizados e critérios de acessibilidade aplicáveis passam.

## Estado de aceite

Este relatório registra o escopo e os critérios. O status final de 20/20 PE depende da execução verde do workflow no commit que contém a implementação e dos testes listados acima.
