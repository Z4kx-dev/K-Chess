# Korczak Chess | Fase 4: Academia e conhecimento enxadrístico

**Peso oficial:** 20% do esforço total de implementação.  
**Estado:** concluída e validada, 100%.  
**Progresso total aprovado do projeto:** 80%.  
**Fase seguinte:** Fase 5, últimos 20%.

## Distribuição interna do esforço

| Entrega | Peso |
|---|---:|
| Enciclopédia e classificação ECO | 2,5 |
| Variantes em árvore e reprodução de estudos | 4,0 |
| Repertório pessoal | 2,0 |
| Banco de puzzles e validação | 3,5 |
| Categorias temáticas de tática | 2,0 |
| Rating e Puzzle Rush | 2,0 |
| Academia e competências individuais | 3,0 |
| Persistência e recuperação | 1,0 |
| **Total** | **20,0** |

## 1. Enciclopédia de aberturas e ECO

Implementada em src/learning/data.ts e apresentada em src/learning/LearningHub.tsx.

- Catálogo curado com 22 aberturas e sistemas comuns.
- Código ECO, família, descrição, linha principal em SAN, ideias estratégicas e variantes de referência.
- Busca por nome, código ECO, família ou descrição.
- Filtro por família.
- Reconstrução e validação das linhas com chess.js.

O catálogo é curado, não uma base exaustiva de todos os códigos ECO.

## 2. Árvore de variantes e reprodução de estudos

Implementada em src/learning/study-data.ts e src/learning/StudyExplorer.tsx.

- 13 linhas de estudo reproduzíveis, distribuídas entre 10 aberturas.
- Árvore de variantes com prefixos compartilhados e ramificações alternativas.
- Navegação agrupada por abertura e variante.
- Tabuleiro sincronizado com o lance selecionado.
- Controles de início, lance anterior, próximo lance e seleção direta de um lance SAN.
- Reconstrução de FEN/PGN e validação dos lances com chess.js.
- Testes para legalidade das linhas, navegação e ramificações da árvore.

## 3. Repertório pessoal

- Adicionar uma abertura ao repertório de brancas ou pretas.
- Notas editáveis por linha.
- Remoção de entradas.
- Bloqueio de duplicação da mesma abertura para a mesma cor.
- Persistência local versionada.

## 4. Banco de puzzles

Implementado em src/learning/puzzles.ts.

- Integração com puzzle diário e próximo puzzle da API pública Lichess.
- Reconstrução da posição usando PGN e initialPly.
- Validação local de cada lance da solução antes de exibir o puzzle.
- Tabuleiro interativo por toque/clique.
- Respostas adversárias da linha de solução reproduzidas automaticamente.
- Fallback offline local quando a API ou a rede falhar.
- Rating da posição e temas originais preservados.

A contingência offline contém dois puzzles simples de mate em um; o banco online é fornecido pela Lichess. A integração respeita os limites de uso, com uma requisição por vez e espera após HTTP 429.

## 5. Categorias temáticas de tática

Implementadas em src/learning/tactics.ts.

Oito grupos legíveis são apresentados na área de puzzles:

1. Xeque-mate.
2. Garfo.
3. Cravada.
4. Espeto.
5. Ataque descoberto.
6. Promoção.
7. Defesa e desvio.
8. Finais.

Os temas retornados pela Lichess são classificados sem substituir nem inventar os metadados originais. Cada categoria oferece acesso ao treino temático correspondente na Lichess. Quando o puzzle não contém uma etiqueta reconhecida, a interface informa “Tática geral”.

## 6. Rating e Puzzle Rush

- Rating interno inicial de 800.
- +5 por solução correta e -3 por erro.
- Limites de rating entre 100 e 3000.
- Sequência atual, melhor sequência e total de tentativas.
- Puzzle Rush de três minutos.
- Um erro encerra a rodada.
- Recorde pessoal persistido localmente.

O rating é próprio do Korczak Chess e não equivale a rating FIDE, Lichess ou Chess.com.

## 7. Academia e competências individuais

- Oito aulas teóricas progressivas.
- Trilhas de fundamentos, aberturas, tática, estratégia e finais.
- Questões de verificação com explicação.
- Conclusão de aula mediante resposta correta.
- Progresso geral e indicadores por competência.
- Aulas selecionáveis e navegação para a próxima aula.
- Progresso persistido localmente.

## 8. Persistência

Implementada em src/learning/storage.ts.

- Chave versionada korczak-chess.learning.v1.
- Repertório, anotações, aulas concluídas, rating e estatísticas de puzzles.
- Validação de dados recuperados.
- Recuperação segura para valores padrão quando o armazenamento está corrompido ou indisponível.

## 9. Testes e critérios de aceite

- [x] Catálogo com mais de 20 aberturas.
- [x] Linhas SAN do catálogo validadas com chess.js.
- [x] Árvore com prefixos compartilhados e ramificações.
- [x] 13 linhas de estudo reproduzíveis e verificadas.
- [x] Testes de navegação e reconstrução de posições.
- [x] Oito categorias temáticas com mapeamento testado.
- [x] Puzzles online validados e fallback offline disponível.
- [x] Aulas, questionários e progresso por competência.
- [x] Persistência e recuperação de progresso.
- [x] TypeScript strict.
- [x] ESLint.
- [x] Vitest: 52 testes em 11 arquivos aprovados.
- [x] Stockfish 20dev UCI smoke test.
- [x] Build de produção.
- [x] Artefato GitHub Pages enviado.
- [x] Jobs quality e deploy concluídos com sucesso.

## 10. Execução final de CI

- Workflow run: https://github.com/Z4kx-dev/K-Chess/actions/runs/49523788906
- Commit de código validado: 5de786954573faf191316a338551610b07dbf110.
- Testes: 52/52 em 11 arquivos.
- Stockfish smoke test: bestmove a2a3 ponder a7a6.
- TypeScript strict, ESLint e build de produção: sucesso.
- Artefato github-pages: 97.233.839 bytes.
- Jobs quality e deploy: sucesso.

O deploy do artefato foi concluído pelo GitHub Actions. A URL pública final não foi verificada separadamente neste registro.

## 11. Arquivos principais

- src/learning/data.ts
- src/learning/study-data.ts
- src/learning/study-data.test.ts
- src/learning/StudyExplorer.tsx
- src/learning/tactics.ts
- src/learning/tactics.test.ts
- src/learning/storage.ts
- src/learning/puzzles.ts
- src/learning/LearningHub.tsx
- src/styles.css

## Limitações transparentes

- As 22 aberturas formam uma seleção didática, não uma enciclopédia ECO exaustiva.
- As 13 linhas de estudo são linhas selecionadas, não uma base profissional completa de partidas comentadas.
- O banco online depende da disponibilidade e dos limites da API Lichess.
- O fallback local contém dois exercícios de mate em um.
- O rating, repertório e progresso permanecem no navegador, sem conta ou sincronização entre dispositivos.
