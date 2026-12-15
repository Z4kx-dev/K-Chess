# Engine K-Chess

## Build selecionada
- Pacote: `stockfish@19.0.2` (versão exata, sem range).
- Distribuição: Stockfish.js, variante WASM lite single-threaded.
- Arquivos copiados para `public/engines/` pelo script `scripts/copy-engine.mjs`.
- Worker: `src/engine/uci.ts`, protocolo UCI.
- Motivo: roda em hospedagem estática sem SharedArrayBuffer/COOP/COEP e reduz o download inicial em dispositivos móveis.

A arquitetura inicial aprovada citava Stockfish 20dev. Não foi encontrada uma distribuição web pública 20dev identificável e reproduzível no momento da implementação. Não declarar 19 como 20: a versão real fica explícita e pode ser substituída por outra build validada em atualização futura.

## Opções
- Skill Level: 0 a 20.
- UCI_LimitStrength e UCI_Elo: quando suportados pela build.
- Threads: fixado em 1 na variante single-threaded.
- Hash: limitado a 16 MB no preset móvel.
- Profundidade: 5 a 18 para partida; análise manual configurável.
- MultiPV fica reservado à Fase 3.

Skill Level é dificuldade interna, não rating oficial. UCI_Elo é aproximado e não equivale a rating medido em uma plataforma.

## UCI
1. Criar worker.
2. Enviar `uci`, aguardar inicialização.
3. Enviar `isready`.
4. Aplicar opções.
5. Enviar `position fen ...`.
6. Enviar `go depth N`.
7. Consumir `info` e `bestmove`.
8. Enviar `stop` e encerrar worker ao desmontar.

## Licença
Stockfish.js é GPL-3.0. A distribuição do engine exige disponibilizar licença, avisos e fonte correspondente à versão/binário distribuído. Ver `public/engines/Copying.txt` e `public/engines/ENGINE-SOURCE.md`. A licença do K-Chess não deve ser confundida com a licença do componente Stockfish.

Fonte: https://github.com/nmrugg/stockfish.js
