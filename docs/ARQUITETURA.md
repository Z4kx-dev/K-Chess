# Arquitetura técnica do K-Chess

## 1. Princípios

1. Local-first: recursos essenciais funcionam sem conta ou backend.
2. Static-hosting compatible: deploy composto por HTML, CSS, JS, WASM e assets.
3. Separação de responsabilidades: interface, domínio de xadrez, engine, persistência e provedores externos isolados.
4. Progressive enhancement: indisponibilidade de Live ou engine não derruba o restante da aplicação.
5. Testabilidade: lógica de domínio sem dependência de componentes visuais.
6. Segurança por padrão: nenhum segredo no cliente e dados importados tratados como entrada não confiável.

## 2. Visão em camadas

```text
React UI / Routes
      |
Feature modules (Play, Analysis, Live, Openings, ...)
      |
Application services
      |--------------------|---------------------|
Chess domain          Engine adapter        External providers
(chess.js)             (UCI Worker)          (Lichess / validated)
      |
Repositories / storage adapters
      |
IndexedDB + localStorage
```

### UI

Responsável por renderização, acessibilidade, navegação, interação e feedback. Não deve implementar regras de xadrez nem protocolo UCI diretamente.

### Domínio de xadrez

Encapsula chess.js, tipos de posição, histórico, SAN, FEN, PGN e validações. A camada visual consome contratos estáveis.

### Engine adapter

Gerencia Worker, inicialização UCI, opções, fila de comandos, cancelamento e parsing de respostas. O restante do app não deve conhecer detalhes de mensagens brutas da engine.

### Serviços externos

Cada provedor possui adaptador próprio, normalização de dados, política de cache, rate limit e tratamento de falhas. Nunca enviar lances ou comandos de jogo a provedores Live.

### Persistência

Repositórios isolam IndexedDB/localStorage. Versionar schema e fornecer migrações. A UI não acessa tabelas diretamente.

## 3. Contratos conceituais

- `ChessPosition`: estado serializável da posição, incluindo FEN.
- `GameRecord`: cabeçalho PGN, lista de lances, resultado e timestamps locais.
- `AnalysisResult`: avaliação, melhor lance, linhas MultiPV, profundidade e duração.
- `EngineConfig`: skill, limite de força, Elo opcional, MultiPV, depth, movetime, threads e hash.
- `OpeningEntry`: nome, código ECO, sequência SAN/UCI, variantes e referências.
- `PuzzleRecord`: posição FEN, solução, tema, dificuldade interna e metadados.
- `UserProgress`: progresso local em aulas, puzzles e trilhas.
- `LiveGameSnapshot`: fonte, identificador externo, posição, jogadores, relógios quando disponíveis e timestamp de atualização.

Os tipos finais serão implementados e revisados na Fase 1 e fases correspondentes. Estes contratos são conceituais, não uma API pública congelada.

## 4. Fluxo Stockfish

1. UI solicita análise ou lance.
2. Serviço de aplicação envia pedido ao Engine adapter.
3. Adapter inicializa Worker e realiza handshake UCI.
4. Adapter configura opções suportadas e envia posição FEN/lances.
5. Engine produz info/bestmove.
6. Adapter converte respostas em eventos tipados.
7. UI recebe resultado sem bloquear o thread principal.
8. Cancelamento interrompe a busca e libera recursos conforme necessário.

## 5. Persistência e migração

IndexedDB guarda entidades maiores e coleções. localStorage guarda apenas preferências pequenas. Cada store tem schema versionado. Migrações devem ser transacionais quando possível e falhas devem preservar opção de exportação/recuperação. Não assumir que armazenamento do navegador é permanente.

## 6. Roteamento e GitHub Pages

A aplicação será compilada como SPA. O roteamento deverá funcionar com fallback compatível com hospedagem estática, preferencialmente rotas hash ou configuração de fallback validada no Pages. URLs devem funcionar sob o subcaminho do projeto, não apenas na raiz do domínio. Vite deverá receber base path adequado para GitHub Pages.

## 7. Estratégia de testes

- Domínio: Vitest.
- Adaptadores: mocks de Worker, IndexedDB e fetch.
- E2E: Playwright.
- Contratos: fixtures FEN/PGN e mensagens UCI.
- Falhas: offline, timeout, worker indisponível, quota excedida e API externa limitada.

## 8. Decisões ainda abertas para implementação

- Versões exatas das dependências serão fixadas na Fase 1.
- Roteamento será escolhido após validar o subpath do GitHub Pages.
- Build exato do Stockfish 20dev será selecionado e auditado na Fase 2.
- Provedor Chess.com dependerá de validação técnica e de termos na Fase 3.
- Licença do código original deverá ser decidida antes de distribuição funcional.
