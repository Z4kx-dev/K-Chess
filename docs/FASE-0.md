# K-Chess | Fase 0: fundamentação e preparação

**Estado:** concluída documentalmente e com infraestrutura inicial versionada.  
**Escopo:** decisões de produto, arquitetura, tecnologias, segurança, integrações, organização, publicação e critérios para iniciar a implementação.  
**A Fase 0 não entra no cálculo dos 100% de desenvolvimento.** As Fases 1 a 5 representam 20% cada.

## 1. Visão e objetivo

K-Chess é uma plataforma web de xadrez que reúne jogo contra engine, análise, acompanhamento público de partidas, conhecimento de aberturas e treinamento. A experiência deve ser utilizável em celular e desktop, com foco inicial no português brasileiro e funcionamento local sempre que possível.

### Objetivos do produto

1. Jogar xadrez Standard offline contra Stockfish.
2. Analisar posições e partidas por FEN e PGN.
3. Acompanhar partidas públicas ao vivo de fontes compatíveis, somente como espectador.
4. Consultar uma enciclopédia de aberturas, variantes e repertórios.
5. Resolver puzzles e acompanhar evolução tática.
6. Estudar por meio de uma academia com conteúdo teórico e prático.
7. Ajustar a força e os parâmetros de análise da engine.
8. Consultar perfil, estatísticas e histórico local.

### Fora do escopo inicial

- Aplicativo nativo para lojas.
- Servidor próprio de partidas multiplayer.
- Pareamento competitivo, ranking global ou torneios hospedados pelo K-Chess.
- Sincronização em nuvem ou autenticação própria.
- Assistência de engine durante partidas competitivas de terceiros.
- Variantes de xadrez além de Standard na primeira versão.

## 2. Público, idioma e experiência

- Idioma inicial: português brasileiro.
- Layout: responsivo para celular e desktop.
- Tema inicial: Dark premium, minimalista e tecnológico.
- Acessibilidade: navegação por teclado, foco visível, contraste adequado, rótulos acessíveis e respeito a preferências de movimento reduzido.
- Primeira experiência: visitante, sem cadastro obrigatório.
- Dados pessoais: minimizar coleta; preferências e progresso permanecem no dispositivo na primeira versão.

## 3. Identidade visual

Paleta inicial de referência:

| Token | Cor | Uso |
|---|---|---|
| Background | `#111318` | Fundo principal |
| Surface | `#191D25` | Painéis e cartões |
| Secondary | `#242A35` | Superfícies elevadas |
| Gold accent | `#D7B875` | Ações e destaques |
| Success | `#72B99A` | Estados positivos |
| Error | `#DC7777` | Erros e alertas |
| Primary text | `#E7E9EF` | Texto principal |
| Secondary text | `#9299A8` | Texto auxiliar |

O tabuleiro deverá permitir personalização de cores, conjunto de peças, coordenadas, orientação, destaques e animações. A paleta é uma base de design tokens, não uma limitação para temas futuros.

## 4. Módulos funcionais

| Código | Módulo | Responsabilidade |
|---|---|---|
| KC-01 | Home | Entrada, atalhos e visão geral |
| KC-02 | Play | Tabuleiro e partidas contra IA |
| KC-03 | Live | Espectador de partidas públicas |
| KC-04 | Analysis | Análise de FEN/PGN e posições |
| KC-05 | Openings | Enciclopédia e repertórios |
| KC-06 | Puzzles | Treino tático e desafios |
| KC-07 | Academy | Aulas, trilhas e progresso |
| KC-08 | Engine Lab | Configuração e testes da engine |
| KC-09 | Profile | Perfil e estatísticas locais |
| KC-10 | Settings | Preferências e personalização |

Os módulos serão construídos progressivamente. A arquitetura deverá evitar dependências circulares e manter regras de xadrez, interface e engine desacopladas.

## 5. Arquitetura aprovada

### Modelo de hospedagem

GitHub Pages é hospedagem estática. Portanto, a aplicação será uma SPA compilada para arquivos estáticos. O navegador executa a lógica localmente. Não será pressuposto que GitHub Pages execute Node.js, rotas de servidor ou processos persistentes.

### Stack

- Vite: desenvolvimento e build estático.
- React: interface.
- TypeScript com modo strict: tipagem e segurança de código.
- Tailwind CSS: sistema visual e responsividade.
- shadcn/ui: componentes selecionados quando agregarem valor; não será uma dependência obrigatória para toda a interface.
- chess.js: regras, validação de lances, SAN, FEN e PGN.
- Tabuleiro React próprio: controle de interação, acessibilidade e identidade visual.
- Stockfish 20dev WASM: engine executada em Web Worker via UCI.
- Vitest: testes unitários e de integração.
- Playwright: testes de fluxo no navegador.
- ESLint: análise estática.
- GitHub Actions: CI e deploy.

