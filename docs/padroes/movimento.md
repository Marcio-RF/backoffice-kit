# Movimento de lista e Detalhe

**v0.4.0** · ADR 0003 · referência viva: `prototypes/_kit/movimento.js` e `movimento.css` do Donna ERP, em uso em `prototypes/clientes/` (Marcio-RF/donna-erp#43)

## Quando usar

Em toda listagem com Detalhe em página. O movimento explica uma mudança (de onde veio, para onde foi, o que mudou); não é decoração. Se tirar a animação não faz perder informação, ela não entra.

## O que se move

| Momento | Movimento | Tempo |
|---|---|---|
| **Abrir** | O cartão é uma janela que cresce até virar a página: o conteúdo é revelado, nunca esticado. A imagem do registo é o **mesmo objeto** nos dois ecrãs e voa até ao destaque. A ficha monta-se à volta dela (nome, quadros, valores a contar, barras) | até 900 ms no total |
| **Voltar** | A imagem pousa no cartão de origem, e o cartão ou a linha acende-se uma vez | ~340 ms |
| **Entre Detalhes** | Avançar entra pela direita, voltar pela esquerda | ~280 ms |
| **Filtrar, ordenar, pesquisar** | As linhas antigas ficam até chegarem as novas. Quem fica anda até ao lugar novo, quem sai apaga-se primeiro, quem chega aparece depois | ~300 ms |
| **Abas e segmentos** | O marcador desliza da opção antiga para a nova; o painel entra do lado correspondente | ~280 ms |
| **Enviado, guardado** | O botão vira "✓ Enviado" no mesmo lugar; o registo alterado acende-se na lista | ~300 ms |

## Regras

- **A entrada completa só acontece ao abrir.** Trocar de aba, voltar e redesenhar não a repetem.
- **Uma só imagem viaja**, sempre a do destaque (a maior). Esmaecer uma na outra duplica o rosto, porque os recortes são diferentes.
- **Dois textos nunca se misturam:** o ecrã antigo sai de uma vez, o novo aparece.
- **A sidebar e o cabeçalho do shell ficam parados**, com nome de transição próprio.
- **Nada bloqueia.** Durante uma View Transition o navegador não entrega o toque a ninguém: um toque encerra a transição e vale no ecrã novo.
- **O estado final não depende do fim da animação** (separador escondido, transição interrompida). O estado parado é o visível; a animação só diz de onde veio.
- **Aberto direto** (F5, link), não há cartão de onde crescer: a página aparece no lugar.
- **`prefers-reduced-motion`:** só cor, opacidade e o valor final.

## Evitar

- Revelar secções ao rolar, e repetir a mesma entrada em todos os blocos.
- `:not(:only-child)` nos pseudo-elementos de View Transition: o Chrome ignorou a regra. Use `:only-child` para a exceção.
- Substituir `animation` em `::view-transition-old/new(root)` sem repor `mix-blend-mode: plus-lighter`: o que não mudou pisca.
- Comemorações em ações de rotina. No Donna ERP, faíscas só em "Dar parabéns".

## Neste kit

- **`routed-dialog`:** o cartão e a linha têm nome de transição pelo `href`; a imagem do cartão tem o seu (`routedImageName`) e o `RoutedDialogHighlight` é o destaque que a recebe (a Ficha de registo usa-o também para a foto, com `children` para o "Add photo"). Passos entre Detalhes deslizam por `data-routed-dir` (a raiz); a entrada completa só vale enquanto o quadro tem `data-entering` (900 ms, só ao abrir). Um toque durante uma transição encerra-a e repete-se sobre o que está sob o dedo.
- **`data-table`:** a primeira página de uma nova pesquisa, filtro ou ordem entra numa transição de tipo `list-change` (quem fica anda, quem sai apaga-se, quem chega aparece depois); uma resposta de uma consulta já trocada é descartada. O registo de onde se voltou leva `data-lit` e acende-se uma vez.
- **`Tabs`:** o marcador (`tabs-indicator`) desliza e o painel entra do lado da opção escolhida (`data-direction`).
- **Shell:** `[data-slot="sidebar-container"]` e `[data-slot="site-header"]` têm nome de transição próprio e não se mexem.
