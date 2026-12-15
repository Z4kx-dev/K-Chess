# ADR 0001: hospedagem estática e arquitetura local-first

- **Estado:** aceita
- **Data:** 2026-12-15
- **Decisores:** responsável pelo projeto K-Chess

## Contexto

O projeto será hospedado no GitHub Pages. Essa plataforma publica arquivos estáticos e não oferece runtime de servidor Node, banco de dados ou processos persistentes para a aplicação.

## Decisão

Construir K-Chess como SPA com Vite, React e TypeScript. Recursos essenciais devem executar no navegador. Persistência inicial via IndexedDB e localStorage. Stockfish executará em Web Worker com WASM. CI e deploy serão realizados pelo GitHub Actions.

## Alternativas consideradas

- Next.js com rotas de servidor: incompatível com o modelo de execução estática pretendido sem serviços adicionais.
- Backend próprio desde o início: aumenta custo operacional e bloqueia funcionalidades que podem funcionar localmente.
- Aplicação inteiramente dependente de APIs externas: reduz confiabilidade offline e cria dependência de disponibilidade/limites de terceiros.

## Consequências

**Positivas**
- Hospedagem inicial simples e de baixo custo.
- Jogo, análise e dados locais sem conta.
- Menor superfície de ataque e nenhuma chave secreta no cliente.
- Backend pode ser adicionado futuramente por adaptadores.

**Negativas e limites**
- Sem sincronização entre dispositivos na primeira versão.
- Dados locais podem ser apagados pelo navegador.
- APIs externas dependem de CORS, limites e termos.
- Rotas e assets precisam respeitar o subpath do GitHub Pages.

## Revisão

Reavaliar somente se autenticação, sincronização ou recursos multiplayer passarem a ser requisitos prioritários. A migração não deve acoplar o domínio de xadrez a um backend específico.
