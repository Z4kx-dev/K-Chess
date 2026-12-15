# Korczak Chess

Plataforma web de xadrez em português brasileiro. As Fases 1 a 4 implementam o núcleo Standard, Stockfish WASM, Engine Lab, análise de partidas/posições, Live Chess, estudo de aberturas, repertório local, puzzles e Academia.

**Estado:** Fases 0 a 4 concluídas. O CI aprovou Stockfish WASM, smoke test UCI, TypeScript, ESLint, 46 testes, build de produção, artefato Pages e deploy. Progresso aprovado: 80%. A URL pública final ainda não foi verificada separadamente.

## Funcionalidades atuais

- Tabuleiro responsivo com interação por toque/clique e arrastar/soltar.
- Regras legais via chess.js, histórico SAN e estado de partida.
- Promoção de peão, roque, en passant, xeque, mate e empates.
- Girar tabuleiro, desfazer lance e iniciar nova partida.
- Importar FEN/PGN e exportar posição/partida.
- Preferências locais de coordenadas e tema do tabuleiro.
- Interface dark premium adaptada a celular e desktop.
- Partidas locais contra Stockfish dev-20261213-84eda064 WASM, escolhendo jogar de brancas ou pretas.
- Engine Lab com Skill Level, Elo limitado, Hash, Threads, MultiPV, profundidade ou tempo por lance.
- Perfis Casual, Treinamento, Competitivo, Análise profunda e Personalizado.
- Análise de PGN/FEN posição a posição, gráfico de avaliação, variantes MultiPV e classificação heurística de lances.
- Visualizador público somente leitura da Lichess TV, com canais e temas selecionáveis.
- Enciclopédia curada de 22 aberturas com códigos ECO, linhas SAN e ideias estratégicas.
- Repertório local de brancas e pretas, com anotações editáveis.
- Puzzles Lichess diário/aleatório, dois exercícios offline de contingência e Puzzle Rush de três minutos.
- Rating interno de puzzles, sequência, recorde e progresso persistidos localmente.
- Academia com oito aulas teóricas, questionários e progresso.
- Smoke test automatizado que inicia a engine, negocia UCI, carrega NNUE e exige uma resposta `bestmove` real.

A Fase 5 concentra perfil, estatísticas, histórico, backup/restauração, acessibilidade e finalização. A engine está documentada em [docs/ENGINE.md](docs/ENGINE.md).

## Documentação
- [Fase 0](docs/FASE-0.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Roadmap](docs/ROADMAP.md)
- [Relatório da Fase 3](docs/FASE-3.md)
- [Relatório da Fase 4](docs/FASE-4.md)
- [Contribuição](CONTRIBUTING.md)
- [Segurança e privacidade](SECURITY.md)

## Stack
Vite, React, TypeScript strict, Tailwind CSS v4, chess.js, Vitest e GitHub Actions. O build é estático e usa o subpath `/K-Chess/` para GitHub Pages.

## Desenvolvimento local
Requer Node.js 22 ou superior.

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

## Dados
Preferências, repertório e progresso de aprendizagem são salvos localmente no navegador. A partida atual permanece em memória nesta etapa; exporte PGN/FEN para guardar uma cópia. Persistência de biblioteca de partidas, histórico e backup completo pertencem à Fase 5.

## Licenças
A engine é compilada em CI a partir do commit oficial Stockfish dev-20261213-84eda064 para WASM, com rede NNUE, build fixada e avisos de licença. A versão de desenvolvimento pode conter regressões. GitHub Pages usa um Service Worker local para habilitar COOP/COEP e as threads WASM. Consulte [docs/ENGINE.md](docs/ENGINE.md) e [ENGINE-SOURCE.md](public/engines/ENGINE-SOURCE.md) após a geração do build. A licença do código original do Korczak Chess ainda deverá ser escolhida.
