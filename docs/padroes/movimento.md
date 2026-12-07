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
