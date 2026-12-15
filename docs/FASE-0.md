# K-Chess | Fase 0: fundamentação e preparação

**Estado:** concluída após formalização dos contratos, estratégia de testes, inventário de dependências/licenças e decisões de arquitetura.  
**Escopo:** definição do produto, limites, arquitetura, stack, persistência, integrações, segurança, organização, qualidade e publicação.  
**A Fase 0 não entra no cálculo dos 100% de implementação.** As Fases 1 a 5 têm peso fixo de 20% cada.

## 1. Visão do produto

K-Chess é uma plataforma web de xadrez em português brasileiro, local-first e responsiva, reunindo jogo contra engine, análise, acompanhamento público de partidas, estudo de aberturas e treinamento.

### Objetivos
1. Jogar xadrez Standard offline contra Stockfish.
2. Analisar posições e partidas por FEN e PGN.
3. Acompanhar partidas públicas ao vivo em modo somente leitura.
4. Consultar aberturas, variantes e repertórios.
5. Resolver puzzles e acompanhar evolução tática.
6. Estudar por meio de uma academia com conteúdo teórico e prático.
7. Configurar força e orçamento de cálculo da engine.
8. Consultar perfil, estatísticas e histórico local conforme as fases de implementação.

### Fora do escopo inicial
- Aplicativo nativo para lojas.
- Servidor próprio de partidas multiplayer, pareamento competitivo ou torneios.
- Sincronização em nuvem e autenticação própria na primeira versão.
- Assistência de engine durante partidas competitivas de terceiros.
- Variantes além do xadrez Standard.

## 2. Público e experiência
- Idioma inicial: português brasileiro.
- Plataformas: navegadores modernos em celular e desktop.
- Tema inicial: dark premium, minimalista e tecnológico.
- Acessibilidade: teclado, foco visível, contraste, nomes acessíveis e movimento reduzido.
- Primeiro acesso sem cadastro.
- Coleta mínima de dados. Preferências e progresso permanecem no dispositivo enquanto não houver sincronização consentida.

## 3. Identidade visual

| Token | Valor | Uso |
|---|---|---|
| Background | `#111318` | Fundo principal |
| Surface | `#191D25` | Painéis |
| Secondary | `#242A35` | Superfícies elevadas |
| Gold accent | `#D7B875` | Ações e destaques |
| Success | `#72B99A` | Estados positivos |
| Error | `#DC7777` | Erros |
| Primary text | `#E7E9EF` | Texto principal |
| Secondary text | `#9299A8` | Texto auxiliar |

O tabuleiro admite personalização de cores, peças, coordenadas, orientação, destaques e animações.

## 4. Módulos e responsabilidades

| Código | Módulo | Responsabilidade |
|---|---|---|
| KC-01 | Home | Entrada e atalhos |
| KC-02 | Play | Tabuleiro e partidas contra IA |
| KC-03 | Live | Espectador público read-only |
| KC-04 | Analysis | Análise FEN/PGN |
| KC-05 | Openings | Enciclopédia e repertório |
| KC-06 | Puzzles | Treino tático |
| KC-07 | Academy | Aulas e progresso |
| KC-08 | Engine Lab | Configuração da engine |
| KC-09 | Profile | Perfil e estatísticas |
| KC-10 | Settings | Preferências |

A UI depende de serviços/contratos, nunca de detalhes internos do Worker, storage ou APIs externas. Não são permitidas dependências circulares.

## 5. Arquitetura e stack

### Hospedagem e execução
GitHub Pages é um host estático. A produção consiste em HTML, CSS, JavaScript, WASM e assets. Não há runtime Node persistente, banco de dados servidor ou rotas dinâmicas em produção.

### Stack adotada
- Vite: desenvolvimento e build estático.
- React e React DOM: interface.
- TypeScript strict: contratos e segurança de tipos.
- Tailwind CSS v4: estilos e responsividade.
- chess.js: regras, SAN, FEN e PGN.
- Tabuleiro React próprio: interação e acessibilidade.
- Stockfish 20dev WASM em Web Worker via UCI.
- Vitest, jsdom e Testing Library: testes unitários, componentes e integração.
- Playwright: E2E dos fluxos críticos.
- ESLint: análise estática.
- GitHub Actions: CI e deploy.

