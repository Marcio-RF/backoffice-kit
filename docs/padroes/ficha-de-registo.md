# Ficha de registo

**v0.4.0** · Marcio-RF/backoffice-kit#31 · referência viva: `prototypes/clientes/` do Donna ERP (#43)

## Quando usar

O Detalhe de um registo rico, que acumula história e relacionamento: uma cliente (compras, pagamentos, pedidos, mensagens), um fornecedor, um produto. Para registos simples (uma nota, um lançamento) use o Detalhe comum: resumo, secções e ações ao lado.

## Anatomia, de cima para baixo

1. **Destaque (quem é).** Foto grande (248px no desktop, faixa larga 4:3 no celular), nome grande (44px no desktop), sinais de estado, contacto clicável e contexto ("Cliente desde 2021", órgão), a observação sobre a pessoa e até três ações secundárias. Sem foto: as iniciais e "Adicionar foto", que leva a Editar. O nome **não se repete** no cabeçalho da página.
2. **Quadros de resumo.** Uma faixa de 3 a 4 quadros (4 no desktop, 2 no tablet, 1 no celular), cada um com um número ou frase principal e o contexto por baixo. Ex.: Compras (última compra, ritmo, valor em 12 meses), Gosto (barras de tipos, chips de materiais), Medidas e datas, Crediário (o que falta para ficar em dia, em âmbar se vencido).
3. **Agora** e **A seguir**, lado a lado, cada um só se tiver algo: o que pede ação (cada linha com o seu botão) e o que vem pela frente (próximos vencimentos, encomendas em espera). No celular, vêm antes dos quadros.
4. **Abas**, presas por baixo do cabeçalho do shell ao rolar:
   - **Linha do tempo** primeiro: um **log**, uma linha por acontecimento (ícone, o quê, detalhe curto, valor, data), agrupado por mês, numa coluna de até ~1.120px. Cada linha leva ao assunto.
   - Depois **uma aba por assunto**, com o detalhe que o log resume: ex. Peças que levou (grade com imagem e "para oferecer"), Compras (blocos em duas colunas em ecrã largo), Crediário, Pedidos, Mensagens, Cadastro (com listas e histórico).
   - Trocar de aba **não** volta ao topo. No celular, as abas viram uma grade sem scroll lateral (4 colunas).
5. **Rodapé fixo** com as ações de todos os dias (ex.: WhatsApp, Editar, Nova venda).

## Regras

- O que pede ação vem antes das abas; o histórico fica dentro delas.
- Números com `tabular-nums`; estados sempre com texto ou ícone além da cor.
- A ficha abre como **Detalhe em página** e usa a largura toda; só o log e os formulários usam coluna legível.
- Abrir algo a partir da ficha (uma venda, um produto) troca o conteúdo com histórico e alonga a trilha do breadcrumb.

## Evitar

- Um cartão "quem é" que repete o cabeçalho.
- Miniaturas e detalhes dentro da linha do tempo: o log é resumido; o detalhe vive na aba do assunto.
- Mais de uma linha de abas no desktop.
