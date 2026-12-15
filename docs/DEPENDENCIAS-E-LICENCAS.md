# Inventário de tecnologias, dependências e licenças

## Stack aprovada
- Vite: servidor de desenvolvimento e empacotamento estático.
- React / React DOM: interface.
- TypeScript strict: tipagem.
- Tailwind CSS v4: estilos utilitários.
- chess.js: regras e notação de xadrez.
- Stockfish 20dev: engine GPL-3.0, executada em Web Worker/WASM.
- Vitest, jsdom, Testing Library: testes.
- ESLint e TypeScript ESLint: análise estática.
- GitHub Actions / GitHub Pages: CI e publicação estática.

## Política de dependências
1. Dependências diretas devem ter versões deliberadas, não ranges flutuantes.
2. O lockfile npm deve ser versionado e atualizado junto com package.json.
3. CI deve usar `npm ci`; nunca resolver versões novas silenciosamente durante deploy.
4. Dependências transitivas devem ser revistas via lockfile e auditoria automatizada.
5. Atualizações devem ser pequenas, revisáveis e cobertas pela suíte de testes.
6. Não adicionar pacote para função trivial que o código atual resolve com segurança.

## Licenças e atribuição
- Stockfish: GPL-3.0. Distribuição do binário WASM/JS derivado exige cumprir as obrigações da GPL, disponibilizar fonte correspondente e manter avisos/licença.
- Stockfish Web: manter a licença upstream e atribuição do projeto de build.
- Dependências npm: licenças devem ser verificadas a partir dos metadados e arquivos LICENSE das versões efetivamente instaladas.
- Assets, peças, fontes, ícones, bases PGN e material didático precisam de licença compatível ou autorização.
- Licença do código original K-Chess ainda deve ser escolhida antes de declarar o repositório como open source.

## Verificação contínua
Antes de publicar uma atualização de dependências: revisar changelog, licença, vulnerabilidades conhecidas, impacto de bundle e compatibilidade com navegadores suportados.
