# Korczak Chess

Plataforma web de xadrez em português brasileiro. O repositório contém o núcleo Standard, Stockfish 20dev WASM, Engine Lab, análise, Live Chess, estudo de aberturas, repertório local, puzzles e Academia.

**Progresso formal aceito: 80% do projeto.** Fases 1, 2, 3 e 4: 20/20 PE cada. Fase 5: implementação local em validação; aceite integral pendente. A distribuição global permanece em cinco blocos rigorosamente iguais de 20 PE.

**Site publicado:** https://z4kx-dev.github.io/K-Chess/

## Funcionalidades atuais

- Navegação por áreas: Jogar, Engine Lab, Análise, Live Chess, Academia e Conta.
- Marca vetorial Korczak Chess e interface adaptada a celular e desktop.
- Tabuleiro Standard com seleção, casas legais, toque/clique e drag-and-drop.
- Promoção explícita de peão por qualquer método de movimento.
- Dois conjuntos visuais de peças, três temas e coordenadas configuráveis.

- Regras legais via chess.js, histórico SAN e estado de partida.
- Promoção, roque, en passant, xeque, mate e empates.
- Girar tabuleiro, desfazer lance e iniciar nova partida.
- Importar FEN/PGN e exportar posição/partida.
- Preferências locais de aparência e tabuleiro.
- Partidas completas contra Stockfish dev-20261213-84eda064 WASM, com escolha de cor e controle de turnos.
- Engine Lab com Skill Level 0–20, Elo interno, referências Chess.com Rapid/Lichess Rapid/FIDE, Hash, Threads, MultiPV, profundidade e tempo.
- Preferências da engine persistidas localmente.
- Relatório pós-partida com classificação de lances, perda média e índice interno estimado (não oficial).
- Análise de PGN/FEN, gráfico selecionável, variantes MultiPV navegáveis e classificação heurística.
- Integração pública Chess.com/Lichess sem login; acompanhamento de partida Lichess por usuário com atraso oficial de três lances; importação de PGN concluído para análise Stockfish; visualizador oficial Lichess TV.
- Enciclopédia com 22 aberturas e ECO, árvore interativa com detecção de transposições, 13 linhas de estudo, repertório local, oito categorias táticas filtráveis, puzzles e Puzzle Rush.
- Academia com oito aulas, questionários, explicações e progresso por competência.
- Leitura de tela local com captura do navegador, calibração por FEN, reconhecimento de posição e análise Stockfish MultiPV.
- Centro de Conta local com perfil, histórico de partidas, estatísticas básicas, backup e restauração validados.
- Smoke test automatizado da engine UCI/NNUE.

## Documentação

- [Plano global de esforço (100 PE)](docs/PLANO-ESFORCO.md)
- [Fase 0](docs/FASE-0.md)
- [Fase 1](docs/FASE-1.md)
- [Fase 2](docs/FASE-2.md)
- [Fase 3](docs/FASE-3.md)
- [Fase 4](docs/FASE-4.md)
- [Fase 5](docs/FASE-5.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Contratos entre módulos](docs/CONTRATOS.md)
- [Estratégia de testes](docs/TEST-STRATEGY.md)
- [Dependências e licenças](docs/DEPENDENCIAS-E-LICENCAS.md)
- [Roadmap](docs/ROADMAP.md)
- [Engine](docs/ENGINE.md)
- [Relatório da Fase 3](docs/FASE-3.md)
- [Relatório da Fase 4](docs/FASE-4.md)
- [Contribuição](CONTRIBUTING.md)
- [Segurança](SECURITY.md)

## Stack

Vite, React, TypeScript strict, Tailwind CSS v4, chess.js, Stockfish WASM, Vitest e GitHub Actions. A decisão de manter Vite apesar da menção inicial a Next.js está documentada na [ADR 0002](docs/decisoes/0002-stack-frontend.md). O build é estático e usa o subpath `/K-Chess/` no GitHub Pages.

## Desenvolvimento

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

**Reprodutibilidade:** o lockfile npm ainda precisa ser gerado e versionado antes da próxima alteração de dependências. Até isso ocorrer, o CI usa resolução de dependências por npm install e não se deve afirmar que a instalação é reproduzível.

## Dados

Preferências, repertório e progresso de aprendizagem usam armazenamento local no navegador. A partida em andamento permanece em memória; partidas encerradas podem ser registradas no histórico local da área Conta. Perfil, histórico e progresso usam armazenamento do navegador e backup JSON. Não há autenticação remota nem sincronização multi-dispositivo nesta versão.

## Licenças

Stockfish é compilado em CI a partir do commit oficial dev-20261213-84eda064 para WASM, com NNUE, build fixada e avisos de licença. Consulte [docs/ENGINE.md](docs/ENGINE.md), [inventário de dependências/licenças](docs/DEPENDENCIAS-E-LICENCAS.md) e o arquivo de origem gerado no build. A licença do código original K-Chess ainda deverá ser escolhida.
