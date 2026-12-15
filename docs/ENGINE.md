# Engine Lab e Stockfish

## Build selecionada

- Engine: Stockfish de desenvolvimento oficial, release `Stockfish dev-20261213-84eda064`.
- Tag fixa: `stockfish-dev-20261213-84eda064`.
- Commit exato: `84eda064146c63fa3b75464ad423d6bffce4d659`.
- Não é uma versão flutuante nem a build estável 19. O código compilado vem diretamente do commit oficial da pre-release de desenvolvimento.
- Formato: WebAssembly SIMD com Emscripten, integrado ao navegador pelo build `sf_dev` do projeto `lichess-org/stockfish-web`.
- Arquivos servidos localmente em `public/engines/`: `sf_dev.js`, `sf_dev.wasm`, a rede NNUE correspondente e o Worker adaptador.
- O Worker adaptador inicializa o módulo, valida o hash SHA-256 do NNUE, carrega a rede e encaminha o protocolo UCI.
- Build fixada do adaptador: `lichess-org/stockfish-web@fd63ef45525e9f0af3d96a96a962127ca279439b`; patch `sf_dev.patch` incluído no repositório em `licenses/stockfish-web-sf_dev.patch`.
- Emscripten 7.0.0. O workflow recompila a engine a partir do commit oficial antes do build Vite.

## Threads e hospedagem estática

A build web usa pthreads e, portanto, precisa de `SharedArrayBuffer` e cross-origin isolation. GitHub Pages não permite configurar diretamente os cabeçalhos HTTP COOP/COEP. O projeto inclui o `coi-serviceworker` (MIT) servido na própria origem para adicionar os cabeçalhos via Service Worker. Na primeira visita segura, o navegador registra o Service Worker e recarrega a página para ativar o isolamento. Sem isolamento, o Worker informa o erro em vez de deixar a interface travada.

O limite de threads é adaptado ao dispositivo: uma thread por padrão em telas móveis, até duas opções em telas móveis e até oito em desktop, limitadas por `navigator.hardwareConcurrency`. Os perfis usam valores conservadores e podem ser personalizados. A build multithread não deve ser executada em contextos HTTP inseguros.

## Controles implementados

- Skill Level: 0 a 20.
- Teto de precisão configurável para a IA: 0 a 100%, em passos de 1 ponto percentual, padrão 100%. O valor é persistido junto às preferências do Engine Lab. O teto escala proporcionalmente o Skill Level escolhido (0–20) e a faixa de Elo selecionada acima do piso de 1320; abaixo de 100%, também ativa `UCI_LimitStrength`.
- `UCI_LimitStrength` e `UCI_Elo`: Elo limitado de 1320 a 3190 quando habilitado e suportado pela build.
- Hash: 8, 16, 32 ou 64 MB.
- Threads: seleção adaptada ao hardware e ao tamanho de tela.
- MultiPV: 1 a 5 linhas simultâneas.
- Orçamento por profundidade (5 a 20) ou tempo por lance (100 ms a 5 s).
- Perfis: Casual, Treinamento, Competitivo, Análise profunda e Personalizado.
- Busca cancelável com `stop`, timeout de segurança de 60 segundos e descarte do Worker ao encerrar.
- Avaliação em centipawns convertida para peões, mate, profundidade, nós, NPS, tempo e variação principal.

## Modos

1. Partida contra IA: escolha jogar de brancas ou pretas; a interface bloqueia lances fora do turno humano e aplica o `bestmove` legal da engine.
2. Analisar posição: executa busca na posição FEN atual sem inserir lances no tabuleiro.
3. Engine Lab: altera teto de precisão, força, Elo, Hash, Threads, MultiPV e orçamento antes de iniciar.


## Perfis de rating por plataforma e persistência

O Engine Lab oferece referências manuais para Chess.com Rapid, Lichess Rapid e FIDE clássico. O usuário seleciona a plataforma e informa seu rating; uma escala interna linear transforma essa referência em Skill Level (0–20) e `UCI_Elo` (1320–3190). Os limites de entrada variam conforme o pool selecionado.

Essa operação não consulta contas externas, não autentica provedores e não representa uma conversão estatística entre ratings. A interface informa explicitamente que o resultado é uma referência de dificuldade, não rating oficial nem equivalência garantida.

As preferências de Engine Lab são persistidas no navegador pela chave `korczak-chess.engine.v1`. O armazenamento valida e limita valores, recuperando os padrões se os dados locais estiverem corrompidos.

## Partidas completas e revisão pós-partida

- O jogador escolhe brancas ou pretas; o tabuleiro e os cartões de jogador acompanham a escolha.
- O turno humano é bloqueado enquanto a engine calcula. O `bestmove` é aplicado ao núcleo `chess.js`, que valida as regras e detecta estados finais.
- Ao terminar uma partida iniciada contra a IA, o Worker da partida é encerrado e o painel oferece um relatório opcional.
- O relatório reconstrói o PGN, avalia a posição inicial e cada meio-lance com Stockfish 20dev em profundidade 8, uma thread e Hash 16 MB. O limite é de 80 meios-lances por execução.
- As avaliações são comparadas pela perspectiva do jogador que realizou o lance. O relatório agrupa melhor lance, excelente, bom, imprecisão, erro e blunder, com perda média e contagens por cor.
- O índice de 0–100 é uma métrica interna aproximada derivada da perda média de avaliação. Não é accuracy oficial de Chess.com ou Lichess. A classificação depende da profundidade e da versão do motor.
- A revisão informa progresso, permite cancelamento e pode ser refeita. Falhas do Worker ou timeout são exibidos sem travar o tabuleiro.

