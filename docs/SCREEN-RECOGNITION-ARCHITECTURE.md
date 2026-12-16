# Arquitetura: Screen Recognition para análise externa

**Status:** arquitetura e primeiro fluxo integrado implementados na branch de feature. Captura, calibração manual, classificador visual calibrado por amostras da posição inicial, inferência legal de até dois meios-lances, Stockfish MultiPV e setas SVG sobre a pré-visualização estão conectados. A robustez cross-theme e validação em navegadores reais ainda não estão certificadas.

## Objetivo e limites

Permitir que o Korczak Chess receba, com consentimento explícito, imagens de uma aba/janela/tela selecionada pelo usuário no navegador desktop. O processamento será local: captura -> localização do tabuleiro -> classificação das 64 casas -> validação/reconstrução FEN -> Stockfish 20dev -> linhas MultiPV -> setas no tabuleiro de análise.

O recurso é uma ferramenta de estudo/análise. Não deve fornecer assistência durante partidas competitivas quando isso contrariar as regras da plataforma. Não realiza cliques, movimentos, automação ou interação com Chess.com/Lichess.

## Diagrama

```text
Chess.com / Lichess / outra janela (selecionada pelo usuário)
                 |
       Browser getDisplayMedia()
                 |
     ScreenCaptureController (MediaStream)
                 |
     Frame sampler (canvas, downscale)
                 |
       Board Locator / Calibration
                 |
     64-square Piece Classifier
                 |
       Position Reconstructor
        - side to move (quando legível)
        - castling / en-passant (limitações)
        - move history inference
                 |
       FEN validator (chess.js)
                 |
      ExternalPositionSession
                 |
      UciEngine / Stockfish 20dev
                 |
        MultiPV + evaluation
                 |
      Arrow Overlay Renderer
```

## Camadas e contratos

### 1. Captura de tela

- Usa `navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })`.
- Só começa em resposta direta a uma ação do usuário, por exigência do navegador.
- Usuário escolhe aba, janela ou tela no seletor nativo.
- Nenhum áudio é solicitado.
- A aplicação não tenta contornar o seletor, permissões ou indicadores do navegador.
- Captura encerrada pelo usuário, pelo navegador ou pelo botão Encerrar deve liberar todas as tracks e callbacks.
- O fluxo de vídeo fica em memória; nenhum frame é enviado a servidor ou salvo por padrão.

### 2. Localização e calibração do tabuleiro

A primeira versão do reconhecedor deverá suportar tabuleiro visível, quadrado e com orientação configurável/identificável. O localizador detecta limites e grade 8x8. Se a confiança for baixa, pede calibração manual de dois cantos e orientação. Não deve adivinhar posição com confiança insuficiente.

### 3. Reconhecimento de peças

Classificador local por casa, com classes: vazio e 12 peças (brancas/pretas). O modelo deve ser treinado/testado em temas, escalas, antialiasing, peças e coordenadas variadas. Não acoplar o reconhecedor ao Chess.com ou Lichess: ambos são apenas fontes visuais.

### 4. Reconstrução FEN

Uma imagem isolada não contém necessariamente turno, roque, en-passant ou contador de lances. Portanto:
- Reconstruir o arranjo das peças a partir das 64 casas.
- Inferir mudanças entre frames e manter estado de sessão.
- Usar indicação visual do turno quando detectável.
- Inferir direitos de roque/en-passant somente a partir do histórico observado ou de entrada explícita.
- Validar cada posição com chess.js.
- Se o estado especial não puder ser conhecido, sinalizar FEN parcial/ambígua e pedir confirmação. Não inventar direitos de roque ou turno.

### 5. Análise e setas

Reutilizar o adaptador UCI e o mesmo binário Stockfish 20dev fixado no projeto. Não incluir uma segunda engine. Configurações de Skill/Elo, MultiPV, threads, hash e orçamento são compartilhadas com os limites do dispositivo. Para cada linha MultiPV, converter o primeiro UCI em origem/destino e desenhar uma seta com cor/espessura por rank. Atualizar apenas quando a posição reconhecida mudar e cancelar a busca anterior para evitar resultados obsoletos.

### 6. Segurança, privacidade e compatibilidade

- Requer contexto seguro (HTTPS/localhost) e suporte do navegador desktop a `getDisplayMedia`.
- Não assumir que todo navegador Chromium implementa a API.
- Sem APIs públicas de Chess.com/Lichess, sem scraping de rede, sem extensão e sem credenciais.
- Não enviar imagens, FENs ou partidas para backend.
- Indicador persistente de captura ativa e botão Encerrar.
- Não tentar ocultar indicadores nativos de compartilhamento.
- Captura interrompida quando a página perde o fluxo ou uma track termina.
- A aplicação deve tratar permissão negada, API ausente, aba fechada e falha de reprodução.
- O usuário deve usar o recurso apenas em estudo, análise pós-jogo ou ambientes onde assistência externa seja permitida.

## Estados da experiência

`idle -> requesting-permission -> capturing -> calibrating -> recognizing -> analyzing`

Estados de falha recuperáveis: `unsupported`, `permission-denied`, `capture-ended`, `unrecognized-board`, `ambiguous-position`, `engine-error`.

## Fases técnicas desta implementação externa

1. **Captura desktop:** API, ciclo de vida, liberação de recursos, status e pré-visualização. (Implementação inicial.)
2. **Calibração/localização:** localizar tabuleiro e orientar coordenadas.
3. **Classificador:** reconhecer as 13 classes por casa com score de confiança.
4. **Reconstrução:** detectar mudanças, turno e estado especial; validar FEN.
5. **Engine + overlay:** UCI Stockfish 20dev, MultiPV e setas.
6. **Robustez:** temas, escalas, rotação, perdas de frames, testes e documentação de compatibilidade.

## Critérios de aceite

- A captura só inicia por gesto explícito do usuário.
- O navegador apresenta seu seletor nativo de compartilhamento.
- O app não solicita áudio.
- Encerrar pelo app ou pelo navegador interrompe tracks e amostragem.
- Nenhum frame sai do dispositivo.
- A captura funciona independentemente da origem visual, sem API específica de provedor.
- Posições ambíguas nunca são enviadas silenciosamente à engine.
- Setas refletem as linhas MultiPV vigentes e desaparecem quando a posição muda ou a sessão termina.
- Não declarar reconhecimento/integração completa antes de validar peças, FEN, engine e overlay em testes automatizados e ambientes reais compatíveis.
