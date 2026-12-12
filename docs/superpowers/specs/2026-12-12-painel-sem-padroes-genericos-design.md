# Painel sem padrões genéricos — design aprovado (12/12/2026)

Aprovado pelo autor na conversa, com uma revisão: **o creme sai da página inteira**, não só do painel.

## Por quê
O painel repetia os cinco números do topo da landing numa faixa de "número grande + rótulo cinza", usava
pílulas, cartões brancos, degradê decorativo, códigos internos ("S4 ·") e barras todas iguais. O assunto é
"As Vozes dos Estudantes": o painel deve ler o recorte em palavras e apontar o achado só quando ele existe.

## Paleta (sem tons quentes de fundo)
| Token | Hex | Papel |
|---|---|---|
| --fundo | #FFFFFF | fundo da página (era creme #f6f1e7) |
| --nevoa | #EDF3EF | faixa chapada do painel (era degradê creme→verde) |
| --trilho | #E2EAE5 | trilho de barras, linhas da faixa do topo (era areia #efe6d4) |
| --borda | #D3DDD8 | bordas (era #e3dccd, quente) |
| neutro | #B9C5BF | "neutro" nas afirmações (era areia #cbbf9f) |
| floresta / verde / urucum-escuro | mantidos | urucum só para "discorda" e a barra mais alta de uma taxa |

## Mudanças
1. Faixa de indicadores → frase do recorte em Fraunces, acima das abas (some na aba de respostas abertas).
2. Títulos viram perguntas; gráficos de taxa ganham leitura calculada ("Média do recorte…; mais alto em…").
3. Taxas: traço da média do recorte + barra mais alta em urucum; grupos com n < 10 nunca são "mais alto"; empate não destaca.
4. Afirmações agrupadas pelas dimensões da landing, sem "S4 ·"; escala divergente (discorda à esquerda, concorda à direita, neutro dividido no eixo).
5. Filtros: caixas de marcar (checkbox) em vez de pílulas.
6. Respostas abertas: citações com fio lateral, sem cartão; "N pessoas escreveram isso".
7. Estado vazio/pequeno: texto + botão "Limpar filtros", sem caixa tracejada.
8. Dois raios: 2 px (barras) e 6 px (controles). Sem 999 px no painel.
9. Movimento: só a transição das barras ao filtrar + o reveal da landing.

## Decisão do implementador
Barras em HTML/CSS também no computador; Recharts removido — um só caminho de desenho, traço da média e
destaque triviais, ~100 KB a menos. Custo: sem tooltip (os valores já estão escritos).
