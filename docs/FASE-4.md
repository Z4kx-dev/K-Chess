# Korczak Chess | Fase 4: Academia e conhecimento enxadrístico

**Estado:** aceita, 20/20 PE concluídos.  
**Peso oficial:** 20% do esforço total de implementação.  
**Progresso acumulado após aceite:** 80% (Fases 1 a 4).  
**Próxima fase:** Fase 5, últimos 20%.

A Fase 4 foi auditada contra o inventário aprovado em `docs/PLANO-ESFORCO.md`. Os pesos originais foram preservados, sem transferir tarefas ou esforço para a Fase 5.

## Distribuição oficial e aceite

| ID | Entrega | Critério de aceite | PE aceitos |
|---|---|---|---:|
| F4.01 | Enciclopédia e ECO | Catálogo curado, classificação e linhas legais | 2,0/2,0 |
| F4.02 | Árvore de variantes | Árvore navegável, ramificações e transposições identificadas | 2,5/2,5 |
| F4.03 | Repertórios | Organização por cor, notas e persistência | 2,0/2,0 |
| F4.04 | Estudos e reprodução | Linhas reproduzíveis e controles de navegação | 2,0/2,0 |
| F4.05 | Banco de puzzles | Fonte pública, validação e fallback | 2,0/2,0 |
| F4.06 | Táticas temáticas | Categorias, filtro e explicações | 1,5/1,5 |
| F4.07 | Rating de puzzles | Atualização, limites e regras transparentes | 1,5/1,5 |
| F4.08 | Puzzle Rush | Temporizador, pontuação, fim de rodada e recordes | 2,0/2,0 |
| F4.09 | Academia | Aulas, trilhas, conteúdo e avaliações | 2,5/2,5 |
| F4.10 | Competências e progresso | Indicadores individuais, persistência e testes | 2,0/2,0 |
| **Total** | | | **20,0/20,0** |

## 1. Enciclopédia de aberturas e ECO | F4.01

Implementada em `src/learning/data.ts` e apresentada em `src/learning/LearningHub.tsx`.

- 22 aberturas e sistemas selecionados.
- Nome, código ECO, família, descrição, linha principal em SAN, ideias estratégicas e variantes.
- Busca por nome, ECO, família e descrição.
- Filtro por família.
- Validação de todas as linhas SAN com `chess.js`.

O catálogo é curado para estudo e não pretende ser uma base exaustiva de todas as posições ECO.

## 2. Árvore interativa de variantes e transposições | F4.02

Implementada em `src/learning/study-data.ts` e `src/learning/StudyExplorer.tsx`.

- Árvore visual navegável conectada ao explorador de estudos.
- Prefixos SAN compartilhados e ramificações alternativas.
- Selecionar um nó escolhe a linha compatível e sincroniza o tabuleiro e o meio-lance.
- Transposições detectadas por identidade de posição: peças, lado a mover, direitos de roque e alvo en passant. Contadores de meio-lance e número completo do lance não alteram a identidade.
- Marcador visual para posições alcançáveis por ordens diferentes de lances.
- Teste com duas ordens legais distintas que chegam à mesma posição.

## 3. Repertório pessoal | F4.03

- Adicionar aberturas ao repertório de brancas ou pretas.
- Anotações editáveis por linha.
- Remoção de entradas.
- Bloqueio de duplicação da mesma abertura para a mesma cor.
- Persistência local versionada e restauração após recarregar a aplicação.

## 4. Estudos e reprodução | F4.04

- 13 linhas selecionadas, distribuídas entre 10 aberturas.
- Reprodução SAN validada com `chess.js`.
- Tabuleiro sincronizado com o meio-lance selecionado.
- Lista de lances com seleção direta.
- Controles de início, anterior e próximo.
- Reconstrução da posição em FEN e exportação de PGN pela camada de dados.
- Árvore de variantes integrada ao mesmo explorador.

## 5. Banco de puzzles | F4.05

Implementado em `src/learning/puzzles.ts`.

