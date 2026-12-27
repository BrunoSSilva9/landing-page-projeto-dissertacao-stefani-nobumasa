# Painel em formato de relatório: design

Data: 15/12/2026
Situação: aprovado em 15/12/2026, com o açaí no maior resultado
Mockup: https://claude.ai/artifact/BAdYmUeqZFAkeLs2fqRsQ1 (computador com o filtro de curso aberto, celular e gaveta de filtros)

## 1. Problema

Capturas do painel atual (recorte Administração + renda até R$ 1.621, aba Perfil):

- **Os filtros parecem um formulário solto, não parte do painel.** São quatro grupos de caixas de marcar espalhados na
  largura, com alturas diferentes (curso tem 5 linhas, PNAES tem 1), direto sobre o fundo da seção. Ocupam uns 330 px
  de altura antes do primeiro número.
- **O mesmo estado aparece três vezes:** nas caixas marcadas, nas etiquetas "Administração ×" e na frase do recorte.
- **Os gráficos flutuam na faixa verde**, sem moldura. Não dá para ver onde termina um e começa o outro, nem que os
  filtros controlam esse conjunto.
- **O recorte não se compara com nada.** "45% moram com os pais" não diz se isso é muito ou pouco. A pergunta de quem
  filtra é "este grupo é diferente do total?", e o painel não responde.
- **Gráfico que o filtro já responde:** com um curso escolhido, "Em que curso estão?" mostra 100% e quatro barras de 0%.
  O painel já esconde as taxas de PNAES nesse caso, mas não as contagens.
- **Barras de 0%** viram um traço solto, que parece erro de desenho.
- **No celular**, a faixa fixa mistura o botão "Filtros (2)", o total e as etiquetas sem hierarquia.

## 2. Intenção

Fazer o painel funcionar como um **relatório**, no espírito do Looker Studio: uma moldura única com a barra de
controles no topo, números-resumo logo abaixo, páginas (abas) e gráficos em cartões. A diferença para o Looker é a
leitura dos dados: cada gráfico mostra o recorte **e** a referência de todos os participantes, para a comparação
aparecer sem esforço.

## 3. O que muda (ver o mockup)

