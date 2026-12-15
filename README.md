# K-Chess

Plataforma web de xadrez com jogo offline contra Stockfish, análise de partidas, biblioteca de aberturas, puzzles e academia de treinamento.

> **Status:** Fase 0 concluída. Fase 1 ainda não iniciada.

## Visão do produto

O K-Chess será uma aplicação responsiva, prioritariamente local-first, com experiência completa em português brasileiro. O núcleo deverá funcionar sem conta e sem backend próprio, incluindo jogo contra engine, análise local e armazenamento no dispositivo.

## Documentação

- [Fundamentação da Fase 0](docs/FASE-0.md)
- [Arquitetura técnica](docs/ARQUITETURA.md)
- [Roadmap e controle de progresso](docs/ROADMAP.md)
- [ADR 0001: hospedagem estática e arquitetura local-first](docs/decisoes/0001-hospedagem-estatica.md)
- [Contribuição e fluxo de trabalho](CONTRIBUTING.md)
- [Segurança e privacidade](SECURITY.md)

## Stack definida

Vite, React, TypeScript strict, Tailwind CSS, chess.js, tabuleiro React próprio, Stockfish WASM em Web Worker, Vitest e Playwright. A publicação será feita pelo GitHub Actions no GitHub Pages.

## Desenvolvimento

A Fase 1 implementará a fundação da aplicação e o núcleo de xadrez. Os comandos, dependências e estrutura executável serão introduzidos nessa fase, seguindo a arquitetura documentada.

## Licenças

O código original do projeto deverá receber uma licença explícita antes da primeira distribuição funcional. Stockfish é GPLv3 e deverá ser distribuído em conformidade com suas obrigações próprias. Consulte a seção de licenças em [FASE-0.md](docs/FASE-0.md#licencas-e-atribuicoes).

## Publicação

O workflow em `.github/workflows/pages.yml` prepara a publicação de um site estático no GitHub Pages. A página provisória em `site/` existe apenas para validar a infraestrutura, não representa a interface final do produto.