## Validação automatizada

O CI compila o commit fixado e executa `scripts/smoke-stockfish.mjs` no Node. O teste carrega a rede NNUE, aguarda `uciok` e `readyok`, executa `position startpos` e `go depth 1`, e exige uma resposta `bestmove` válida. Os testes Vitest também cobrem parsing de avaliação/mate/MultiPV, limites de configuração, inicialização do Worker, falha de carregamento, mensagens inesperadas, cancelamento de busca, encerramento do Worker, perfis de rating, persistência de configurações, seleção de cor, resumo pós-partida e fluxo de relatório.

## UCI

1. Criar Worker de módulo e aguardar inicialização do WASM e carregamento NNUE.
2. Enviar `uci` e aguardar `uciok`.
3. Enviar `isready` e aguardar `readyok`.
4. Aplicar opções UCI e aguardar `readyok`.
5. Enviar `position fen ...`.
6. Executar `go depth N` ou `go movetime N`.
7. Consumir `info` e `bestmove`; cancelar com `stop`.
8. Encerrar com `terminate` e liberar o Worker.

## Licenças e código-fonte

- Stockfish: GPL-3.0, com texto em `public/engines/Stockfish-GPL-3.0.txt`.
- Integração WASM/Worker: licença e fonte do projeto `lichess-org/stockfish-web` identificadas em `public/engines/Stockfish-Web-LICENSE.txt` e no arquivo de patch incluído.
- O código-fonte exato do Stockfish, o commit, a receita de build e o patch estão referenciados em `public/engines/ENGINE-SOURCE.md`.
- O isolamento do navegador usa `coi-serviceworker`, licenciado sob MIT; aviso em `licenses/COI-SERVICEWORKER-MIT.txt`.
- A licença do Korczak Chess é independente e ainda deverá ser escolhida.

## Análise da Fase 3

O módulo `src/analysis/AnalysisPanel.tsx` revisa FEN ou PGN localmente. Para PGN, reconstrói as posições a partir do histórico legal, avalia a posição inicial e cada meio-lance com Stockfish e exibe progresso, cancelamento, gráfico de avaliação e tabela de lances. A execução limita-se a 80 meios-lances por sessão para evitar bloquear dispositivos modestos. A profundidade é ajustável. O Engine Lab mantém MultiPV configurável de 1 a 5 e exibe linhas candidatas.

A classificação compara a avaliação da posição anterior com a avaliação após o lance, sempre pela perspectiva do jogador que realizou o lance: melhor lance (perda até 0,05), excelente (até 0,20), bom (até 0,49), imprecisão (0,50 a 0,99), erro (1,00 a 1,99) e blunder (2,00 ou mais). Os limites são heurísticos e variam com profundidade, versão e posição. Não equivalem à classificação oficial de nenhuma plataforma.

## Live Chess

O módulo `src/live/LiveViewer.tsx` incorpora a Lichess TV oficial em modo somente leitura, com seleção de canal e tema. A incorporação é carregada apenas após ação explícita do visitante. O K-Chess não autentica, não envia lances e não faz polling da API. A Lichess documenta oficialmente a incorporação de TV e os parâmetros de tema/canal em https://lichess.org/developers. As recomendações de uso da API, incluindo uma requisição por vez e espera de um minuto após HTTP 429, estão em https://lichess.org/page/api-tips.

## Precisão e limitações

- Skill Level e Elo limitado não representam rating oficial nem equivalência garantida com plataformas.
- Elo é aproximação e exigiria calibração por partidas de teste.
- Threads e Hash consomem memória e CPU; os padrões são conservadores em telas móveis.
- A versão de desenvolvimento pode conter regressões. A versão exata fica fixada para reprodutibilidade.


## Análise profissional e integrações públicas (Fase 3)

- `src/analysis/AnalysisPanel.tsx`: análise de FEN/PGN por posição, MultiPV selecionável, reprodução de variantes e gráfico de avaliação com pontos navegáveis.
- `src/analysis/analysis-utils.ts`: reconstrução de posições, conversão de avaliação e prévia de linhas UCI em SAN/FEN.
- `src/live/public-games.ts`: consultas públicas sequenciais aos arquivos mensais Chess.com e exportação PGN do Lichess. Não solicita credenciais.
- `src/live/ProviderGames.tsx`: pesquisa de usuário e inspeção de PGN.
- `src/live/LiveViewer.tsx`: iframe oficial Lichess TV carregado sob demanda.
- `src/live/LiveEngine.tsx`: feed NDJSON público do Lichess, atualização de posições, análise Stockfish local, reconexão, pausa de 60 segundos em HTTP 429 e histórico navegável de até 200 FENs.

A PubAPI do Chess.com publica dados com cache próprio e não deve ser tratada como feed em tempo real. O Lichess recomenda uma requisição por vez e pausa de um minuto após HTTP 429. A Engine Live desta fase acompanha o feed Lichess TV; não há stream público Chess.com equivalente implementado. Todas as integrações são somente leitura.
