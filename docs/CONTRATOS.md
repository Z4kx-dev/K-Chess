# Contratos entre módulos do K-Chess

**Versão:** 1.0  
**Estado:** contratos de integração da Fase 0.  
**Regra:** componentes de interface não acessam diretamente Worker, APIs externas ou estruturas internas de armazenamento.

## 1. Convenções

- Identificadores locais são strings UUID.
- Datas são ISO 8601 UTC.
- Posições usam FEN; lances legíveis usam SAN; partidas exportáveis usam PGN.
- Avaliações de engine são sempre relativas ao lado indicado e carregam a profundidade.
- Campos externos opcionais permanecem opcionais. Não inventar relógios, ratings ou metadados ausentes.
- Erros são objetos tipados e não mensagens brutas de provedores.

## 2. Contratos de domínio

### ChessPosition
```ts
type ChessPosition = {
  fen: string;
  turn: "w" | "b";
  halfmoveClock: number;
  fullmoveNumber: number;
};
```

### GameRecord
```ts
type GameRecord = {
  id: string;
  initialFen: string;
  moves: Array<{ san: string; uci?: string }>;
  pgn: string;
  result: "1-0" | "0-1" | "1/2-1/2" | "*";
  startedAt: string;
  endedAt?: string;
  source: "local" | "import";
};
```

### EngineConfig, RatingReference, PostGameReport e AnalysisResult
```ts
type RatingReference = {
  platform: "chesscom-rapid" | "lichess-rapid" | "fide";
  rating: number;
};

type EngineConfig = {
  skillLevel: number;
  limitStrength: boolean;
  elo?: number;
  multiPv: number;
  depth?: number;
  moveTimeMs?: number;
  threads: number;
  hashMb: number;
  ratingReference?: RatingReference;
};

type PostGameReport = {
  pgn: string;
  result: "1-0" | "0-1" | "1/2-1/2" | "*";
  analyzedPlies: number;
  depth: number;
  metricsAreOfficial: false;
};

type EngineLine = {
  multipv: number;
  score: { kind: "cp" | "mate"; value: number };
  depth: number;
  nodes?: number;
  pv: string[];
};

type AnalysisResult = {
  fen: string;
  sideToMove: "w" | "b";
  lines: EngineLine[];
  elapsedMs: number;
};
```

### OpeningEntry e PuzzleRecord
```ts
type OpeningEntry = {
  id: string;
  name: string;
  eco: string;
  family: string;
  movesSan: string[];
  description: string;
  variants: Array<{ name: string; movesSan: string[] }>;
};

type PuzzleRecord = {
  id: string;
  fen: string;
  solutionUci: string[];
  themes: string[];
  rating?: number;
  source: "lichess" | "local";
};
```

### LiveGameSnapshot
```ts
type LiveGameSnapshot = {
  provider: "lichess" | "chesscom";
  externalId: string;
  white: { name: string; rating?: number };
  black: { name: string; rating?: number };
  fen?: string;
  pgn?: string;
  clocksMs?: { white: number; black: number };
  updatedAt: string;
  readOnly: true;
};
```

## 3. Contratos de aplicação

- **Chess service:** recebe FEN/PGN ou lances; devolve estado validado, SAN e erros de domínio.
- **Engine adapter:** recebe `EngineConfig` + posição; emite linhas UCI normalizadas e estado (starting, ready, thinking, stopped, error).
- **Storage repository:** oferece `get`, `list`, `put`, `delete` e migração versionada. A UI não conhece localStorage/IndexedDB.
- **Live provider:** recebe identificador de canal/partida; emite snapshots read-only e erros normalizados.
- **Learning service:** recebe resposta de exercício; devolve resultado, progresso e atualização de rating interno.

## 4. Erro comum

```ts
type AppError = {
  code: string;
  message: string;
  retryable: boolean;
  source: "domain" | "storage" | "engine" | "provider" | "validation";
};
```

## 5. Regras de compatibilidade

Alterações incompatíveis exigem atualização de versão do contrato e testes de integração. Adaptadores traduzem formatos de terceiros para os tipos internos. Nenhum módulo deve importar implementação privada de outro módulo quando existir um serviço/contrato público.
