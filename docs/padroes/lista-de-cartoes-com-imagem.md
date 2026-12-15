# Lista de cartões com imagem

**v0.4.0** · Marcio-RF/backoffice-kit#30

## Quando usar

Listagens em que a imagem é o que se reconhece primeiro: pessoas (clientes com foto), produtos, imóveis, veículos. Para listas de números que se comparam linha a linha (vendas, lançamentos), fique com a tabela.

## Anatomia

Desktop, grade `repeat(auto-fill, minmax(208px, 1fr))`:

```
┌──────────────────────┐
│        [foto]     ⋯  │  5:4, object-fit: cover; sem foto, as iniciais
├──────────────────────┤
│ Nome do registo      │  título (16px, 600), uma linha
│ contacto · contexto  │  subtítulo, uma linha
│ [sinal] [sinal]      │  no máximo dois StatusBadge, por prioridade
│──────────────────────│
│ Última compra   hoje │  até três factos: rótulo à esquerda,
│ Em 12 meses  R$ 1.678│  valor à direita, tabular-nums,
│ Saldo         R$ 860 │  presos ao fundo do cartão
└──────────────────────┘
```

A largura mínima de 208px (e 16px de espaço) é a que dá 5 cartões por linha a 1440px, ao lado de uma sidebar de 256px. A página não tem teto de largura (`max-w-none`).

Celular: cartão horizontal, imagem de 112px à esquerda e os mesmos dados à direita, uma coluna (3 a 4 cartões por ecrã).

## Regras

- **Sinais por prioridade**, no máximo dois: novo, algo que chegou ou pede ação, problema (atraso), data próxima, cadastro incompleto. O resto fica no Detalhe.
- **Factos presos ao fundo** (`margin-top: auto`), para alinharem entre cartões com 0, 1 ou 2 sinais.
- **Um fato em alerta** troca o rótulo e o valor para o tom de estado (ex.: "Para ficar em dia" em âmbar), nunca só a cor do número.
- **O cartão inteiro abre o registo** por um link esticado no nome; o `⋯` fica fora do link, por cima da imagem.
- **Hover**: elevação com sombra deslocada e zoom de 5% na imagem; nada com `prefers-reduced-motion`.
- **Largura toda**: a grade preenche a área de trabalho; não limite a página.

## Evitar

- Imagem decorativa ou de banco: se o registo não tem imagem, mostre as iniciais.
- Mais de três factos ou um parágrafo no cartão.
- Uma visão "tabela" escondida atrás de um seletor quando o operador não a pediu: escolha uma forma por listagem.
