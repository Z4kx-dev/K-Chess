# Captura visual de tabuleiro

## Visão geral

O K-Chess usa o pacote open-source [Fenshot](https://github.com/scoriiu/fenshot) para localizar tabuleiros em capturas de tela e classificar as 64 casas com um modelo ONNX executado localmente no navegador. O pacote e o modelo são licenciados sob MIT; o aviso está em `licenses/fenshot-MIT.txt`.

## Fluxo

1. O usuário escolhe uma posição-base por FEN completa ou importa o PGN até a posição atual.
2. O navegador solicita permissão explícita de compartilhamento de tela por `getDisplayMedia`.
3. O vídeo compartilhado é amostrado em intervalos configuráveis (200, 250, 400 ou 600 ms).
4. Cada imagem é processada localmente pelo Fenshot/ONNX Runtime Web.
5. Uma leitura precisa ser confiável e aparecer em duas varreduras consecutivas antes de ser considerada estável.
6. O reconstrutor compara a distribuição visual com a posição atual e com sua rotação de 180 graus.
7. Somente um lance legal e único de `chess.js` pode avançar a partida.
8. O FEN completo, o PGN e o histórico são atualizados. A posição validada alimenta a área de análise já existente.

## Regras do xadrez

A validação é feita pela biblioteca `chess.js`, não por regras de movimento implementadas à mão. Isso inclui movimentos legais, xeque, xeque-mate, afogamento, roque, en passant, promoção e restrições do rei. A biblioteca mantém direitos de roque, casa de en passant, contadores e histórico de repetição enquanto a partida é reconstruída. O reconstrutor também aplica a regra automática dos 75 lances e da repetição quíntupla; sinaliza a possibilidade de reivindicar empate pela regra dos 50 lances ou repetição tripla. Xeque-mate tem prioridade sobre a regra dos 75 lances. Para preservar repetições anteriores à captura, forneça o PGN completo; uma FEN isolada não contém esse histórico.

O leitor visual fornece somente a distribuição das peças. Ele não consegue inferir, por uma imagem isolada, a vez de jogar, os direitos de roque, a casa de en passant ou os contadores. Por isso, a posição-base precisa ser uma FEN completa ou um PGN confiável. Nunca inferimos esses campos a partir da presença de rei e torre nas casas iniciais.

## Política contra leituras erradas

- Confiança mínima do classificador abaixo do limite: rejeitar.
- Tabuleiro sem exatamente um rei de cada cor: rejeitar.
- Material ou peões em casas impossíveis: rejeitar.
- Nenhum lance legal produz a distribuição observada: não avançar o PGN.
- Mais de um lance legal produz a mesma distribuição: marcar ambiguidade e não escolher arbitrariamente.
- Captura instável ou tabuleiro não encontrado: aguardar outra leitura.
- Se a captura perder um lance, o sistema entra em dessincronização. Pare e reinicie usando o PGN/FEN atualizado; não invente os lances ausentes.

O reconstrutor aceita uma mudança de uma jogada por vez. Isso é intencional: é preferível parar e pedir uma referência nova a tentar adivinhar uma sequência de lances perdida.

## Compatibilidade de captura

A captura contínua depende de `navigator.mediaDevices.getDisplayMedia`, contexto HTTPS e permissão concedida pelo usuário. O navegador apresenta o seletor de tela/aba. O K-Chess não pode escolher nem ler outra aba sem essa autorização. Alguns navegadores móveis não implementam captura de tela; nesses casos, a importação de imagem continua disponível.

A taxa escolhida é um intervalo de amostragem, não uma garantia de FPS. A velocidade real depende do navegador, do dispositivo e do tempo de inferência do modelo.

## Privacidade e uso permitido

O vídeo e as imagens são processados no próprio navegador. Não são enviados a um servidor de reconhecimento. Use a função em tabuleiros próprios, treino, análise pós-partida ou transmissões cuja análise seja autorizada. Não use assistência de engine em partidas competitivas em andamento quando as regras da plataforma a proíbem.

## Assets de produção

`npm run prepare:vision` copia o modelo ONNX e os dois assets WASM do ONNX Runtime para `public/vision`. O build de produção executa essa etapa automaticamente antes do Vite. O modelo e o runtime são carregados somente quando a captura é iniciada.
