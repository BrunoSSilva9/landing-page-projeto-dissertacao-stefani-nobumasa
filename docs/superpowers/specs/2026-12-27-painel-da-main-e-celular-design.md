# Painel da main, topo sem botão e correções de celular: design (27/12/2026)

Escopo aprovado pelo autor (Bruno Santos) na conversa de 27/12/2026. Design e plano aprovados em 27/12/2026.
Branch: `painel-imersivo`. Complementa `2026-12-26-painel-imersivo-design.md`; onde divergirem, vale este.

## Intenção
A versão imersiva agradou, com três ajustes: o painel de dados deve ser o mesmo que já está na `main`; o topo não deve
ter o botão destacado "Ver o painel"; e a página precisa funcionar bem no celular.

**Origem da diferença no painel:** o branch nasceu de uma cópia desatualizada. O painel em formato de relatório
(`2026-12-15-painel-relatorio-design.md`), integrado à `main` em 15/12/2026, nunca chegou aqui.

**Seria um fracasso:** o painel ficar "parecido" em vez de igual, ou o 3D sumir de alguma tela em que funciona hoje.

## O que não muda
A nuvem 3D da abertura, as torres 3D da história, os cartões das sete dimensões, os textos e os números das cenas, a
versão parada para quem pede menos movimento e os dados.

## 1. Painel de dados igual ao da main
- `src/painel/` fica **idêntico** ao de `origin/main` (commit `ea8c304`), com os testes dele.
- Entram também as funções novas de `src/dados/agregacao.ts` e o texto de introdução da seção, como na `main`.
- Saem as adições desta versão: a malha de 417 pontos, a animação das barras e o estilo próprio dos cartões.
- O fundo da seção continua névoa, como nas duas versões.

## 2. Topo
- Sai "Ver o painel", em todas as telas. "Explorar o painel", na abertura, continua.
- Até 980 px, onde os links do topo somem, entra um botão discreto **"Menu"**: só texto e contorno fino, sem fundo
  destacado. Ele abre uma lista com os quatro links de hoje: A pesquisa, Questionário, Painel, Método e ética.
- A lista fecha ao escolher um link, com Esc (o foco volta ao botão) ou com toque fora dela.

## 3. Celular

### Análise
Simulação no Edge em 320×568, 360×640, 390×844, 430×932, 600×960, 768×1024, 640×360 e 844×390. Não houve rolagem lateral
em nenhum tamanho medido.

| # | Problema encontrado | Correção |
|---|---|---|
| 1 | Celular deitado: pontos minúsculos em cima e texto fora da tela | Texto e pontos lado a lado, como no computador |
| 2 | 320×568: nomes sob as torres escondidos pelo texto | Reservar a faixa dos nomes; o texto começa depois dela |
| 3 | Cena mais alta que a tela só "chega" quando o texto já subiu | A cena se forma quando o começo dela encosta no topo |
| 4 | 320×568: "Explorar o painel" termina em 641 px, numa tela de 568 | Abertura mais compacta |
| 5 | Sem navegação até 980 px; o painel começa de 7 a 11 telas abaixo | Botão "Menu" (seção 2) |
| 6 | Alvos de toque de 23 a 40 px (nome do site, "Sobre a pesquisa", "Voltar ao topo", pausa) | Mínimo de 44 px |
| 7 | Nomes das torres em 11 px | Mínimo de 12 px, com nomes mais curtos |
| 8 | "Pausar animação" cobre texto ou número em telas baixas | Botão de 44×44 px só com ícone, no canto de cima |
| 9 | Erro ao desenhar os pontos parados quando a área mede zero | Não desenhar até haver medida |

O item 9 só apareceu ao capturar a página inteira com a ferramenta; não foi visto em uso normal.

### Regras
- **Lado a lado:** largura a partir de 900 px, **ou** a partir de 560 px com altura de até 500 px (celular deitado e zoom
  de 200%). Nos demais casos, desenho em cima e texto embaixo. CSS e JavaScript usam a mesma regra.
- **Nomes sob as torres:** Adm., Biol., Contáb., Letras e Agríc. Os nomes completos continuam na lista de cada cena.
- **Pausa:** só ícone quando empilhado ou com altura de até 500 px, sempre com nome para leitor de tela. No computador,
  continua com texto.
- **Links dentro de frases** não seguem o mínimo de 44 px; os do rodapé e dos créditos, que ficam sozinhos, seguem.

### Pronto quando
Nos oito tamanhos: sem rolagem lateral, nomes das torres visíveis com a cena no topo e alvos de toque com 44 px. Em
320×568, 360×640 e 844×390, "Explorar o painel" aparece na primeira tela. A gaveta de filtros do painel abre, filtra e
fecha por toque.

## Abordagens
- **Painel. Escolhida: juntar a `main` ao branch** e ficar com o painel dela. Refazer à mão duplicaria trabalho testado;
  copiar os arquivos sem merge deixaria o mesmo conflito para depois.
- **Celular. Escolhida: ajustar a cena atual.** Desligar o 3D no celular seria mais simples, mas contraria o pedido de
  mantê-lo. Uma página separada para celular duplicaria textos e números.

## Fora do escopo
Mudanças no painel da `main`, encurtar a história, impressão, push e publicação.

## Limites
A simulação não substitui aparelho real. Safari no iPhone e Chrome no Android precisam de um teste manual do autor.
Se algo do painel da `main` falhar no toque, será relatado, não corrigido aqui, para ele continuar igual.

## Fica com quem implementa
Espaçamentos finos e o desenho dos ícones de pausa e retomada, em CSS.
