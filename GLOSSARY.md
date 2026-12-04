# backoffice-kit

Padrão visual de back office partilhado entre projetos: um protótipo de referência e um registry de onde cada projeto instala o tema e os blocos.

## Distribuição

**Bloco**:
Uma unidade instalável do registry (`@backoffice/<nome>`). Depois de instalada, passa a pertencer ao projeto.
_Avoid_: componente (para a unidade instalável), pacote, módulo

**Primitivo**:
Um componente base do shadcn/ui (botão, sheet, checkbox…) de que os blocos dependem, mas que o kit não distribui nem altera.
_Avoid_: componente ui, átomo

**Rótulos**:
O conjunto de textos visíveis de um bloco, com valores padrão em inglês, que cada projeto pode substituir para o seu idioma.
_Avoid_: strings, traduções, i18n

## Tamanhos de ecrã

**Celular**:
Qualquer viewport com menos de 768px de largura. É o único critério que define o comportamento móvel do kit, seja qual for o tipo de ponteiro.
_Avoid_: mobile, móvel, ecrã pequeno, touch

**Alvo de toque**:
A área que reage ao toque num elemento interativo. No celular mede pelo menos 44px.
_Avoid_: hit area, área clicável

**Densidade**:
A altura das linhas da tabela (confortável ou compacta). Só existe a partir de 768px.
_Avoid_: espaçamento, tamanho

## Listagens

**Lista de cartões**:
A forma da tabela de dados no celular: cada registo aparece como um cartão, e não como uma linha.
_Avoid_: modo mobile, card view

**Slot do cartão**:
O lugar que uma coluna ocupa no cartão: título, subtítulo, estado ou valor. As colunas sem slot não aparecem no cartão.
_Avoid_: colunas principais, campos móveis

**Filtros**:
O conjunto de filtros por faceta e a ordenação de uma listagem. No celular ficam num painel de baixo; a pesquisa fica sempre visível, fora dos Filtros.
_Avoid_: chips, facetas (para o conjunto)

**Detalhe**:
O conteúdo que mostra um registo e as suas ações. A partir da v0.4.0 abre em **Apresentação em página** a partir da listagem ou, pela mesma URL, como página inteira.
_Avoid_: drawer, modal, sheet (para o conceito)

**Dialog roteado**:
A moldura com URL própria que abre a partir de uma listagem sem a desmontar, para o Detalhe, criar, editar ou uma ação. Tem duas apresentações: em página (padrão a partir da v0.4.0) ou em dialog (painel centrado, para ações curtas). Navegar dentro dela troca o conteúdo; nunca há duas empilhadas.
_Avoid_: modal, sheet, drawer, popup

**Apresentação em página**:
A forma do Dialog roteado em que o Detalhe aparece na área de conteúdo do shell, com a sidebar, o breadcrumb e a pesquisa à vista, enquanto a listagem fica montada e escondida por baixo, com o scroll guardado.
_Avoid_: página de detalhe (sugere que a lista desmonta), full screen

**Área de trabalho**:
O espaço ao lado da sidebar e por baixo do cabeçalho do shell. Listas e Detalhes ocupam-na toda; só formulários e listas de leitura usam uma coluna legível.
_Avoid_: container, viewport

**Cartão com imagem**:
O cartão da Lista de cartões que leva a imagem do registo (foto ou iniciais), um título, até dois sinais e até três factos. Em grade no desktop, horizontal no celular.
_Avoid_: card view, galeria

**Ficha de registo**:
O Detalhe de um registo rico: destaque com foto, quadros de resumo, "Agora" e abas, começando pela Linha do tempo.
_Avoid_: perfil, 360 (só no domínio do projeto)

**Linha do tempo**:
O log de tudo o que aconteceu com um registo, uma linha por acontecimento, agrupado por mês. Resume; o detalhe fica na aba de cada assunto.
_Avoid_: feed, histórico (para o conjunto)

## Fluxos

**Fluxo móvel**:
Um layout de tela cheia, sem sidebar, para tarefas operadas no celular (PDV, cadastro com câmera): barra superior com voltar e título do passo, conteúdo e barra de ação principal fixa embaixo.
_Avoid_: wizard, stepper, tela mobile