As versões exatas das dependências serão fixadas no início da Fase 1 e mantidas pelo lockfile. Não usar dependências flutuantes em produção.

### Persistência local

- localStorage: preferências pequenas, tema e configurações.
- IndexedDB: partidas, análises, repertórios, puzzles e progresso.
- Importação/exportação: PGN e FEN.
- Backup local: exportação dos dados em formato versionado e documentado.

A aplicação deve lidar com armazenamento indisponível, quota excedida, dados inválidos e migrações de schema. Dados importantes não devem depender exclusivamente de localStorage.

### Backend futuro

Autenticação, sincronização entre dispositivos, perfis remotos e serviços compartilhados poderão ser integrados futuramente por uma camada de serviços. O núcleo local não deverá depender dessa futura infraestrutura.

## 6. Stockfish e Engine Lab

- Fixar uma build/commit específico do Stockfish 20dev. Não apontar produção para uma versão flutuante.
- Servir os arquivos JS/WASM localmente em `public/engines/`.
- Executar a engine em Web Worker para não bloquear a interface.
- Comunicar-se pelo protocolo UCI.
- Validar carregamento, inicialização, encerramento, mensagens inesperadas e cancelamento de análise.
- Configurações planejadas: Skill Level (0–20), UCI_LimitStrength, UCI_Elo quando suportado pela build, MultiPV, Depth, MoveTime, Threads e Hash.
- Perfis: Casual, Treinamento, Competitivo, Análise profunda e Personalizado.

**Precisão conceitual:** Skill Level 0–20 é uma escala interna da engine, não uma escala de rating oficial. Elo estimado é aproximação que exige calibração por partidas de teste. Depth, tempo e recursos representam orçamento de cálculo, não uma promessa de percentual de acerto.

### Desempenho

- Engine não pode bloquear renderização nem interação.
- Respeitar limites de memória e threads do dispositivo.
- Começar com configuração conservadora em dispositivos móveis.
- Permitir cancelar análises e liberar workers.
- Tratar ausência de suporte a WASM ou falha de carregamento com mensagem clara.

## 7. Regras de xadrez e dados

- Primeira versão: xadrez Standard.
- chess.js será a fonte de validação das regras no cliente.
- SAN para histórico legível; FEN para estado de posição; PGN para partidas.
- Não confiar em FEN/PGN importados: validar formato, limites de tamanho e sequência de lances.
- Preservar metadados relevantes ao importar/exportar PGN.
- Testar xeque, xeque-mate, afogamento, roque, en passant, promoção, empate e posições inválidas.
- Orientação do tabuleiro não pode alterar a representação interna da posição.

## 8. Live e integrações externas

O módulo Live é espectador somente leitura.

### Lichess

Usar apenas endpoints oficiais adequados a dados públicos e compatíveis com o caso de uso. Antes da implementação, validar documentação atual, autenticação exigida, CORS, limites de requisição e termos de uso. Respeitar limites, aplicar backoff e evitar polling agressivo.

### Chess.com

Não prometer cobertura universal de partidas ao vivo. A implementação depende da existência de uma fonte oficial adequada, acessível no navegador e compatível com os termos da plataforma. Validar a viabilidade técnica e jurídica antes de habilitar o provedor.

### Regras comuns

- Não enviar lances para plataformas externas.
- Não oferecer engine ou assistência durante partidas próprias/competitivas.
- Exibir origem e estado da conexão.
- Tratar desconexão, atraso, dados incompletos, rate limit e indisponibilidade.
- Não contornar CORS, autenticação ou controles de acesso.
- Integrações externas não podem impedir o uso dos módulos offline.

## 9. Segurança e privacidade

- Nenhuma chave secreta ou token privado no frontend.
- Não armazenar credenciais de terceiros.
- Validar e limitar dados importados.
- Evitar HTML não confiável e conteúdo executável em PGN/metadados.
- Dependências auditáveis e lockfile versionado.
- Permissões mínimas no GitHub Actions.
- Usar versões fixadas de actions, atualizando-as de forma revisada.
- Não coletar telemetria por padrão.
- Explicar claramente quando dados saem do dispositivo para acessar uma integração externa.
- Não enviar partidas ou progresso a serviços externos sem consentimento explícito.

## 10. Licenças e atribuições