### 3.1 Moldura do relatório
- Uma superfície branca com borda (#D3DDD8) e raio de 10 px, sobre a névoa da seção. Dentro dela, de cima para baixo:
  barra de filtros, frase e indicadores, abas, área dos gráficos (névoa clara #F6F9F7).
- **Isto reverte de propósito dois pontos de 12/12** ("cartões brancos" e "faixa de indicadores"). Agora há um motivo
  que não havia: os cartões delimitam o que o filtro controla, e os indicadores trazem a comparação com o total, que é
  informação nova (não repetem os números da landing).

### 3.2 Barra de filtros (computador e tablet)
- Rótulo "Recorte" seguido de **quatro controles suspensos**, como no Looker: cada botão mostra o nome do filtro em
  pequeno e o valor escolhido ("Curso / Administração", "Turno / Todos", "2 cursos" quando há mais de um).
- Controle com filtro ativo: fundo menta (#d9efe6) e borda floresta. Sem filtro: branco com borda cinza.
- Ao abrir: um painel suspenso com caixas de marcar (seleção múltipla, aplicada na hora, como hoje), cada opção com
  **quantas pessoas traria** mantidos os outros filtros. Opção que zera o recorte fica esmaecida, mas continua
  clicável. No rodapé do painel suspenso, o link "Todos os cursos" limpa só aquele filtro.
- **Contagens abaixo de 10 aparecem como "menos de 10"** (o 0 aparece como 0). Assim o controle não expõe grupos
  pequenos que o painel já esconde.
- À direita da barra, "Redefinir" com ícone. O botão só aparece quando há algum filtro.
- A barra fica **fixa no topo ao rolar** (abaixo do menu da landing, `top: 64px`), para os filtros estarem sempre à mão.
- Acessibilidade: padrão de divulgação (botão com `aria-expanded` e `aria-controls`; dentro dele, um `fieldset` com
  `legend` e caixas de marcar reais). Esc fecha e devolve o foco ao botão; clique fora fecha; um só aberto por vez.
- As etiquetas "Administração ×" saem do computador, porque os controles já mostram o estado. Ficam no celular.

### 3.3 Frase e indicadores
- A frase do recorte fica, mais curta e no alto do relatório: "38 participantes de Administração, com renda familiar
  até R$ 1.621". Os números que ela trazia viram os indicadores.
- **Quatro indicadores**, cada um com o valor do recorte e, embaixo, o valor de todos:
  Participantes (38, "de 417 no total"), Recebem ou receberam PNAES (26%, "todos: 32%"), Já pensaram em abandonar
  (50%, "todos: 49%") e Pretendem concluir (97%, "todos: 90%").
- Sem filtro, a linha de baixo diz "todos os participantes" e não compara.
- Indicador que o filtro define (por exemplo, PNAES com Sim marcado) mostra "definido pelo filtro" em vez de 100%. É a
  mesma regra que `leitura.ts` já segue.

### 3.4 Abas
- Ficam como hoje no computador (sublinhado floresta). No celular viram um controle segmentado 3 × 2, com a aba
  ativa em branco sobre o trilho. Todas continuam visíveis, sem rolagem lateral.

### 3.5 Cartões de gráfico
- Cada gráfico num cartão branco: título em Newsreader, botão "Ver como tabela" (ícone com `aria-label`) no canto.
- **Barras de contagem em escala de 0 a 100%**, e não mais proporcionais à maior contagem, para o recorte e o total
  dividirem a mesma escala. A contagem continua entre parênteses.
- **Marca de referência:** um traço vertical escuro (#1f2a26, com contorno branco) na posição do percentual de todos
  os participantes, e o texto "todos: 53%" sob a barra, alinhado à direita. Legenda única acima da grade: "▮ Este
  recorte (38)" e "┃ Todos os participantes (417)". Sem filtro, nem traço nem legenda.
- Barra de 0%: só o trilho, sem o toco de 2 px. O valor aparece em cinza.
- **Maior resultado em açaí** (pedido na aprovação, 15/12): em cada gráfico de contagem, a barra de maior porcentagem
  (e as empatadas com ela) fica em açaí (#6A2A5C). Com base pequena (menos de 10), sem destaque. Nas taxas continua a
  regra de antes: o grupo mais alto com n ≥ 10, sem empate. A legenda acima da grade traz "Maior resultado do
  gráfico". Nas afirmações o açaí continua sendo "discorda".
- **Largura por gráfico:** grade de 3 colunas a partir de 1100 px, 2 colunas de 700 a 1099 px, 1 coluna abaixo disso.
  Gráficos com muitas categorias (moradia, subsistência, modalidades) ocupam 2 colunas e quebram as barras em duas
  colunas internas.
- Taxas: continuam com o traço da média do recorte (agora tracejado, para não se confundir com o traço cheio de
  "todos") e o destaque em açaí. Não ganham a marca de "todos", para não
  haver dois traços na mesma barra. A leitura calculada diz a média de todos quando há filtro.
- Afirmações: escala divergente igual à atual, em largura total. Ao lado de "concorda", o texto "todos: X%".
- "Ver como tabela" troca o desenho por uma tabela visível (Categoria, Recorte, %, Todos %). A tabela oculta para leitor
  de tela continua existindo quando o desenho está à vista.

### 3.6 Gráficos que o filtro já responde
- Regra geral: uma **contagem** cujo id é uma dimensão de filtro (curso, turno, renda) some quando esse filtro tem uma
  só opção marcada. Uma linha avisa: "O gráfico de curso está oculto: o filtro já escolhe um só curso."

### 3.7 Celular (< 640 px)
- Faixa fixa: "**38** de 417 participantes" e o botão escuro "Filtros · 2". Embaixo, etiquetas removíveis.
- Gaveta de baixo para cima com **acordeão**: cada filtro mostra o nome e o valor atual; aberto, as opções com
  contagem. Rodapé fixo com "Limpar tudo" e "Ver 38 participantes".
- Indicadores em grade 2 × 2; cartões em uma coluna.

## 4. Não muda
- Dados, `agregacao.ts` (exceto as funções novas), regra de grupos pequenos (< 10), estado na URL, evento
  `painel:aba`, carregamento sob demanda, aba de respostas abertas e paleta da landing.
- Nada de biblioteca de gráficos ou de componentes: continua HTML e CSS.

## 5. Riscos
- **Painel suspenso dentro de barra fixa:** precisa caber na tela. Altura máxima de `min(60vh, 420px)` com rolagem
  interna.
- **Contraste:** o traço de referência sobre a barra verde-claro precisa do contorno branco para ser visto. O texto
  cinza #55645e sobre #F6F9F7 dá 5,9:1, ok.
- **Testes do painel** clicam direto nas caixas de marcar. Com os controles suspensos, eles precisam abrir o controle
  antes, com uma função auxiliar `escolher(dimensao, opcao)`.
- **Privacidade:** este redesenho não resolve a exposição das combinações pequenas em `painel.json` (ver a análise
  anterior). Os números novos (contagem por opção, total) são calculados no navegador a partir do mesmo arquivo. Se a
  correção de privacidade mudar o formato dos dados, ela deve vir antes.
