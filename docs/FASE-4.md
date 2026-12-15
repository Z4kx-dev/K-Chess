# Korczak Chess | Fase 4: conhecimento e treinamento

**Estado:** implementação concluída; validação automatizada final pendente.  
**Peso:** 20 pontos percentuais do projeto.  
**Escopo entregue:** enciclopédia curada de aberturas com códigos ECO, linhas principais e referências de variantes, repertório pessoal local, puzzles com integração Lichess, Puzzle Rush e Academia com progresso.

## 1. Enciclopédia de aberturas

Implementada em `src/learning/data.ts` e apresentada em `src/learning/LearningHub.tsx`.

- Catálogo inicial curado de 22 aberturas e sistemas comuns.
- Código ECO, família, descrição, linha principal em SAN, ideias estratégicas e referências a variantes.
- Busca por nome, ECO, família ou descrição.
- Filtro por família.
- A posição resultante da linha principal é reconstruída e validada com `chess.js`.
- As variantes são referências de estudo resumidas, não uma árvore exaustiva de todas as ramificações ECO.

## 2. Repertório pessoal

- Adicionar uma abertura como repertório de brancas ou pretas.
- Anotações livres por linha.
- Remoção de linhas e edição de anotações.
- Impede duplicar a mesma abertura para a mesma cor.
- Persistência local versionada em `localStorage`; não exige conta ou backend.

## 3. Puzzles e Puzzle Rush

Implementados em `src/learning/puzzles.ts`.

- Integração com os endpoints públicos de puzzle diário e próximo puzzle da API Lichess.
- Reconstrução do FEN a partir do PGN e do `initialPly` retornados pela API.
- Validação local de cada lance da solução antes de apresentar o exercício.
- Tabuleiro interativo por toque/clique, com seleção de peça e casas de destino.
- Respostas adversárias forçadas são reproduzidas automaticamente quando fazem parte da solução.
- Se a API estiver indisponível ou a rede falhar, dois exercícios locais de mate em um mantêm o treino disponível.
- Puzzle Rush de três minutos; uma resposta incorreta encerra a rodada.
- Rating interno próprio, iniciado em 800, com ajuste de +5 por acerto e -3 por erro, sequência atual, melhor sequência e recorde do Rush.
- O rating é local e não representa rating oficial Lichess, FIDE ou outro provedor.

A API Lichess documenta os endpoints de puzzles e a disponibilidade pública do conjunto de puzzles. A integração segue as orientações de uso: uma requisição por vez e espera de um minuto após HTTP 429. Fontes: https://lichess-org.github.io/api/ e https://lichess.org/page/api-tips.

## 4. Academia Korczak

- Oito aulas teóricas com conteúdo progressivo.
- Trilhas de fundamentos, aberturas, tática, estratégia e finais.
- Cada aula inclui uma pergunta de verificação com três alternativas e explicação da resposta.
- Uma aula é marcada como concluída ao acertar sua pergunta.
- Barra de progresso e seleção de aulas.
- Progresso salvo localmente, sem conta ou backend.

## 5. Persistência

Implementada em `src/learning/storage.ts`.

- Chave versionada `korczak-chess.learning.v1`.
- Salva repertório, anotações, aulas concluídas, rating e estatísticas de puzzles.
- Valida dados recuperados e retorna valores padrão quando o armazenamento está corrompido ou indisponível.

## 6. Testes e critérios de aceite

- [x] Catálogo com pelo menos 20 entradas ECO.
- [x] Validação automatizada das linhas SAN com `chess.js`.
- [x] Aulas com conteúdo, questionário e resposta correta definida.
- [x] Puzzles offline com solução legal e mate.
- [x] Reconstrução de posição a partir de PGN/ply e validação da solução Lichess.
- [x] Persistência e recuperação de progresso.
- [x] TypeScript strict.
- [x] ESLint.
- [ ] Vitest, build de produção e deploy GitHub Pages: aguardando resultado do workflow final.

## 7. Arquivos principais

- `src/learning/data.ts`
- `src/learning/storage.ts`
- `src/learning/puzzles.ts`
- `src/learning/LearningHub.tsx`
- `src/learning/data.test.ts`
- `src/learning/storage.test.ts`
- `src/learning/puzzles.test.ts`
- `src/app/App.tsx`
- `src/styles.css`

**Limites conhecidos:** o catálogo contém 22 aberturas selecionadas, não todas as linhas do código ECO; as variantes estão descritas como referências curtas; o modo online de puzzles depende da Lichess, com dois exercícios locais de contingência. Todo o progresso pessoal permanece no navegador e pode ser apagado pelo usuário ao limpar os dados locais do site.
