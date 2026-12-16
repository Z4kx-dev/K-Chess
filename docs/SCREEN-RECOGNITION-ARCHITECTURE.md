# Korczak Chess: Screen Recognition

**Escopo:** implementação independente da Fase 5 e do roadmap principal do Korczak Chess.

**Status:** implementação local em evolução na branch `main`. A captura, localização heurística, calibração visual, consenso temporal, reconstrução legal e integração UCI estão implementados. A compatibilidade universal com temas reais ainda não está comprovada. Não existe atualmente um modelo ONNX treinado e validado com capturas reais do Chess.com/Lichess; portanto, este documento não declara precisão de produção.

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

## 3.1. Robustez temporal e sincronização

O fluxo usa uma janela móvel de até cinco quadros e exige três observações concordantes para confirmar uma alteração depois da inicialização. Durante arraste, animação ou classificações conflitantes, mantém o último valor confirmado por casa e marca as casas instáveis como incertas. A posição não deve ser alterada por um único quadro transitório.

A captura amostra em intervalo configurável, atualmente 120 ms no painel. O processamento permanece local. O intervalo não é uma taxa garantida de inferência: a latência real depende do navegador, da resolução compartilhada e do hardware.

## 3.2. Limites do classificador atual

O classificador atual usa templates visuais normalizados, separados por paridade de casa e derivados da posição/FEN de calibração. Isso é útil para uma mesma captura e conjunto de peças, mas não equivale a uma CNN treinada para reconhecer qualquer tema.

Limitações conhecidas:
- Antialiasing, sombras, transparência, coordenadas, destaques, setas e cursores podem alterar os pixels.
- Peças ausentes no FEN de calibração podem não ter template disponível.
- Promoções para um tipo que não foi amostrado podem exigir resincronização/recalibração.
- O detector de tabuleiro é heurístico e pode confundir padrões quadriculados com outras regiões.
- Não há retificação de perspectiva avançada; o alvo atual é tabuleiro digital aproximadamente quadrado e alinhado.
- Não há modelo ONNX/WebGPU empacotado ou treinado neste repositório. Não declarar uso de GPU ou inferência neural até existir artefato versionado, licença, hash, teste de runtime e conjunto de validação.

## 3.3. Estratégia de evolução para um modelo de produção

A evolução correta é um pipeline híbrido, não substituir regras de xadrez por uma rede neural:

1. **Localização:** detectar quadrilátero, estimar quatro cantos, corrigir perspectiva e obter a grade 8x8.
2. **Visão por casa:** classificar ocupação, cor e tipo de peça, produzindo probabilidades por classe em vez de apenas um rótulo.
3. **Decodificação legal:** gerar posições candidatas a partir do estado anterior usando todos os lances legais de chess.js; pontuar cada posição contra a evidência visual e escolher somente uma hipótese com margem suficiente.
4. **Consenso temporal:** ignorar estados intermediários de animação, confirmar mudanças após observações estáveis e preservar o último estado válido.
5. **Resincronização:** quando nenhuma hipótese legal for confiável, pausar a análise e solicitar nova calibração/FEN, sem inventar lances.
6. **Runtime:** quando houver um modelo treinado, preferir ONNX Runtime Web com WebGPU quando disponível e fallback WASM SIMD, executado fora da thread principal. O modelo precisa carregar localmente e funcionar sem serviço remoto.

A decodificação legal agora também aceita distribuições de probabilidade por casa. Ela compara posições alcançáveis por até dois meios-lances, calcula a verossimilhança média de cada hipótese e exige ganho e margem mínimos antes de alterar o histórico. Se a evidência não distinguir uma hipótese, não aplica lance. O caminho determinístico anterior permanece como fallback.

## 3.4. Dataset e validação necessários

Um modelo real exige dataset versionado com licença e separação entre treino, validação e teste. Cada exemplo deve registrar:
- Imagem do tabuleiro, retângulo/cantos e orientação.
- FEN e histórico PGN/UCI verdadeiros.
- Tema de tabuleiro e conjunto de peças.
- Resolução, escala, zoom e DPR.
- Destaques de último lance, casas selecionadas, setas, cursor e estados de animação.
- Classes de peças, casas vazias e casos de baixa confiança.

A matriz de teste deve cobrir Chess.com e Lichess em temas distintos, brancas/pretas embaixo, escala de navegador, capturas, roque, en passant, promoção, lances rápidos, quadros perdidos, reconexão e mudança de resolução. Métricas mínimas: precisão por casa, precisão por peça, taxa de posição FEN exata, latência p50/p95 e taxa de falsa atualização. Testes sintéticos validam lógica, mas não substituem capturas reais.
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
- [x] Setas SVG na pré-visualização capturada.
- [x] Respeito às limitações e ao orçamento de busca configurados no Engine Lab.
- [x] Testes unitários para captura, localização sintética, FEN e inferência legal.
- [ ] GitHub Actions com TypeScript, ESLint e testes aprovados.
- [ ] Smoke test da engine e build de produção aprovados.
- [ ] Validação em navegadores desktop e temas reais diversos.

**Não considerar a implementação pronta para uso geral enquanto os itens pendentes não forem aprovados.**
\n\nO gerador e o treinador de bootstrap sintético estão em `scripts/generate-recognition-dataset.py` e `scripts/train-square-classifier.py`. O pipeline exporta ONNX, mas seus dados usam glifos vetoriais sintéticos e não são representativos dos temas reais. O CI valida a geração e o manifesto, não treina nem publica um modelo para produção. A inferência ONNX ainda não está conectada ao painel, pois fazê-lo sem modelo treinado em capturas reais produziria falsa confiança. Consulte `docs/SCREEN-RECOGNITION-MODEL-PIPELINE.md`.\n