A escolha de Vite em relação ao requisito inicial Next.js está formalizada na [ADR 0002](decisoes/0002-stack-frontend.md). É uma exceção arquitetural deliberada para preservar a SPA já implementada e o hosting estático, não uma equivalência entre as tecnologias. Next.js também oferece exportação estática, mas seus recursos que dependem de servidor não estariam disponíveis no Pages.

## 6. Persistência e dados

### Estratégia
- localStorage: preferências pequenas e estado de aprendizagem/repertório atualmente implementado.
- IndexedDB: destino para coleções maiores, biblioteca de partidas e dados estruturados que excedam o uso adequado de localStorage.
- Exportação: PGN/FEN para partidas/posições e formato versionado para backup completo quando implementado.
- Backend futuro: adaptadores isolados para autenticação e sincronização, sem acoplar o domínio de xadrez ao fornecedor.

### Regras
- Versionar schema e migrar dados.
- Tratar armazenamento indisponível, quota excedida, dados inválidos e versões antigas.
- Não prometer persistência permanente: o navegador pode limpar dados.
- A UI acessa repositórios, nunca tabelas ou chaves diretamente.
- A implementação atual usa localStorage para preferências e aprendizagem. IndexedDB é uma decisão de arquitetura para coleções maiores, não uma funcionalidade já declarada como entregue.

## 7. Stockfish e Engine Lab
- Fixar commit/build da engine, WASM e NNUE.
- Distribuir assets localmente em `public/engines/`.
- Executar em Worker, com protocolo UCI tipado e cancelamento.
- Configurações: Skill Level 0–20, UCI_LimitStrength, UCI_Elo quando suportado, MultiPV, Depth, MoveTime, Threads e Hash.
- Perfis de uso: Casual, Treinamento, Competitivo, Análise profunda e Personalizado.

Skill Level não é rating oficial. Elo estimado exige calibração. Depth, tempo e recursos são orçamento de cálculo, não garantia de precisão.

A engine não pode bloquear a UI. Threads e memória devem respeitar o dispositivo. Falhas de WASM/Worker devem gerar estado recuperável e mensagem clara.

## 8. Regras de xadrez e formatos
- Primeira versão: Standard.
- chess.js valida regras no cliente.
- SAN: histórico; FEN: posição; PGN: partida.
- Importações são entradas não confiáveis: validar tamanho, sintaxe, sequência e posições.
- Preservar metadados PGN relevantes.
- Cobrir roque, en passant, promoção, xeque, mate, afogamento, empate e posições inválidas.
- Orientação visual nunca altera o estado interno.

## 9. Live e provedores externos
Live é somente leitura.

### Lichess e Chess.com
Usar somente fontes oficiais e compatíveis com o caso de uso. Antes de habilitar cada provedor, validar documentação, CORS, autenticação, limites e termos. Chess.com não é prometido até existir fonte técnica e juridicamente adequada.

### Regras comuns
- Nunca enviar lances ou comandos para partidas externas.
- Não oferecer engine durante partidas competitivas de terceiros.
- Identificar fonte e horário de atualização.
- Tratar atraso, desconexão, rate limit e dados ausentes.
- Não contornar autenticação, CORS ou controles de acesso.
- Falhas externas não podem impedir jogo e estudo locais.

## 10. Segurança, privacidade e licenças
- Nenhum segredo/token privado em código ou bundle frontend.
- Não armazenar credenciais de terceiros.
- Validar e limitar importações; não renderizar HTML não confiável.
- Dependências auditáveis, versões deliberadas e lockfile versionado.
- Actions com versões fixadas e permissões mínimas.
- Sem telemetria por padrão.
- Informar quando dados saem do dispositivo e solicitar consentimento quando necessário.
- Stockfish é GPL-3.0: cumprir disponibilização do código-fonte correspondente e avisos/licença ao distribuir binários derivados.
- Manter licenças de dependências e assets. Não usar peças, fontes, imagens, PGNs ou conteúdo didático sem licença compatível.
- A licença do código original K-Chess precisa ser escolhida antes de anunciar o projeto como open source.

Inventário detalhado: [Dependências e licenças](DEPENDENCIAS-E-LICENCAS.md).

## 11. Contratos entre módulos

Os contratos de ChessPosition, GameRecord, EngineConfig, EngineLine, AnalysisResult, OpeningEntry, PuzzleRecord, LiveGameSnapshot e AppError estão formalizados em [CONTRATOS.md](CONTRATOS.md).

