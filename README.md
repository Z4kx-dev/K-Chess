# Korczak Chess

Plataforma web de xadrez em português brasileiro. A Fase 1 entrega a fundação executável e o núcleo de xadrez Standard local.

**Estado:** Fase 0 concluída. Fase 1 implementada, aguardando validação automatizada no GitHub Actions.

## Funcionalidades atuais

- Tabuleiro responsivo com interação por toque/clique e arrastar/soltar.
- Regras legais via chess.js, histórico SAN e estado de partida.
- Promoção de peão, roque, en passant, xeque, mate e empates.
- Girar tabuleiro, desfazer lance e iniciar nova partida.
- Importar FEN/PGN e exportar posição/partida.
- Preferências locais de coordenadas e tema do tabuleiro.
- Interface dark premium adaptada a celular e desktop.

Análise avançada, Live, aberturas, puzzles e academia pertencem às fases seguintes. A engine está documentada em [docs/ENGINE.md](docs/ENGINE.md).

## Documentação

- [Fase 0](docs/FASE-0.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Roadmap](docs/ROADMAP.md)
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

Preferências são salvas no localStorage. A partida atual permanece em memória nesta primeira etapa; exporte PGN/FEN para guardar uma cópia. Persistência de biblioteca e histórico será ampliada na Fase 5.

## Licenças

O protótipo atual utiliza Stockfish.js 19.0.2. A Fase 2 ainda exige validar a build 20dev e concluir as entregas de engine previstas. A distribuição da engine deve preservar os avisos e obrigações da GPLv3. A licença do código original do Korczak Chess ainda deverá ser escolhida antes da distribuição funcional pública.
