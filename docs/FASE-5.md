# Fase 5 | Conta, estatísticas e finalização

**Estado desta entrega: implementação parcial, aguardando aceite integral.**  
**Escopo reservado: 20 PE.** Nenhum PE foi transferido de outras fases.

## Entregas implementadas nesta branch

### Perfil local
- Área Conta integrada à navegação principal.
- Criação e edição de nome de exibição.
- Identificador local e datas de criação/atualização.
- Não solicita senha nem apresenta o perfil local como autenticação.

### Persistência e backup
- Repositório versionado korczak-chess-account, com IndexedDB como armazenamento principal.
- Fallback localStorage para navegadores sem IndexedDB ou em caso de falha de abertura/escrita.
- Migração oportunista do formato local legado para IndexedDB.
- Exportação JSON e restauração com validação de versão, estrutura, quantidade e tamanho dos registros.
- Limpeza explícita dos dados locais com confirmação.

### Histórico e estatísticas
- Registro automático de partidas encerradas, sem duplicar o mesmo PGN.
- Data, resultado, PGN e contagem exata de meios-lances, calculada a partir do PGN quando ele é válido.
- Resumo de partidas registradas, partidas decisivas e empates.
- Histórico recente e backup exportável.

### Segurança e experiência
- Nenhum segredo ou credencial foi introduzido no bundle.
- Importação de backup é validada antes de persistir.
- Aviso explícito de que perfil e dados são locais, sem autenticação ou sincronização.
- Layout responsivo para a área de conta.
- Testes unitários do fallback de persistência e validação de backup.\n- Testes de componente para edição de perfil, registro de partidas, contagem de meios-lances e prevenção de duplicação dentro da mesma sessão.

## Limitações que impedem declarar 20/20 PE

O deploy publicado continua sendo uma SPA estática no GitHub Pages. Existe um Web Service Render chamado `K-Chess`, mas ele ainda não concluiu um deploy funcional: o comando de build atual chama `prepare:engine`, que exige os binários Stockfish 20dev e NNUE gerados pelo workflow GitHub Actions. O processo de build dessa engine não foi reproduzido no serviço Render.\n\nTambém existe um PostgreSQL gratuito de preparação (`k-chess-db`), disponível até 14/01/2027. Ele é temporário e não atende ao requisito de persistência definitiva. Não há API de autenticação em produção nem provedor de e-mail configurado. Por isso, não é correto simular login seguro, recuperação de senha ou sincronização entre dispositivos usando apenas localStorage/IndexedDB.

Permanecem pendentes:
- **F5.01 Cadastro/login real:** exige provedor de identidade e configuração de domínio/redirects.
- **F5.03 Banco definitivo remoto:** o banco Render existente é gratuito e temporário, com expiração em 14/01/2027; não é a persistência definitiva.
- **F5.06 Integrações de contas externas:** exige fluxos OAuth autorizados e política de tokens.
- **F5.07 Sincronização entre dispositivos:** depende de backend autenticado e resolução de conflitos.
- **F5.04/F5.05:** métricas atuais cobrem as partidas encerradas registradas nesta versão; não incluem análise longitudinal completa, classificação por cor, rating competitivo próprio ou sincronização.
- **F5.10:** lockfile npm, auditoria integral de licenças/dependências e CI/deploy desta branch ainda precisam ser validados. O serviço Render permanece sem deploy saudável.

## Critérios para fechar a fase

1. Configurar backend e serviço de identidade com sessão compatível com a hospedagem estática e política de origem/cookies definida.
2. Definir política de retenção, exclusão, exportação e consentimento.
3. Implementar migração segura dos dados locais para a conta autenticada.
4. Testar sincronização multi-dispositivo, concorrência e falhas offline.
5. Versionar package-lock.json e exigir npm ci no CI.
6. Executar regressão completa, smoke real do Stockfish e deploy.
7. Configurar e validar envio transacional de e-mail para recuperação de senha.\n8. Registrar aceite individual de todos os pacotes até totalizar exatamente 20/20 PE.

**Conclusão honesta:** esta branch entrega a base local de perfil, histórico, estatísticas e backup. Ela não declara cadastro/login remoto nem sincronização como concluídos, pois isso exigiria infraestrutura e credenciais que não existem no repositório atual.
