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
- Data, resultado, PGN e contagem estimada de lances.
- Resumo de partidas registradas, partidas decisivas e empates.
- Histórico recente e backup exportável.

### Segurança e experiência
- Nenhum segredo ou credencial foi introduzido no bundle.
- Importação de backup é validada antes de persistir.
- Aviso explícito de que perfil e dados são locais, sem autenticação ou sincronização.
- Layout responsivo para a área de conta.
- Testes unitários do fallback de persistência e validação de backup.

## Limitações que impedem declarar 20/20 PE

O deploy atual é uma SPA estática no GitHub Pages. Não existe API própria nem serviço de identidade configurado. Portanto, não é tecnicamente correto simular login seguro, recuperação de senha ou sincronização entre dispositivos usando apenas localStorage/IndexedDB.

Permanecem pendentes:
- **F5.01 Cadastro/login real:** exige provedor de identidade e configuração de domínio/redirects.
- **F5.03 Banco definitivo remoto:** IndexedDB é persistência local, não banco multiusuário remoto.
- **F5.06 Integrações de contas externas:** exige fluxos OAuth autorizados e política de tokens.
- **F5.07 Sincronização entre dispositivos:** depende de backend autenticado e resolução de conflitos.
- **F5.04/F5.05:** métricas atuais cobrem as partidas encerradas registradas nesta versão; não incluem análise longitudinal completa, classificação por cor, rating competitivo próprio ou sincronização.
- **F5.10:** lockfile npm, auditoria integral de licenças/dependências e CI/deploy desta branch ainda precisam ser validados.

## Critérios para fechar a fase

1. Configurar serviço de identidade e backend compatível com a hospedagem estática.
2. Definir política de retenção, exclusão, exportação e consentimento.
3. Implementar migração segura dos dados locais para a conta autenticada.
4. Testar sincronização multi-dispositivo, concorrência e falhas offline.
5. Versionar package-lock.json e exigir npm ci no CI.
6. Executar regressão completa, smoke real do Stockfish e deploy.
7. Registrar aceite individual de todos os pacotes até totalizar exatamente 20/20 PE.

**Conclusão honesta:** esta branch entrega a base local de perfil, histórico, estatísticas e backup. Ela não declara cadastro/login remoto nem sincronização como concluídos, pois isso exigiria infraestrutura e credenciais que não existem no repositório atual.
