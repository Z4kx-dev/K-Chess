# Segurança e privacidade

## Reportar vulnerabilidades

Não publique detalhes de uma vulnerabilidade explorável em issue pública. Use o mecanismo privado de Security Advisories do GitHub, se estiver habilitado para o repositório. Se não estiver disponível, entre em contato com o mantenedor por um canal privado antes de divulgar detalhes.

## Princípios de segurança

- Não colocar segredos no código cliente, histórico Git ou artefatos publicados.
- Tratar FEN, PGN, nomes de jogadores e metadados como entrada não confiável.
- Limitar tamanho e complexidade de arquivos importados.
- Não renderizar HTML arbitrário importado.
- Validar mensagens recebidas do Worker.
- Usar dependências e GitHub Actions revisadas e fixadas.
- Conceder permissões mínimas aos workflows.
- Não transmitir partidas, repertórios ou progresso local sem consentimento.
- Tratar provedores externos como indisponíveis por padrão e nunca contornar seus controles de acesso.

## Dados

Na primeira versão, preferências e progresso serão armazenados localmente no navegador. O usuário deve poder exportar seus dados. A limpeza de dados do navegador pode remover esses registros; por isso, a documentação deverá explicar como fazer backup.
