# backoffice-kit

Padrão visual de back office do Marcio para **todos** os admins e dashboards: Next.js + Tailwind v4 + shadcn/ui (estilo **Nova**, base Radix). Este repositório é ao mesmo tempo:

1. **o protótipo de referência**: uma app Next.js com shell, dashboard, tabela, formulário e estado vazio, com dados de exemplo;
2. **um registry shadcn próprio** (`registry.json` → `public/r/*.json`), de onde qualquer projeto instala o tema e os blocos com `shadcn add`.

Origem: [Marcio-RF/algarve4all.com#31](https://github.com/Marcio-RF/algarve4all.com/issues/31).

| Claro | Escuro |
|---|---|
| ![Overview claro](docs/screenshots/overview-light.png) | ![Overview escuro](docs/screenshots/overview-dark.png) |
| ![Orders claro](docs/screenshots/orders-light.png) | ![Orders escuro](docs/screenshots/orders-dark.png) |
| ![Formulário claro](docs/screenshots/new-order-light.png) | ![Detalhe escuro num Dialog roteado](docs/screenshots/order-sheet-dark.png) |
| ![Editar num Dialog roteado, sobre a lista](docs/screenshots/orders-dialog-light.png) | |
| ![Customers: Lista de cartões com imagem, claro](docs/screenshots/customers-light.png) | ![Customers: Lista de cartões com imagem, escuro](docs/screenshots/customers-dark.png) |
| ![Ficha de registo em página, clara](docs/screenshots/customer-record-light.png) | ![Ficha de registo em página, escura](docs/screenshots/customer-record-dark.png) |

## No celular

Abaixo de 768px (o **Celular**) o kit muda de forma: a tabela vira uma **Lista de cartões**, os Filtros (facetas e ordenação) vão para um painel de baixo, o **Detalhe** abre em página dentro do shell (e o Dialog roteado, nas ações curtas, ocupa a tela inteira), os **alvos de toque** passam a 44px e os campos a 16px (sem zoom no iOS). Tudo verificado a 375×812 pelo `pnpm check:mobile`, que também tira as capturas abaixo.

| | Claro | Escuro |
|---|---|---|
| Overview | ![Overview claro no celular](docs/screenshots/mobile-overview-light.png) | ![Overview escuro no celular](docs/screenshots/mobile-overview-dark.png) |
| Orders (Lista de cartões) | ![Orders claro no celular](docs/screenshots/mobile-orders-light.png) | ![Orders escuro no celular](docs/screenshots/mobile-orders-dark.png) |
| Painel de Filtros | ![Filtros claro no celular](docs/screenshots/mobile-filters-light.png) | ![Filtros escuro no celular](docs/screenshots/mobile-filters-dark.png) |
| Detalhe de uma venda (em página) | ![Detalhe claro no celular](docs/screenshots/mobile-detail-light.png) | ![Detalhe escuro no celular](docs/screenshots/mobile-detail-dark.png) |
| Editar (Dialog roteado) | ![Editar claro no celular](docs/screenshots/mobile-edit-order-light.png) | ![Editar escuro no celular](docs/screenshots/mobile-edit-order-dark.png) |
| Customers (cartões com imagem) | ![Customers claro no celular](docs/screenshots/mobile-customers-light.png) | ![Customers escuro no celular](docs/screenshots/mobile-customers-dark.png) |
| Ficha de registo (em página) | ![Ficha de registo clara no celular](docs/screenshots/mobile-customer-record-light.png) | ![Ficha de registo escura no celular](docs/screenshots/mobile-customer-record-dark.png) |
| New order | ![New order claro no celular](docs/screenshots/mobile-new-order-light.png) | ![New order escuro no celular](docs/screenshots/mobile-new-order-dark.png) |
| Quick order (Fluxo móvel) | ![Quick order claro no celular](docs/screenshots/mobile-quick-order-light.png) | ![Quick order escuro no celular](docs/screenshots/mobile-quick-order-dark.png) |

### Blocos

- **`DataTable` + `DataTableToolbar`** (`@backoffice/data-table`): scroll infinito com cursor e linhas virtualizadas, no celular e no desktop (ver **Listagens e Dialog roteado**). No celular a tabela é uma Lista de cartões. Com `cardVariant="media"` (e `getImage`) a tabela vira, em todos os ecrãs, uma **Lista de cartões com imagem**: grade de cartões com, no mínimo, 208px no desktop e cartões horizontais no celular, com `meta.card` (`"title"`, `"subtitle"`, `"signal"`, `"fact"` ou `"actions"`, o menu `⋯` sobre a imagem) a escolher o lugar de cada coluna (exemplo: *Customers*; padrão em [`docs/padroes/lista-de-cartoes-com-imagem.md`](docs/padroes/lista-de-cartoes-com-imagem.md)). Num `"signal"`, a célula é chamada como função simples (não pode usar hooks) e só conta se devolver algo; a prioridade é a ordem das colunas, e cabem 2 sinais e 3 fatos. Cada coluna escolhe o seu lugar no cartão com `meta.mobile` (`"title"`, `"subtitle"`, `"status"` ou `"value"`); as colunas sem slot não aparecem. A `DataTableToolbar` mantém a pesquisa sempre visível e leva os filtros por faceta (`filters`) e o *Sort by* (`sortColumns`) para o painel **Filters**, que aplica as escolhas na hora e mostra "View N results". A partir de 768px volta aos chips, à densidade e às colunas.
- **`RoutedDialog`** (`@backoffice/routed-dialog`): o Dialog roteado, a moldura com URL própria onde abrem o Detalhe, criar, editar e as ações de uma listagem, sem a desmontar. Faz zoom a partir da linha ou do cartão e encolhe de volta ao fechar. Por padrão (`presentation="page"`) o Detalhe aparece na área de conteúdo do shell, com a lista montada e escondida, e fecha com o "←" (um passo) ou o voltar do navegador e do Android. Com `presentation="dialog"` é um painel centrado (tela cheia no celular) que fecha com ×, Esc, clique fora e arrastar para baixo. A mesma URL acedida diretamente (ou com F5) abre a página inteira (`RoutedPage`) com o mesmo conteúdo.
- **`FormLayout`** (`@backoffice/form-layout`): a coluna legível dos formulários (até ~960px, alinhada ao início), para quando a página usa a área de trabalho inteira. Vem junto de `FormSection` e `FormActions`.
- **`MobileFlow`** (`@backoffice/mobile-flow`): o Fluxo móvel, um layout de tela cheia (`dvh`) sem sidebar para tarefas feitas no celular. Compõe-se com `MobileFlowHeader` (voltar, título do passo, slot à direita), `MobileFlowContent` (rola) e `MobileFlowActions` (barra de ação fixa em baixo, com a área segura). É só layout: o estado dos passos é da página. O exemplo está em *Quick order* (`@backoffice/examples`), que também abre num Dialog roteado (`chrome="none"`).

## Listagens e Dialog roteado

Nada aberto a partir de uma listagem a desmonta (ADR 0002, que vem do ADR-0009 do Donna ERP).

**Detalhe em página (v0.4.0).** O Detalhe aberto a partir de uma listagem aparece **em página dentro do shell** (`presentation="page"`, o padrão): a sidebar, o breadcrumb e a pesquisa (⌘K) continuam à vista, e a URL é a do registo. A lista fica **montada e escondida** (`hidden` + `inert`, dentro de `#main`): voltar repõe as mesmas páginas, marcas e `scrollY`, sem pedir nada outra vez. Lista e Detalhe ocupam a **área de trabalho inteira** (ADR 0003); a ficha de um registo rico é o padrão [Ficha de registo](docs/padroes/ficha-de-registo.md).

- **Um só "←"**, com o nome de onde se veio ("← Customers", `labels.backTo`), que volta **um passo** (como o voltar do navegador e o gesto do Android) e repõe o scroll e a aba desse passo. Não há ×, Esc nem clique fora; para ir direto à lista, o breadcrumb. Num formulário alterado, `useRoutedDialogDirty` pergunta "Discard changes?" antes de sair.
- **Trilha no breadcrumb.** O Detalhe declara a sua posição com `useBreadcrumbTrail([...])` (ou `<BreadcrumbTrail trail={[...]} />` num componente de servidor), e o breadcrumb do shell mostra `Customers › Juliana › Order ORD-1`, cada passo anterior como link; o título do documento segue o último. No exemplo, uma venda aberta a partir da ficha de um cliente leva `?from=customer` e passa pelo cliente; aberta da lista, passa por *Orders*.
- **O scroll infinito pausa** enquanto a lista está escondida: nenhuma página é pedida por baixo do Detalhe, e a lista retoma de onde estava ao voltar.
- **`presentation="dialog"`** continua disponível por rota (`<RoutedDialog presentation="dialog">`, como o *New order* do exemplo) ou para todo o host (`<RoutedDialogHost presentation="dialog">`), para ações curtas que pedem foco protegido.
- **Movimento:** View Transitions do cartão para a página (a imagem voa até ao destaque) e de volta, passos que deslizam conforme a direção, o shell parado; sem suporte do navegador ou com `prefers-reduced-motion`, não há animação ([`docs/padroes/movimento.md`](docs/padroes/movimento.md)).

**Scroll infinito.** A `DataTable` recebe `fetchPage({ cursor, query }) → { items, nextCursor, total, facets? }`. A pesquisa, os filtros e a ordenação correm no servidor. As listas pequenas continuam a poder passar `data`. As linhas são virtualizadas: só as visíveis existem na página. A próxima página é pedida quando falta uma tela para o fim, e o total fica no topo ("50 of 2,000 orders"). A pesquisa, os filtros e a ordenação vivem na URL (`q`, um parâmetro por coluna, `sort=coluna.asc|desc`), e mudar qualquer um deles volta ao topo.

**Só o item alterado muda.** Com `resource` e `fetchItem(id, query) → { item, matches } | null`, a lista atualiza um registo no lugar depois de `markItemChanged(resource, id)` ou `markItemCreated(resource, id)`, ao fechar o dialog e sem mexer no scroll:
- o registo que deixou de bater com os filtros fica marcado ("Doesn't match filters");
- o excluído fica riscado ("Deleted");
- o criado entra no topo ("New").

As marcas somem na próxima pesquisa.

**Restauração.** Ao sair pela sidebar e voltar, a lista volta com as mesmas páginas, marcas e scroll, a partir de um cache em memória que guarda só as últimas 5 listas, por até 10 minutos e com até 1.000 registos cada. O F5 mantém só os filtros.

```tsx
<DataTable
  label="Orders"
  columns={columns}
  fetchPage={fetchOrdersPage}     // server action ou fetch, por cursor
  resource="orders"
  fetchItem={fetchOrder}
  getRowHref={(o) => `/orders/${o.id}`}  // o cartão vira link e a linha é clicável
/>
```

**Estrutura das rotas.** Há um único slot `@modal` no layout da app, com um interceptador por rota de registo. O `@backoffice/routed-dialog` instala a base, e cada projeto acrescenta os interceptadores:

```
app/(app)/layout.tsx                      renderiza {modal} dentro do SidebarInset, depois de #main
app/(app)/@modal/layout.tsx               <RoutedDialogHost>: a moldura, parada entre conteúdos
app/(app)/@modal/default.tsx              null: sem rota interceptada, sem dialog
app/(app)/@modal/page.tsx                 null: ir para "/" fecha o dialog
app/(app)/@modal/[...catchAll]/page.tsx   null: a sidebar e outros links fecham o dialog
app/(app)/@modal/(.)orders/[id]/page.tsx  <RoutedDialog><OrderDetail /></RoutedDialog>
app/(app)/orders/[id]/page.tsx            <RoutedPage backHref="/orders"><OrderDetail /></RoutedPage>
```

O `{modal}` tem de ficar **dentro** do `SidebarInset`, abaixo do cabeçalho e da `#main`: é aí que a apresentação em página aparece (o layout do `@backoffice/shell` já está assim).

O conteúdo usa `RoutedDialogHeader`, `RoutedDialogTitle`, `RoutedDialogDescription`, `RoutedDialogBody` e `RoutedDialogFooter`, que se adaptam ao dialog ou à página. Navegar dentro (Pedido → Cliente) troca só o conteúdo: o ← volta um passo, e o × volta à lista. Num formulário, o foco vai para o primeiro campo, e `useRoutedDialogDirty(isDirty)` pergunta "Discard changes?" antes de fechar ou voltar. `useRoutedDialog()` dá `back` e `close` (com `{ force, refresh }`) a quem desenha a própria barra, como o Fluxo móvel.

**O que mudou na v0.4.0 (breaking):**
- `RoutedDialogHost` e `RoutedDialog` passam a abrir **em página** por padrão (`presentation="page"`); quem quiser o painel centrado da v0.3.x passa `presentation="dialog"`. O conteúdo é o mesmo (`RoutedDialogHeader`, `Body`, `Footer`), mas já não há Esc, clique fora nem ×, e o `{modal}` precisa de estar dentro do `SidebarInset`;
- `PageContainer` **já não tem largura máxima** (era `max-w-7xl` centrado): ocupa a área de trabalho inteira. `width="readable"` volta a uma coluna de ~1.120px, para logs e linhas do tempo;
- os formulários que contavam com o `max-w-7xl` para não esticar passam a envolver-se em `FormLayout` (~960px);
- novos: `cardVariant="media"` e `getImage` na `DataTable`, `useBreadcrumbTrail` / `BreadcrumbTrail` (`src/lib/breadcrumb-trail.tsx`, instalado com o shell e o `routed-dialog`), `FormLayout`, os blocos da Ficha de registo (`record-sheet`, em `@backoffice/examples`) e os padrões em [`docs/padroes/`](docs/padroes/README.md).

Para atualizar um projeto da v0.3.x, ver **Migrar da v0.3.x para a v0.4.0**. A nota da versão está em [`docs/releases/v0.4.0.md`](docs/releases/v0.4.0.md); a [v0.4.1](docs/releases/v0.4.1.md) corrige o contraste dos estados no modo claro.

**O que mudou na v0.3.1:** o menu ⌘K abria com erro (`Cannot read properties of undefined (reading 'subscribe')`), porque o `CommandDialog` atual do shadcn já não envolve o conteúdo num `<Command>`. O `command-menu.tsx` passa a pôr o seu próprio `<Command>` dentro do `CommandDialog`. Quem instalou a v0.3.0 aplica a mesma mudança no seu `command-menu.tsx`.

**O que mudou na v0.3.0 (breaking):**
- sai o `DetailSheet`, substituído pelo Dialog roteado;
- sai a paginação numerada (`pageSize`, os botões Anterior/Seguinte e os Rótulos `previousPage`, `nextPage` e `range`);
- os Rótulos `range` e `selected(selected, total)` dão lugar a `total(loaded, total)` e `selected(n)`.

## Rótulos

Todo texto visível de um bloco vem de um objeto de **Rótulos** com valores padrão em inglês. Cada bloco aceita uma prop `labels` com substituições parciais, que se fundem com o padrão; o que não for passado fica como está:

```tsx
<DataTableToolbar
  table={table}
  density={density}
  onDensityChange={setDensity}
  search={{ label: "Pesquisar encomendas" }}
  labels={{ filters: "Filtros", clear: "Limpar", showResults: (n) => `Ver ${n} resultados` }}
/>
```

Os tipos e os padrões são exportados junto de cada bloco (`DataTableLabels` / `defaultDataTableLabels`, `DataTableToolbarLabels`, `RoutedDialogLabels`, `MobileFlowLabels`, …). Os Rótulos com números são funções, como ``total: (loaded, total) => `${loaded} de ${total} pedidos` ``. A página `/fixtures` mostra os blocos em português.

## Decisões

| Tema | Decisão |
|---|---|
| Fonte | **Inter** (variável, via `next/font`) para a interface; **Geist Mono** para IDs e códigos. Números tabulares (`tabular-nums`) em `td`, `th`, KPIs e valores. |
| Paleta | Neutros **zinc** + **um** acento (índigo por padrão). Cada projeto troca só `--primary`, `--ring`, `--sidebar-primary`, `--sidebar-ring` e `--chart-1/2`. Vermelho, âmbar, verde e azul ficam reservados a estados (`--destructive`, `--warning`, `--success`, `--info`). |
| Modo | Claro e escuro seguem o sistema (`defaultTheme="system"`); seletor claro/escuro/sistema no menu do utilizador e no ⌘K. O escuro tem passos próprios, não é uma inversão do claro. |
| Densidade | Estilo Nova (compacto). Corpo de texto de 14px, controlos de 32px, linhas de tabela de 40px, com opção "compacta" de 32px por tabela. |
| Raios | `--radius: 0.5rem` (8px). Cartões a ~11px (`rounded-xl`), badges a 6px. Pílulas só em avatares e switches. |
| Navegação | Sidebar *inset* à esquerda que recolhe para ícones (`Ctrl/⌘+B`), seletor de workspace/ambiente no topo e utilizador no rodapé. Cabeçalho com breadcrumbs e command menu (`Ctrl/⌘+K`). Sem topbar de navegação. |
| Gráficos | shadcn charts (Recharts). Uma série = uma cor (o acento), sem legenda; tooltip com crosshair; rótulos diretos nas barras; nada de donuts ou bolhas decorativos. |
| Acessibilidade | WCAG 2.1 AA: todos os pares texto/fundo do tema ≥ 4,5:1 nos dois modos (verificado por script); skip link; `aria-current` na navegação; `aria-sort` nas colunas; estados nunca só por cor (ponto + texto, seta + sinal). |
| Listagens | Scroll infinito por cursor, nunca paginação numerada; linhas virtualizadas; pesquisa, filtros e ordenação na URL; cache em memória das últimas 5 listas (ADR 0002). |
| Detalhe | Num **Dialog roteado** (Parallel + Intercepting Routes), nunca num `Sheet` nem numa página que desmonte a lista; a mesma URL é uma página inteira. O zoom usa View Transitions; sem suporte do navegador ou com `prefers-reduced-motion`, não há animação. Desde a v0.4.0, em **apresentação em página** dentro do shell, com a lista montada e escondida, o scroll infinito em pausa e um só "←" que volta um passo (ADR 0003); o Dialog fica para ações curtas. |
| Largura | Desde a v0.4.0 a página e o Detalhe ocupam a **área de trabalho inteira** (o `PageContainer` não tem `max-width`); formulários (`FormLayout`, ~960px) e listas de leitura (`PageContainer width="readable"`, ~1.120px) numa coluna legível (ADR 0003). |
| Idioma | O idioma da interface é definido por projeto. Os blocos trazem os **Rótulos** (todos os textos visíveis) em inglês por padrão; cada projeto troca os que precisar (ver **Rótulos**). |

## Usar noutro projeto

O projeto precisa de Next.js com App Router, Tailwind v4 e shadcn inicializado (`pnpm dlx shadcn@latest init -b radix --preset nova`).

1. Registe o registry no `components.json` do projeto:

   ```json
   "registries": {
     "@backoffice": "https://raw.githubusercontent.com/Marcio-RF/backoffice-kit/v0.4.1/public/r/{name}.json"
   }
   ```

   O URL com a tag (`v0.4.1`) fixa a versão: o que instalar hoje é o que instalará amanhã. Quem quiser sempre a última versão troca `v0.4.1` por `main`, que serve direto o que for commitado em `public/r/`. Para testar mudanças antes do push, corra `pnpm dev` neste repositório e use `http://localhost:3000/r/{name}.json`.

2. Instale o que precisar:

   ```bash
   pnpm dlx shadcn@latest add @backoffice/theme        # só o tema
   pnpm dlx shadcn@latest add @backoffice/shell        # shell completo (inclui o tema e substitui app/layout.tsx)
   pnpm dlx shadcn@latest add @backoffice/data-table   # tabela com scroll infinito, filtros, Lista de cartões e DataTableToolbar
   pnpm dlx shadcn@latest add @backoffice/routed-dialog # Dialog roteado e a base do slot @modal
   pnpm dlx shadcn@latest add @backoffice/form-layout  # secções de formulário + barra de ações
   pnpm dlx shadcn@latest add @backoffice/dashboard    # KPI, sparkline, estado vazio
   pnpm dlx shadcn@latest add @backoffice/mobile-flow  # Fluxo móvel: tela cheia sem sidebar, para tarefas no celular
   pnpm dlx shadcn@latest add @backoffice/examples     # as páginas de exemplo deste protótipo
   ```

3. Troque o acento no `globals.css` do projeto (só os tokens listados em **Paleta**) e confira o contraste com `scripts/check-contrast.py` (ver **Desenvolvimento**).

Os ficheiros instalados passam a ser do projeto. Para receber uma versão nova do padrão, volte a correr `shadcn add` e reveja o diff.

## Migrar da v0.3.x para a v0.4.0

Para um projeto que já instalou os blocos (por exemplo, o Donna ERP). Os ficheiros instalados são do projeto: reveja o diff de cada `shadcn add` antes de aceitar.

1. No `components.json`, troque a tag do URL do registry de `v0.3.x` para `v0.4.1` (a v0.4.0 com o contraste dos estados corrigido).
2. Reinstale e reveja o diff de cada bloco:

   ```bash
   pnpm dlx shadcn@latest add @backoffice/shell --overwrite         # {modal} dentro do SidebarInset, trilha no cabeçalho, PageContainer sem largura máxima
   pnpm dlx shadcn@latest add @backoffice/routed-dialog --overwrite # presentation="page", "←", movimento, breadcrumb-trail
   pnpm dlx shadcn@latest add @backoffice/data-table --overwrite    # cardVariant="media", pausa do scroll infinito
   pnpm dlx shadcn@latest add @backoffice/form-layout --overwrite   # FormLayout
   ```

   O `routed-dialog` e o shell também acrescentam CSS (View Transitions) ao `globals.css`. As páginas de exemplo (`@backoffice/examples`, com a Ficha de registo) são opcionais.
3. Em `app/(app)/layout.tsx`, o `{modal}` fica **dentro** do `SidebarInset`, depois da `<div id="main">`. Se o seu layout é próprio (não o do shell), mova-o.
4. Páginas: o `PageContainer` já não limita a largura. Nos formulários, envolva o conteúdo em `<FormLayout>`; nos logs e linhas do tempo, use `<PageContainer width="readable">`. Remova os `max-w-none` que só existiam para contornar o limite.
5. Detalhes: passam a abrir em página. Onde quiser manter o painel centrado (ações curtas, como confirmar), passe `presentation="dialog"` ao `RoutedDialog`. Os testes que procuravam `role="dialog"` para o Detalhe passam a procurar `[data-slot='routed-dialog'][data-presentation='page']`, e "fechar" passa a ser o "←" (não há ×, Esc nem clique fora).
6. Trilha: declare `useBreadcrumbTrail` (ou `<BreadcrumbTrail />`) nos Detalhes, e passe um parâmetro como `?from=customer` nos links entre registos para a trilha passar pelo registo de origem.
7. Listagens com imagem: `cardVariant="media"` e `getImage` na `DataTable`, e `meta.card` nas colunas. A Ficha de registo está em `@backoffice/examples` (`record-sheet`).
8. Confira com o `check:mobile` do projeto (sem scroll horizontal, alvos de 44px) e corra os testes de Detalhe.

## Desenvolvimento

```bash
pnpm install
pnpm dev                 # protótipo em http://localhost:3000
pnpm exec shadcn build   # regenera public/r/*.json a partir de registry.json
pnpm build
pnpm exec playwright install chromium   # uma vez, para o check:mobile
pnpm check:mobile        # build + start + Playwright a 375px; também refaz as 29 capturas em docs/screenshots
pnpm check:contrast      # contraste AA dos tokens, claro e escuro (o das páginas fica no check:mobile, pelo axe)
pnpm check:registry      # shadcn build e falha se public/r mudou: o registry tem de bater com src/
pnpm lint && pnpm typecheck
```

O CI (`.github/workflows/check.yml`) corre todos estes em cada PR. O `.gitattributes` fixa LF em tudo: o `shadcn build` copia os bytes dos ficheiros para o JSON, e fins de linha diferentes entre checkouts fariam o `check:registry` acusar diferenças que não existem.

Ao alterar um bloco, edite o código em `src/`, confira se o item correspondente em `registry.json` lista todos os ficheiros e corra `shadcn build`.

### Estrutura

```
src/app/layout.tsx            fontes, ThemeProvider, Toaster      → @backoffice/shell
src/app/(app)/layout.tsx      SidebarProvider + sidebar + header  → @backoffice/shell
src/components/shell/         sidebar, header, ⌘K, page header    → @backoffice/shell
src/components/data-table/    DataTable, toolbar, filtros, cache    → @backoffice/data-table
src/components/routed-dialog/ RoutedDialog, RoutedPage            → @backoffice/routed-dialog
src/app/(app)/@modal/         slot do Dialog roteado              → @backoffice/routed-dialog (base) / examples
src/components/mobile-flow/   MobileFlow (Fluxo móvel)            → @backoffice/mobile-flow
src/components/forms/         FormLayout, FormSection, FormActions → @backoffice/form-layout
src/components/dashboard/     KpiCard, Sparkline, gráficos        → @backoffice/dashboard / examples
src/app/(app)/**/page.tsx     páginas de exemplo                  → @backoffice/examples
```

## Regras para quem constrói telas com este padrão

- Um acento só. Cor serve para significado (ação principal, estado, foco), nunca para decorar.
- Todo o estado leva texto ou ícone além da cor (`StatusBadge`, delta dos KPIs).
- Valores numéricos alinham à direita e usam `tabular-nums`; IDs usam `font-mono`.
- Uma página = `PageContainer` + `PageHeader` (título, descrição curta, ações à direita). `PageContainer` tem `width="full"` (padrão: toda a largura ao lado da sidebar) ou `width="readable"` (coluna centrada de até ~1.120px).
- **Coluna legível:** a página ocupa a área inteira, mas texto corrido não. Listas de leitura (logs, linhas do tempo) usam `<PageContainer width="readable">` (~1.120px) ou, dentro de uma ficha, a constante `readableColumn` (`@backoffice/shell`, a mesma que o `RecordTimeline` usa); formulários usam `FormLayout` (até ~960px, alinhado ao início ou `align="center"` conforme o cabeçalho).
- Listagens em que a imagem identifica o registo (pessoas, produtos): **Lista de cartões com imagem** (`cardVariant="media"`), grade de 208px no mínimo, no máximo dois sinais e três factos por cartão, iniciais quando não há foto.
- O Detalhe de um registo rico é uma **Ficha de registo**: destaque (quem é), quadros de resumo, "Agora" e "A seguir", abas (Linha do tempo primeiro) e rodapé fixo com as ações. Abre em página, e o nome aparece uma vez.
- Tabelas: pesquisa + filtros em chips por cima (num painel de baixo no celular), scroll infinito, ações da linha no menu `⋯`. Tudo o que abre a partir da lista (Detalhe, criar, editar, ações) é uma rota do Dialog roteado, em página por padrão.
- Formulários: `FormLayout` com secções `FormSection`, erros específicos ("Enter a valid email address, like name@example.com"), foco no primeiro campo inválido, ações numa barra fixa em baixo.
- Gráficos: um eixo y, sem legendas para uma série só, tooltip sempre.
- Padrões de tela já decididos (Detalhe em página, Lista de cartões com imagem, Ficha de registo, Movimento): [`docs/padroes/`](docs/padroes/README.md). Siga a anatomia e as regras de cada um antes de inventar uma forma nova.
