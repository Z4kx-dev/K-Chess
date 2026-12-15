# Contribuindo para K-Chess

## Fluxo de trabalho

1. Consulte `docs/ROADMAP.md` e confirme a fase ativa.
2. Leia `docs/ARQUITETURA.md` antes de alterar contratos ou camadas.
3. Trabalhe em branch específica para mudanças não triviais.
4. Faça alterações pequenas, testáveis e com objetivo claro.
5. Atualize documentação e testes junto com a implementação.
6. Abra pull request para revisão quando o fluxo de trabalho estiver sendo usado por colaboradores.

## Padrões

- TypeScript strict.
- Componentes de interface não devem conter regras centrais de xadrez ou protocolo UCI.
- Evitar dependências sem necessidade clara.
- Não adicionar tokens, senhas ou chaves privadas.
- Respeitar acessibilidade e layout mobile.
- Fixar versões e manter lockfile.
- Não incluir assets sem licença ou atribuição verificável.

## Critérios de conclusão

Uma tarefa só é concluída quando critérios de aceite, testes relevantes e documentação aplicável estiverem atualizados. Não marcar tarefas como prontas apenas porque o código foi escrito.

## Relato de problemas

Inclua passos de reprodução, ambiente, comportamento esperado, comportamento observado e logs sem dados sensíveis.
