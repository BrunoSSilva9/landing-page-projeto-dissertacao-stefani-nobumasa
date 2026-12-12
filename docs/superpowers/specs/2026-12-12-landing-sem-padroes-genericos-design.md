# Landing sem padrões genéricos — design aprovado (12/12/2026)

Aprovado pelo autor na conversa, com a foto do campus enviada por ele. A fala de estudante no hero, prevista no
plano, foi retirada por pedido do autor (12/12/2026); o hero fica com título, autora, frase do achado e botão.

## Diagnóstico (o que saiu)
Faixa de cinco números com barras e contador; hero com degradês e ondas SVG; Fraunces + Inter; terracota como
acento (botão em pílula com sombra); cartão verde de 28 px; numerais 1–7 em cores alternadas sem sentido;
três números grandes (368/47/2); aviso com faixa colorida à esquerda; rótulo acima do nome nos créditos; menu
translúcido com desfoque; logotipo de folha genérico; seis raios de borda; texto repetido.

## Decisões
- Paleta: branco, verde-floresta chapado, névoa #EDF3EF, açaí #6A2A5C como único acento (só áreas pequenas e
  chapadas, nunca fundo nem degradê; também no painel: "discorda" e barra mais alta de uma taxa).
- Tipo: Newsreader (títulos, fala, frase) + Atkinson Hyperlegible Next (texto e interface).
- Hero: verde chapado; texto à esquerda (H1, autora, frase do achado, botão); foto do campus à direita.
  A foto (960×539 de origem) NÃO é usada em largura total: ampliada 1,5× ficaria mole. Recorte de 720×470
  (sem a marca d'água da UFRA), 112 KB em JPEG, exibida a ~495 px (1,45× de densidade).
- As sete dimensões viram links: abrem a aba do painel (evento `painel:aba`; sem JS, `?aba=…#painel`).
- Dois raios (2 px, 6 px); sem sombras; menu sólido; sem ícone de folha.
- O reveal ao rolar permanece (exigência do autor).

## Atribuição (pedido do autor, 12/12/2026)
- Nome da autora no hero, logo abaixo do título: "por Stéfani Cristina Iijima Nobumasa".
- Crédito da foto na legenda: "Foto: capa do perfil da UFRA no Facebook" (fotógrafo não identificado).
- Fonte (Atkinson Hyperlegible Next) mantida por decisão do autor.

## Anotações
- Foco: âmbar #E7B35A só sobre fundo escuro; #8A5200 (6,4:1) sobre fundo claro (o âmbar dava 1,9:1 no branco).
- A Atkinson não tem zero alternativo: o zero sempre sai cortado por uma barra. Mantida por legibilidade.
  Trocar por Public Sans, se preferir zero liso, é mudar uma linha (`--sans`).
- Verde × açaí no gráfico de afirmações: 2,95:1; a diferença também está na posição (lado do eixo) e no número.
