# Padrões de tela

Formas de tela que já foram decididas e testadas num projeto real e que servem a qualquer back office feito com o kit. Cada padrão diz **quando usar**, **a anatomia**, **as regras** e **o que evitar**, e aponta os blocos do kit que o constroem.

| Padrão | Para quê | Blocos | Origem |
|---|---|---|---|
| [Detalhe em página](detalhe-em-pagina.md) | Abrir um registo a partir de uma listagem sem perder a lista nem a navegação | `routed-dialog` (`presentation="page"`), `data-table`, `shell` | Donna ERP, Clientes (#43) |
| [Lista de cartões com imagem](lista-de-cartoes-com-imagem.md) | Listagens em que a imagem identifica o registo (pessoas, produtos) | `data-table` (`cardVariant="media"`) | Donna ERP, Clientes (#43) |
| [Ficha de registo](ficha-de-registo.md) | O Detalhe de um registo rico: quem é, o resumo, o que pede ação e tudo o que aconteceu | `routed-dialog`, `dashboard` (quadros), `StatusBadge`, `Tabs` | Donna ERP, Clientes (#43) |
| [Movimento de lista e Detalhe](movimento.md) | Abrir, voltar, filtrar e enviar sem perder de vista o que mudou | `routed-dialog`, `data-table`, `Tabs` | Donna ERP, Clientes (#43) |

Os padrões dependem dos blocos da **v0.4.0**. O exemplo vivo é o *Customers* deste protótipo (`@backoffice/examples`); a origem é a prototype HTML do Donna ERP (`prototypes/clientes/` em Marcio-RF/donna-erp).

## Como usar num projeto novo

1. Instale os blocos pelo registry (README, "Usar noutro projeto").
2. Escolha o padrão pela pergunta "o que o operador precisa fazer aqui?", não pela aparência.
3. Siga a anatomia na ordem; troque só os conteúdos de domínio (números, abas, sinais).
4. Mantenha as regras de largura, de scroll e de voltar: são elas que fazem as telas de projetos diferentes parecerem o mesmo sistema.
