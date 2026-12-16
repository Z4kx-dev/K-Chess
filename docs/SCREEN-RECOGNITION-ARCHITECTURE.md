# Korczak Chess: Screen Recognition

**Escopo:** implementação independente da Fase 5 e do roadmap principal do Korczak Chess.

**Status:** fluxo funcional implementado em código na branch `feature/screen-recognition-live-analysis`. A aprovação final depende dos workflows de qualidade e validação em navegadores/temas reais.

## Objetivo

Receber, com consentimento explícito, a captura de uma aba, janela ou tela desktop selecionada pelo usuário e analisar localmente a posição de xadrez. O recurso não usa APIs públicas do Chess.com ou Lichess, extensões, scraping de rede, login ou credenciais.

O uso previsto é estudo, análise pós-jogo e ambientes nos quais assistência externa seja permitida. Não executa jogadas, não clica no site de origem e não tenta ocultar os indicadores nativos de compartilhamento.

## Fluxo

```text
Chess.com / Lichess / outra janela
            |
     getDisplayMedia()
            |
   ScreenCaptureController
            |
    Canvas frame sampler
            |
   Automatic Board Locator
      /             \
 auto candidate   manual selection
      \             /
       8x8 Board Rect
            |
   FEN-guided Piece Calibration
            |
  64-square visual classifier
            |
  Legal move / FEN reconstruction
            |
    Existing UciEngine adapter
            |
       Stockfish 20dev
            |
     MultiPV evaluation
            |
  SVG arrows on captured preview
```

## 1. Captura desktop

Implementada em `src/screen-recognition/capture.ts`.

- Usa `navigator.mediaDevices.getDisplayMedia({ video, audio: false })`.
- Só inicia em resposta direta a um clique do usuário.
- O seletor nativo do navegador escolhe aba, janela ou tela.
- Não solicita áudio.
- Captura quadros em memória, com redução de resolução para limitar CPU e memória.
- Botão Encerrar e evento `MediaStreamTrack.ended` liberam timers, tracks e elemento de vídeo.
- Não há upload, armazenamento ou envio de frames ao backend.
- Requer HTTPS/localhost e suporte desktop do navegador. Ser Chromium não garante suporte: a capacidade é verificada em runtime.

## 2. Localização e calibração do tabuleiro

Implementada em `recognition.ts` e `ScreenRecognitionPanel.tsx`.

- Detector heurístico procura padrão alternado de luminância em uma grade 8x8.
- O detector trabalha em resolução reduzida e sugere um quadrado.
- O usuário pode confirmar a região ou marcar manualmente os cantos do tabuleiro.
- A orientação (brancas embaixo ou pretas embaixo) é configurável.
- A heurística pode falhar em tabuleiros pequenos, com baixo contraste, coordenadas, temas atípicos ou fundos visualmente complexos. A seleção manual é o fallback.

## 3. Classificador visual de peças

- Classificador local para casas vazias e classes de peças visíveis no FEN-base.
- O usuário informa um FEN que corresponda exatamente ao tabuleiro capturado no momento da calibração.
- Amostras de cada tipo de peça são agregadas em templates normalizados por luminância.
- Casas incertas são sinalizadas e bloqueiam a atualização da posição, em vez de serem adivinhadas.
- Classes ausentes no FEN não têm amostras. Uma peça promovida ou classe que não aparecia durante a calibração pode exigir nova calibração.
- A calibração é específica ao conjunto de peças, escala, antialiasing e tema presentes na captura. Compatibilidade universal não é presumida.

## 4. Reconstrução da posição

- A posição inicial da sessão vem do FEN fornecido pelo usuário ou da posição padrão.
- O estado é mantido por `chess.js`, que preserva turno, direitos de roque, en-passant e contadores quando os lances legais são reconstruídos.
- Entre quadros, o reconstrutor procura uma sequência legal única de até dois meios-lances.
- Se não houver correspondência única, se houver mais de dois meios-lances perdidos ou se o reconhecimento estiver incerto, a posição é marcada como ambígua e a engine não recebe uma FEN inventada.
- A resincronização é feita fornecendo o FEN atual e recalibrando se necessário.

## 5. Stockfish 20dev e setas

- Reutiliza o adaptador UCI existente em `src/engine/uci.ts` e o mesmo build Stockfish 20dev já fixado no projeto.
- Nenhuma segunda engine é adicionada.
- Reutiliza as preferências salvas do Engine Lab: Skill Level, UCI Elo/limite de força, teto de precisão, threads, hash, MultiPV e orçamento por profundidade ou tempo. O painel permite recarregar os limites do Engine Lab.
- Atualiza a busca quando uma nova posição legal é reconhecida.
- Cada PV gera uma seta SVG colorida da origem ao destino do primeiro lance.
- As setas são desenhadas sobre a pré-visualização local da captura, não dentro do site de origem. Isso evita injetar código ou alterar a partida no Chess.com/Lichess.

## 6. Privacidade, segurança e compatibilidade

- Sem APIs públicas de Chess.com/Lichess, sem extensão, scraping, credenciais ou automação.
- Frames e análise permanecem no dispositivo.
- Indicador de captura ativa e botão Encerrar.
- A aplicação respeita o seletor, as permissões e os indicadores nativos do navegador.
- O usuário deve utilizar a análise somente em contextos permitidos pelas regras da plataforma.

## Estados

`idle -> requesting -> capturing -> calibrating -> recognizing -> analyzing`

Falhas recuperáveis: navegador não suportado, permissão negada, captura encerrada, tabuleiro não localizado, FEN inválida, casas incertas, posição ambígua e erro da engine.

## Critérios de aceite e situação

- [x] Captura iniciada por gesto explícito e seletor nativo.
- [x] Sem solicitação de áudio.
- [x] Liberação de tracks ao encerrar pelo app ou navegador.
- [x] Captura e processamento local, sem upload de imagens.
- [x] Detecção heurística automática e seleção manual de fallback.
- [x] Calibração visual guiada por FEN.
- [x] Classificação local das peças amostradas e detecção de incerteza.
- [x] Reconstrução legal de até dois meios-lances por atualização.
- [x] Integração com Stockfish 20dev e linhas MultiPV.
- [x] Setas SVG na pré-visualização capturada.\n- [x] Respeito às limitações e ao orçamento de busca configurados no Engine Lab.
- [x] Testes unitários para captura, localização sintética, FEN e inferência legal.
- [ ] GitHub Actions com TypeScript, ESLint e testes aprovados.
- [ ] Smoke test da engine e build de produção aprovados.
- [ ] Validação em navegadores desktop e temas reais diversos.

**Não considerar a implementação pronta para uso geral enquanto os itens pendentes não forem aprovados.**
