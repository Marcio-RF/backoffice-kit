# Detalhe em página

**v0.4.0** · ADR 0003 · Marcio-RF/backoffice-kit#26, #27, #28, #29

## Quando usar

Sempre que algo abre a partir de uma listagem: Detalhe, criar, editar e ações longas. Use `presentation="dialog"` só para ações curtas que pedem foco protegido (confirmar, um campo e um botão).

## Anatomia

```
┌ sidebar ┬──────────────────────────────────────────────────────────┐
│         │ Início › Clientes › Juliana              [Buscar… ⌘K]    │  cabeçalho do shell (fica)
│         ├──────────────────────────────────────────────────────────┤
│         │ ← Clientes                                               │  voltar um passo
│         │ [conteúdo do Detalhe, largura toda]                      │  corpo no fluxo da página
│         │ …                                                        │
│         ├──────────────────────────────────────────────────────────┤
│         │                          [WhatsApp] [Editar] [Nova venda]│  rodapé fixo com as ações
└─────────┴──────────────────────────────────────────────────────────┘
          (a lista continua montada por baixo, hidden + inert)
```

## Regras

- **A lista nunca desmonta.** Esconda-a (`hidden` + `inert`); guarde `scrollY` ao abrir e reponha ao fechar. Nada recarrega ao voltar.
- **O scroll infinito pausa** com a lista escondida.
- **Voltar** por um só "←" com o nome de onde se veio ("← Clientes", "← Juliana"), que volta **um passo**, como o voltar do navegador e o gesto do Android, e repõe o scroll e a aba desse passo. Para ir direto à lista, o breadcrumb. Sem ×, sem Esc, sem clique fora, e nunca dois "voltar".
- **Breadcrumb com a trilha.** Ao abrir um registo a partir de outro (Cliente → venda), a trilha cresce: `Clientes › Juliana › Venda 18428`. Cada passo anterior é link.
- **Navegar dentro** troca o conteúdo com histórico.
- **Formulário alterado:** sair pergunta antes de descartar.
- **Movimento:** ver [Movimento de lista e Detalhe](movimento.md).
- **Largura toda** ao lado da sidebar. Coluna legível só em formulários (~960px) e em listas de leitura (~1.120px).
- **No celular** o cabeçalho do shell (menu e pesquisa) continua; o Detalhe ocupa o resto, com a barra de ações fixa com safe area.
- **A mesma URL** com F5 ou por link abre a `RoutedPage` com o mesmo conteúdo.

## Evitar

- Página comum que desmonta a lista (o cache do ADR 0002 é a rede de segurança para sair do módulo, não o caminho normal).
- Scroll próprio dentro do Detalhe: a janela é o único contentor de scroll.
- Voltar ao topo ao trocar uma aba ou um filtro interno do Detalhe.