- Puzzle diário e próximo puzzle da API pública Lichess.
- Reconstrução da posição a partir do PGN e do `initialPly`.
- Validação local de todos os lances da solução antes da exibição.
- Tabuleiro interativo por toque e clique.
- Respostas adversárias da solução reproduzidas automaticamente.
- Fallback offline com dois exercícios legais de mate em um.
- Timeout, erros HTTP, serialização de requisições e cooldown compartilhado de 60 segundos após HTTP 429.

O serviço externo é somente leitura e pode estar indisponível. O fallback local garante que o treino básico continue acessível.

## 6. Táticas temáticas e filtro | F4.06

Oito categorias com descrição e acesso ao treino temático Lichess:

1. Xeque-mate.
2. Garfo.
3. Cravada.
4. Espeto.
5. Ataque descoberto.
6. Promoção.
7. Defesa e desvio.
8. Finais.

- Mapeamento dos temas originais do puzzle para categorias legíveis.
- Filtro local do catálogo de categorias.
- Link para o treino correspondente no Lichess.
- Tema não reconhecido é apresentado como “Tática geral”, sem inventar metadados.

## 7. Rating de puzzles | F4.07

- Rating interno inicial de 800.
- +5 por solução correta e -3 por erro.
- Limites entre 100 e 3000.
- Registro de tentativas, puzzles resolvidos e sequência atual/melhor.
- Valores persistidos localmente.

Esse rating é uma métrica própria do Korczak Chess, não equivale a rating FIDE, Chess.com ou Lichess.

## 8. Puzzle Rush | F4.08

- Rodada de três minutos.
- Pontuação por puzzle resolvido.
- Erro encerra a rodada.
- Encerramento manual e término por tempo.
- Melhor pontuação salva no progresso.
- Tabuleiro bloqueado quando a rodada termina, evitando pontuação após o encerramento.

## 9. Academia e aulas | F4.09

- Oito aulas teóricas progressivas.
- Conteúdo de fundamentos, aberturas, tática, estratégia e finais.
- Trilhas por competência.
- Questionário de verificação em cada aula.
- Explicação após resposta correta.
- Aula só é marcada como concluída após resposta correta.
- Navegação entre aulas e indicação de duração.

## 10. Competências, progresso e persistência | F4.10

- Progresso geral da Academia.
- Indicadores individuais por categoria de competência.
- Persistência de aulas concluídas, repertório, rating, tentativas, sequências e recorde do Rush.
- Chave versionada `korczak-chess.learning.v1`.
- Validação dos dados recuperados e recuperação para valores padrão quando o armazenamento está corrompido ou indisponível.

A persistência permanece local no navegador. Conta, sincronização entre dispositivos e banco definitivo pertencem à Fase 5.

## 11. Testes e aceite final

Cobertura automatizada para:
- validade ECO e SAN das aberturas;
- construção de árvores, ramificações, transposições e navegação;
- reprodução das 13 linhas;
- importação e validação de puzzles;
- fallback offline e rate limit compartilhado;
- filtro tático;
- adição de repertório e persistência de notas;
- conclusão de aulas e progresso por competência;
- solução de puzzle, rating e bloqueio do Puzzle Rush após encerramento.

**Workflow:** [49536836205](https://github.com/Z4kx-dev/K-Chess/actions/runs/49536836205)  
**Commit validado:** `02bbeeffa15b78d54804a884acf902dc584193da`  
**Resultado:** 96/96 testes em 19 arquivos; TypeScript strict, ESLint, Stockfish UCI smoke test, build de produção, artefato Pages e deploy aprovados.  
**Artefato Pages:** 97.234.067 bytes.

## Limitações transparentes

- As 22 aberturas são uma seleção didática, não uma enciclopédia ECO exaustiva.
- As 13 linhas de estudo são selecionadas, não uma coleção completa de partidas profissionais comentadas.
- O banco de puzzles online depende da API Lichess; o fallback offline contém dois mates em um.
- O rating e o Puzzle Rush são métricas locais próprias.
- Repertório, rating e progresso não são sincronizados entre dispositivos. Isso está reservado à Fase 5.

**Aceite:** Fase 4 concluída, 20/20 PE. Nenhum item foi deslocado para a Fase 5.