Princípios:
- FEN/SAN/PGN são formatos de intercâmbio, não estado de UI.
- Avaliações indicam lado, unidade/tipo e profundidade.
- Provedores externos são normalizados por adaptadores.
- Alterações incompatíveis exigem versão de contrato e testes.
- Erros são normalizados e carregam código, origem e possibilidade de retry.

## 12. Estrutura do repositório

```text
K-Chess/
├── .github/workflows/       # CI e deploy Pages
├── docs/
│   ├── decisoes/            # ADRs
│   ├── FASE-0.md
│   ├── ARQUITETURA.md
│   ├── CONTRATOS.md
│   ├── TEST-STRATEGY.md
│   ├── DEPENDENCIAS-E-LICENCAS.md
│   └── ROADMAP.md
├── licenses/                # Licenças e patches de terceiros
├── public/engines/          # Worker e artefatos locais da engine
├── scripts/                 # Build e smoke tests
├── src/
│   ├── app/ chess/ engine/ analysis/ live/ learning/ lib/ test/
│   └── styles.css
├── site/                    # Página de infraestrutura/placeholder
├── package.json
├── tsconfig*.json
└── vite.config.ts
```

A estrutura reflete o repositório real; diretórios só são criados quando há código ou responsabilidade concreta.

## 13. CI/CD e publicação
O workflow `.github/workflows/pages.yml` executa qualidade, smoke test da engine, build e deploy do artefato estático para GitHub Pages. Pull requests executam qualidade sem publicar. O job de deploy recebe somente artefato produzido pelo job de qualidade.

Permissões: `contents: read` no job de qualidade e `pages: write` + `id-token: write` somente no deploy. Concorrência impede publicações conflitantes. O caminho base do projeto deve funcionar sob `/K-Chess/`.

A instalação reproduzível requer lockfile npm versionado e `npm ci`. A ausência atual de lockfile deve ser resolvida antes da próxima alteração de dependências; não se deve alegar que `npm install` sem lockfile é instalação reproduzível.

## 14. Estratégia de qualidade

A estratégia completa e os fluxos críticos estão em [TEST-STRATEGY.md](TEST-STRATEGY.md).

Critérios:
- Unitários para domínio e utilitários.
- Componentes para interações e estados.
- Integração para UCI/Worker, storage e provedores.
- Smoke test real de Stockfish WASM/UCI/NNUE.
- E2E Playwright para fluxos críticos.
- Regressão móvel/desktop, teclado, contraste e movimento reduzido.
- Falhas offline, timeout, quota, Worker ausente, dados inválidos e rate limit.

Inspeção visual manual não bloqueia o avanço quando validações automatizadas adequadas existem.

## 15. Critérios de aceite da Fase 0

- [x] Visão, objetivos e exclusões definidos.
- [x] Idioma, plataformas e experiência inicial definidos.
- [x] Identidade visual e tokens definidos.
- [x] Módulos e responsabilidades definidos.
- [x] Hospedagem estática e arquitetura local-first decididas.
- [x] Stack real e exceção Next.js/Vite formalmente registradas.
- [x] Estratégia de persistência e limites atuais documentados.
- [x] Contratos entre módulos formalizados.
- [x] Stockfish/WASM/UCI e orçamento de recursos definidos.
- [x] Integrações externas e limites documentados.
- [x] Segurança, privacidade e licenças inventariadas.
- [x] Estrutura do repositório documentada.
- [x] CI/CD, permissões e deploy descritos.
- [x] Estratégia de testes e critérios de qualidade definidos.
- [x] Roadmap e pesos das Fases 1 a 5 documentados.

## 16. Trabalho reservado às fases de implementação

A Fase 0 define os contratos e critérios. Não declara como implementados os recursos que pertencem às fases de produto: E2E Playwright, migração de coleções para IndexedDB, backup completo, autenticação, sincronização e demais entregáveis de fases posteriores.

**Conclusão:** a fundamentação está concluída documentalmente. A conformidade da stack foi resolvida por ADR explícita que mantém Vite, divergindo do requisito inicial Next.js. O lockfile permanece um bloqueio de reprodutibilidade a resolver antes da próxima alteração de dependências e não deve ser escondido como concluído.
