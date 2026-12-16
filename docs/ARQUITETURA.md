# Arquitetura técnica do K-Chess

## 1. Princípios

1. Local-first: recursos essenciais funcionam sem conta ou backend.
2. Static-hosting compatible: deploy composto por HTML, CSS, JS, WASM e assets.
3. Separação de responsabilidades: interface, domínio de xadrez, engine, persistência e provedores externos isolados.
4. Progressive enhancement: indisponibilidade de Live ou engine não derruba o restante.
5. Testabilidade: lógica de domínio sem dependência de componentes visuais.
6. Segurança por padrão: nenhum segredo no cliente e dados importados tratados como entrada não confiável.

## 2. Stack e decisão arquitetural

Stack em uso: Vite, React, TypeScript strict, Tailwind CSS v4, chess.js, Stockfish WASM, Vitest, Testing Library, ESLint e GitHub Actions.

O produto usa GitHub Pages e gera uma SPA estática. A manutenção de Vite, em vez do Next.js citado no requisito inicial, foi registrada como exceção deliberada na [ADR 0002](decisoes/0002-stack-frontend.md). Não há servidor Next.js nem runtime Node em produção. Next.js também permite exportação estática, mas recursos server-only não estariam disponíveis no Pages.

## 3. Visão em camadas

```text
React UI
  |
Feature modules (Play, Analysis, Live, Openings, Puzzles, Academy)
  |
Application services / typed contracts
  |---------------------|----------------------|
Chess domain          Engine adapter         External providers
(chess.js)             (UCI Worker)           (Lichess / validated)
  |
Repository interfaces
  |----------------------------|
localStorage                IndexedDB
(preferences, small data)   (larger collections, staged)
```

### UI
Renderização, acessibilidade, navegação, interação e feedback. Não implementa regras de xadrez nem protocolo UCI.

### Domínio
Encapsula chess.js, posição, histórico, SAN, FEN, PGN e validações. A interface consome contratos estáveis.

### Engine adapter
Gerencia Worker, handshake UCI, opções, fila, cancelamento e parsing. O restante do app não conhece mensagens brutas.

### Serviços externos
Cada provedor possui adaptador, normalização, cache, rate limit e tratamento de falhas. Live nunca envia lances ou comandos.

### Persistência
Repositórios isolam os mecanismos de armazenamento. A implementação usa localStorage para preferências e parte do progresso, e IndexedDB para os dados do perfil/histórico da Fase 5, com fallback e backup JSON. O armazenamento permanece local ao navegador. Conta autenticada e sincronização remota exigem um backend/provedor de identidade ainda não configurado.

## 4. Contratos

Os contratos normativos estão em [CONTRATOS.md](CONTRATOS.md): ChessPosition, GameRecord, EngineConfig, EngineLine, AnalysisResult, OpeningEntry, PuzzleRecord, LiveGameSnapshot e AppError.

Mudanças incompatíveis exigem versão nova e testes. Adaptadores convertem formatos externos para os tipos internos.

## 5. Fluxo Stockfish

1. UI solicita análise ou lance.
2. Serviço de aplicação envia pedido ao Engine adapter.
3. Adapter inicializa Worker e realiza handshake UCI.
4. Adapter configura opções suportadas e envia posição/lances.
5. Engine produz info/bestmove.
6. Adapter converte respostas em eventos tipados.
7. UI recebe resultado sem bloquear o thread principal.
8. Cancelamento interrompe a busca e libera recursos.

## 6. Persistência e migração

- localStorage: preferências pequenas e dados leves já utilizados.
- IndexedDB: biblioteca de partidas, análises e coleções maiores quando implementadas.
- Repositórios isolam o backend de armazenamento.
- Schema versionado, migrações e recuperação/exportação.
- Tratar indisponibilidade, quota e dados inválidos.
- Não presumir que o armazenamento do navegador é permanente.

## 7. GitHub Pages e caminhos

Build SPA estático, compatível com subpath `/K-Chess/`. Assets e engine Worker/WASM devem usar caminhos compatíveis com o base path. Rotas não podem depender de rewrites de servidor inexistentes no Pages.

## 8. Qualidade

A [estratégia de testes](TEST-STRATEGY.md) define a pirâmide unitária, componentes, integração, smoke da engine e E2E Playwright. O CI valida TypeScript, lint, testes, engine e build antes do deploy.

## 9. Segurança e licenças

Nenhum segredo no frontend. Importações são validadas. Provedores externos são read-only e respeitam termos/limites. Stockfish e dependências preservam licenças e atribuições. O inventário está em [DEPENDENCIAS-E-LICENCAS.md](DEPENDENCIAS-E-LICENCAS.md).

## 10. Decisões registradas

- [ADR 0001: hospedagem estática e local-first](decisoes/0001-hospedagem-estatica.md)
- [ADR 0002: stack de frontend](decisoes/0002-stack-frontend.md)

Decisões abertas de produto ou integração devem virar ADR antes de alterar arquitetura.
