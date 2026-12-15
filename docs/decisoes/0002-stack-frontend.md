# ADR 0002: stack de frontend e compatibilidade com GitHub Pages

- **Estado:** aceita para a implementação atual
- **Data:** 2026-12-15
- **Decisores:** responsável pelo projeto K-Chess

## Contexto
O requisito inicial de fundamentação mencionava Next.js + TypeScript. O produto também definiu GitHub Pages como hospedagem e já possui uma implementação substancial em Vite + React + TypeScript, com engine WASM, Worker e rotas/ativos ajustados ao subpath `/K-Chess/`.

## Decisão
Manter Vite + React + TypeScript como stack do K-Chess nesta arquitetura. O build gera arquivos estáticos e não depende de runtime Node.js em produção. Esta é uma decisão explícita de arquitetura e uma exceção documentada ao item Next.js do plano inicial, não uma alegação de que Vite seja Next.js.

## Justificativa
- GitHub Pages serve arquivos estáticos e não executa um servidor Next.js.
- Next.js também suporta exportação estática, mas recursos de servidor não estariam disponíveis nesse hosting.
- A migração neste momento não acrescentaria backend, autenticação ou sincronização, e criaria risco de regressão nos módulos já construídos.
- Vite atende diretamente ao modelo SPA local-first já implementado.

## Consequências
- A aplicação permanece implantável no GitHub Pages.
- Funcionalidades dependentes de servidor ficam fora do escopo até existir backend/hosting compatível.
- Se Next.js se tornar requisito obrigatório, deve ser aberta uma migração arquitetural própria, com inventário de compatibilidade e critérios de regressão, sem migração parcial improvisada.

## Referência técnica
A documentação oficial do Next.js confirma que `output: "export"` gera arquivos estáticos publicáveis em hospedagem estática, mas não suporta recursos que dependem de servidor: https://nextjs.org/docs/app/guides/static-exports
