# ADR 0001: hospedagem estática e arquitetura local-first

- **Estado:** aceita
- **Data:** 2026-12-15
- **Decisores:** responsável pelo projeto K-Chess

## Contexto
O projeto será hospedado no GitHub Pages. Essa plataforma publica arquivos estáticos e não oferece runtime de servidor Node, banco de dados ou processos persistentes para a aplicação.

## Decisão
Construir K-Chess como SPA com Vite, React e TypeScript. Recursos essenciais executam no navegador. Persistência pequena usa localStorage; IndexedDB é a opção arquitetural para coleções maiores quando implementadas. Stockfish executa em Web Worker com WASM. CI e deploy usam GitHub Actions.

A decisão específica de manter Vite, embora o plano inicial mencionasse Next.js, está detalhada na [ADR 0002](0002-stack-frontend.md).

## Alternativas consideradas
- Next.js com recursos de servidor: exigiria hosting Node e não é compatível com GitHub Pages em runtime. Next.js com exportação estática é tecnicamente possível, mas não foi escolhido para esta implementação.
- Backend próprio desde o início: aumenta custo operacional e bloqueia funcionalidades que podem funcionar localmente.
- Aplicação dependente de APIs externas: reduz confiabilidade offline e cria dependência de disponibilidade e limites de terceiros.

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
- Rotas e assets precisam respeitar o subpath do projeto.

## Revisão
Reavaliar se autenticação, sincronização ou multiplayer se tornarem requisitos prioritários, ou se Next.js passar a ser requisito obrigatório. A migração não deve acoplar o domínio de xadrez a um backend específico.