- Stockfish é distribuído sob GPLv3. Se binários WASM/JS derivados ou distribuídos forem incluídos, cumprir as condições aplicáveis da GPLv3, incluindo disponibilização do código-fonte correspondente, avisos, licença e informações de build necessárias.
- Manter avisos de copyright e licenças de dependências de terceiros.
- Não copiar conjuntos de peças, fontes, imagens, bases de partidas ou conteúdo didático sem licença compatível.
- A licença do código original do K-Chess deverá ser escolhida e adicionada antes de uma distribuição pública funcional. Até essa decisão, não presumir que o código do projeto é open source sob uma licença específica.

## 11. Estrutura de diretórios planejada

```text
K-Chess/
├── .github/
│   └── workflows/
│       └── pages.yml
├── docs/
│   ├── decisoes/
│   │   └── 0001-hospedagem-estatica.md
│   ├── FASE-0.md
│   ├── ARQUITETURA.md
│   └── ROADMAP.md
├── public/
│   └── engines/
├── site/
│   └── index.html
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── chess/
│   ├── engine/
│   ├── data/
│   ├── hooks/
│   ├── services/
│   ├── styles/
│   └── test/
├── tests/
├── .editorconfig
├── .gitignore
├── CONTRIBUTING.md
├── README.md
└── SECURITY.md
```

A estrutura é um mapa-alvo. Diretórios de código serão criados conforme os módulos entrarem em implementação, evitando pastas vazias sem propósito.

## 12. CI/CD e GitHub Pages

O workflow versionado em `.github/workflows/pages.yml` publica a pasta `site/` no GitHub Pages em pushes para `main` e por acionamento manual. A página provisória é um marcador de infraestrutura, não a aplicação final.

Quando o build Vite for introduzido na Fase 1, o workflow será atualizado para executar instalação reproduzível, lint, typecheck, testes, build e publicação do diretório `dist/`.

Permissões do workflow devem ser mínimas: `contents: read` e `pages: write`, `id-token: write` apenas no job de deploy. Concorrência deve impedir deploys simultâneos conflitantes.

**Ação administrativa:** confirmar em Settings → Pages que a fonte de publicação é GitHub Actions caso o primeiro deploy solicite habilitação. A configuração de repositório não pode ser presumida apenas pela existência do arquivo YAML.

## 13. Estratégia de qualidade

- Testes unitários para regras, conversões FEN/PGN, armazenamento e utilitários.
- Testes de integração para comunicação UCI e ciclo de vida do Worker.
- Testes E2E para navegação, partida, importação/exportação e configurações.
- Testes de regressão em viewport móvel e desktop.
- Verificar teclado, leitor de tela, contraste e movimento reduzido.
- Testar cenários offline e falhas de integração.
- Build reprodutível em CI.

Testes que dependam de inspeção visual manual não bloqueiam a sequência de desenvolvimento quando houver validação automatizada suficiente. Feedback visual poderá ser incorporado em ciclos posteriores.

## 14. Critérios de aceite da Fase 0

- [x] Escopo do produto e exclusões definidos.
- [x] Idioma, plataformas e experiência inicial definidos.
- [x] Módulos funcionais mapeados.
- [x] Stack técnica e arquitetura compatíveis com GitHub Pages.
- [x] Estratégia local-first e persistência definida.
- [x] Estratégia Stockfish/WASM/UCI documentada.
- [x] Integrações Live delimitadas e riscos registrados.
- [x] Segurança, privacidade e licenças documentadas.
- [x] Estrutura de diretórios planejada.
- [x] Roadmap das Fases 1 a 5 e pesos definidos.
- [x] README, contribuição e segurança registrados no repositório.
- [x] Workflow inicial de publicação versionado.
- [x] Página provisória para validar a infraestrutura criada.

## 15. Pendências que pertencem às fases seguintes

- Instalar e fixar dependências do frontend: Fase 1.
- Implementar tabuleiro e regras: Fase 1.
- Obter e fixar artefatos Stockfish e cumprir distribuição GPLv3: Fase 2.
- Validar e implementar provedores Live: Fase 3.
- Criar conteúdo de aberturas, puzzles e aulas: Fase 4.
- Implementar perfil local, backup e otimização final: Fase 5.

Essas pendências não impedem a conclusão da fundamentação. Elas são trabalho de implementação e validação das fases correspondentes.

---

**Conclusão:** a Fase 0 está concluída quando este documento e os arquivos de preparação estiverem presentes na branch principal. Isso não significa que o produto esteja implementado ou publicado em sua versão final.
