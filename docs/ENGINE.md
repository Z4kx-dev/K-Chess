# Engine Lab e Stockfish

## Build selecionada
- Distribuição web: `stockfish@19.0.2`, fixada sem intervalo de versão.
- Binário: Stockfish.js WASM lite single-threaded.
- Arquivos: `stockfish-19-lite-single.js` e `stockfish-19-lite-single.wasm`.
- O script `scripts/copy-engine.mjs` copia os arquivos do pacote para `public/engines/` durante o build.
- Worker dedicado criado pelo próprio Stockfish.js; o protocolo UCI é controlado por `src/engine/uci.ts`.
- Threads: 1. A variante single-threaded não depende de `SharedArrayBuffer`, COOP ou COEP, sendo compatível com hospedagem estática e browsers móveis.

## Nota de versão
O requisito inicial citava Stockfish 20dev. A distribuição pública e reproduzível de Stockfish.js verificada para esta implementação é 19.0.2. Não há build web 20dev publicada pelo upstream consultado. A versão 19.0.2 é usada explicitamente como substituta estável, sem ser rotulada como 20dev. Para trocar por 20dev, será necessário publicar e validar uma build WASM própria, com commit upstream fixado e fonte correspondente.

## Controles implementados
- Skill Level: 0 a 20.
- Limite Elo: 1320 a 3190 quando habilitado.
- Hash: 8, 16, 32 ou 64 MB.
- MultiPV: 1 a 5 linhas simultâneas.
- Orçamento de cálculo por profundidade (5 a 20) ou tempo por lance (100 ms a 5 s).
- Perfis: Casual, Treinamento, Competitivo, Análise profunda e Personalizado.
- Threads: 1, fixo para a build single-threaded.
- Busca cancelável com `stop`, limite de segurança de 60 segundos e descarte do Worker ao encerrar.
- Avaliação em centipawns convertida para peões, normalizada para o ponto de vista das brancas, indicação de mate, profundidade, nós, NPS, tempo e PV.

## Modos
1. Partida contra IA: o usuário escolhe as brancas ou pretas; a interface bloqueia lances fora do turno humano; a engine responde automaticamente com `bestmove`.
2. Analisar posição: executa busca na posição FEN atual sem jogar lances no tabuleiro.
3. Engine Lab: permite alterar perfil, Skill Level, Elo, Hash, MultiPV e orçamento antes de iniciar.

## UCI
1. Iniciar Worker e enviar `uci`.
2. Aguardar `uciok` e `readyok`.
3. Aplicar opções e aguardar `readyok`.
4. Enviar `position fen ...`.
5. Executar `go depth N` ou `go movetime N`.
6. Consumir `info` e `bestmove`.
7. Cancelar buscas com `stop` e finalizar com `terminate`.

## Licença e distribuição
Stockfish.js é GPL-3.0. A build e os avisos de licença são copiados para o diretório público de engines. O código-fonte correspondente à build precisa permanecer acessível junto à distribuição; ver `public/engines/ENGINE-SOURCE.md` e `public/engines/Copying.txt`. A licença do Korczak Chess é independente da licença do Stockfish.

## Limitações conhecidas
- O Elo e o Skill Level são controles internos aproximados, não rating oficial nem equivalência garantida com plataformas.
- O binário Lite usa uma rede neural menor que a build completa.
- A validação automatizada cobre tipagem, lint, parsing UCI e build. O comportamento em navegadores móveis reais deve continuar na matriz de regressão, mas não exige teste visual manual para avançar.
