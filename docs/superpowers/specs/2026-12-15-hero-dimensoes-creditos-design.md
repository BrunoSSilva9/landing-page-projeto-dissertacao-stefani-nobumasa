# Hero com o objetivo, 7 dimensões em destaque e créditos: design aprovado (15/12/2026)

Aprovado pelo autor (Bruno Santos) na conversa de 15/12/2026. Mudança pequena, só no `index.html`.

## Intenção
Quem chega à página precisa saber de imediato que ela é um painel para consultar os dados da dissertação. As sete
dimensões do questionário são a porta de entrada do painel e merecem mais destaque, sem exagero. Nos créditos, o nome
do mestrado está no lugar errado, abaixo da orientadora.

## Decisões
- **Hero:** logo abaixo de "por Stéfani Cristina Iijima Nobumasa", entra o parágrafo "Painel de consulta dos dados da
  dissertação: as respostas dos estudantes sobre permanência e PNAES, com filtros por curso, turno, renda e PNAES."
  Branco, 18 px, no máximo ~30em de largura. Sem número. O resto da hero não muda.
- **7 dimensões, versão B do mockup:**
  - A seção `#secoes` ganha fundo névoa (#EDF3EF) e o respiro padrão de seção (sai o `padding-top:0`).
  - O título "Sete dimensões da permanência" e a introdução continuam.
  - Abaixo, dois grupos lado a lado, cada um com um `h3` que repete o nome da aba do painel: "Perfil e PNAES" (1–3) e
    "Percepções" (4–7).
  - Cada item tem o número em Newsreader de 40 px, verde-claro #1D9E75; o título em `h4` de 20 px, verde-floresta;
    e a descrição em 16 px, cor suave. Itens separados por fio de 1 px.
  - No celular (≤ 760 px), os dois grupos ficam empilhados.
  - Os links abrem a mesma aba de hoje.
  - A ordem de leitura segue de 1 a 7.
  - O parágrafo "Respostas abertas" continua abaixo.
  - O efeito `.revelar` continua (exigência anterior do autor).
- **Créditos:**
  - A orientadora fica só com nome e "Orientadora".
  - O bloco do PROFIAP fica com "Programa", depois "Mestrado Profissional em Administração Pública" e depois
    "Unidade de análise: UFRA, campus Tomé-Açu".

## Fora do escopo
Painel (`src/`), fontes, cores, a foto, o rodapé verde.

## Abordagens
- **A:** só aumentar números e títulos, sobre a faixa névoa.
- **B (escolhida):** a A mais a divisão nas duas partes do questionário. Os nomes dos grupos explicam por que as
  dimensões 4 a 7 abrem a mesma aba.

## Fica com quem implementa
Espaçamentos finos. Testes de estrutura que leem o `index.html`. Conferência visual em 360 e 1440 px, sem rolagem
horizontal.
