# Detalhe como página dentro do shell, e área de trabalho inteira

Origem: ADR-0011 do Donna ERP (04/12/2026), validado na prototype do módulo Clientes (Marcio-RF/donna-erp#43). Emenda o ADR 0002 só na forma de **mostrar** o Detalhe; as rotas, o cache e a regra "nada aberto a partir de uma listagem a desmonta" continuam.

O Detalhe aberto a partir de uma listagem deixa de ser um painel centrado por cima da lista esmaecida e passa a ser uma **página dentro do shell**: aparece na área de conteúdo, com a sidebar, o breadcrumb e a pesquisa (⌘K) à vista. A estrutura de rotas é a mesma da v0.3.0 (slot `@modal` com um interceptador `(.)<rota>` e a página inteira na mesma URL); muda só o que o `RoutedDialogHost` desenha, pela prop `presentation`, que passa a ter `"page"` como padrão.

- **A lista não é desmontada.** Fica escondida (`hidden` + `inert`) por baixo do Detalhe. Ao abrir, o kit guarda o `scrollY` da janela e leva a página ao topo; ao fechar, mostra a lista e repõe o scroll. Os registos carregados, as marcas e os filtros ficam como estavam, sem novo pedido.
- **O scroll infinito pausa** enquanto a lista está escondida: o sentinela escondido não pode pedir páginas.
- **Voltar:** um só "←" no topo, com o nome de onde se veio, que volta **um passo**, como o voltar do navegador e o gesto do Android, e repõe o scroll e a aba desse passo. Para a lista, o breadcrumb. Não há ×, clique fora nem Esc: é uma página. (Revisto em 07/12/2026: antes o "←" ia sempre à lista.)
- **Breadcrumb com a trilha:** lista › registo › registo aberto a partir dele, cada passo anterior como link.
- **Área de trabalho inteira:** a página (`PageContainer`) e o Detalhe ocupam toda a largura ao lado da sidebar. Só os formulários (~960px) e as listas de leitura, como logs (~1.120px), ficam numa coluna legível.
- **Movimento** por View Transitions: o cartão cresce até virar a página e a imagem do registo voa até ao destaque; ao voltar, pousa no cartão (`docs/padroes/movimento.md`). Transições interrompidas não deixam erros e um toque a meio vale no ecrã novo.

## Considered Options

- **Painel centrado (v0.3.0):** estreito para registos ricos, esconde a navegação e faz o operador sentir que está "dentro de um popup".
- **Dialog em tela cheia no desktop:** usa o espaço, mas continua a tapar a sidebar, o breadcrumb e a pesquisa.
- **Página comum, com a lista restaurada do cache (ADR 0002):** padrão do Next.js, mas a lista desmonta e remonta a cada registo; o cache tem limites (5 listas, 10 minutos, 1.000 registos) e pode piscar ao reconstruir. Continua a ser o caminho quando a navegação sai do módulo (Cliente → venda noutro módulo).
- **Lista no `layout.tsx` do módulo:** preserva o estado sem rotas interceptadas, mas carrega a lista também quando se abre o registo direto (F5, link) e foge do padrão que o kit já resolve.

## Consequences

- `presentation="dialog"` continua disponível para ações curtas que pedem foco protegido.
- A janela é o único contentor de scroll da página; o Detalhe não tem scroll próprio.
- O cabeçalho do shell tem de expor a trilha do breadcrumb (`useBreadcrumbTrail`).
- Mudar de `"dialog"` para `"page"` é breaking para quem dependia do × e do clique fora.
- Trabalho em Marcio-RF/backoffice-kit#24 (spec #25); sai na `v0.4.0`.
