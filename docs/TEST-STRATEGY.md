# Estratégia de testes e qualidade

## Objetivo
Detectar regressões funcionais e de integração antes do deploy, priorizando verificações determinísticas que rodam em GitHub Actions.

## Pirâmide de testes

| Camada | Ferramenta | Escopo | Bloqueia CI |
|---|---|---|---|
| Unitário | Vitest | regras, SAN/FEN/PGN, classificação, persistência e utilitários | Sim |
| Componente | Testing Library + Vitest | interação, estados, acessibilidade básica | Sim |
| Integração | Vitest + mocks controlados | UCI/Worker, storage, provedores e falhas | Sim |
| Engine smoke | Node + runtime WASM | inicialização, UCI, NNUE e bestmove real | Sim |
| E2E | Playwright | fluxos críticos em Chromium | Sim, quando configurado |
| Visual manual | revisão humana | composição, legibilidade e responsividade | Não bloqueia avanço por si só |

## Fluxos críticos E2E

1. Abrir o app no subpath do GitHub Pages.
2. Iniciar partida e executar lances legais/ilegais.
3. Desfazer, reiniciar e inverter orientação.
4. Importar/exportar FEN e PGN.
5. Iniciar/cancelar análise e validar resposta da engine.
6. Jogar contra a engine em ambos os lados.
7. Navegar em aberturas, repertório, puzzles e Academia.
8. Persistir preferências/progresso após recarregar.
9. Verificar layout em viewport móvel e desktop.
10. Criar/editar perfil local, persistir histórico de partidas concluídas, exportar e restaurar backup JSON e rejeitar backups inválidos.
11. Capturar tela, calibrar FEN, reconhecer posição legal e renderizar variantes MultiPV sem interagir com o site capturado.
10. Criar/editar perfil local, persistir histórico de partidas concluídas, exportar e restaurar backup JSON e rejeitar backups inválidos.

## Regras de qualidade

- TypeScript strict sem erros.
- ESLint sem erros.
- Testes automatizados verdes.
- Build de produção concluído.
- Nenhuma credencial nos bundles.
- Dependências e GitHub Actions auditáveis e fixadas.
- Testes de falhas: offline, timeout, worker indisponível, quota excedida, dados inválidos e rate limit.
- Testes de acessibilidade: teclado, foco, nomes acessíveis, contraste e movimento reduzido.

## Execução local

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## CI

O workflow deve executar as verificações de qualidade antes de publicar. O deploy só recebe o artefato produzido pelo job de qualidade. Pull requests executam qualidade sem publicar. A instalação deve ser reproduzível por lockfile versionado; a ausência de lockfile é falha de preparação a corrigir antes de aceitar alterações de dependências.

## Cobertura adicionada na Fase 2

- Perfis de rating por plataforma, limites e persistência do Engine Lab.
- Protocolo UCI: handshake, opções, bestmove, orçamento de profundidade/tempo e cancelamento.
- Seleção de lado humano e sincronização da orientação do tabuleiro.
- Fluxo de encerramento de partida e geração/cancelamento do relatório pós-partida.
- Resumo das métricas por cor e limites do índice interno.
- Workflow de aceite da Fase 2: 75 testes Vitest em 14 arquivos, smoke test real da engine, TypeScript strict, ESLint, build e deploy.
