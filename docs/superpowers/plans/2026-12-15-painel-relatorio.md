# Painel em formato de relatório: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar ao painel a forma de um relatório, com controles suspensos de filtro, indicadores, cartões de gráfico e a
comparação do recorte com todos os participantes em cada gráfico.

**Architecture:** só `src/painel/`, `src/dados/agregacao.ts` e uma linha de texto no `index.html`. Funções novas e
puras em `agregacao.ts`, testadas antes. Componentes novos: `ControleFiltro`, `Indicadores` e `CartaoGrafico`.
`GraficoBarras` ganha a referência de "todos". CSS reescrito em `painel.css`, com o prefixo `pn-`.

**Tech Stack:** Vite 8, React 18, TypeScript, Vitest (jsdom) e Testing Library. Sem biblioteca nova.

**Spec:** `docs/superpowers/specs/2026-12-15-painel-relatorio-design.md`
**Mockup:** https://claude.ai/artifact/BAdYmUeqZFAkeLs2fqRsQ1

## Global Constraints
- Sem mudança em `painel.json`, `abertas.json` ou `gerar_dados.py`.
- Continuam valendo: grupos com menos de 10 pessoas escondidos, estado na URL, evento `painel:aba`, carregamento
  sob demanda e aba de respostas abertas.
- Paleta e fontes da landing (Newsreader e Atkinson Hyperlegible Next). Raios: 2 px nas barras, 6 px nos controles e
  8–10 px nos cartões e na moldura.
- Sem rolagem horizontal de 360 a 1440 px.
- Commits em português, com o verbo no presente e sem linha de coautoria.

## Review Focus
- O número de cada opção do controle suspenso bate com o recorte que essa opção produz (Task 1).
- Contagem abaixo de 10 nunca aparece como número no controle (Task 1 e Task 2).
- Teclado: Tab chega a cada controle; Enter ou Espaço abre; Esc fecha e devolve o foco; Tab sai do painel suspenso
  sem ficar preso (Task 2).
- A marca "todos" fica na posição certa e some quando não há filtro (Task 4).
- Celular em 360 px: faixa fixa sem quebra feia, gaveta rola e o rodapé fica visível (Task 7).

---

### Task 1: funções de dados novas

**Files:**
- Modify: `src/dados/agregacao.ts`
- Test: `src/dados/agregacao.test.ts`

**Interfaces (produz):**
- `contarOpcoes(d, selecao, dim): { opcao: string; n: number; rotuloN: string }[]`: para cada opção de `dim`, o tamanho
  do recorte com `selecao[dim] = [opcao]` e os outros filtros mantidos. `rotuloN` é `"0"`, `"menos de 10"` ou o
  número em pt-BR.
- `todosIndices(d): number[]`: índices de todas as combinações (atalho para `indicesDoRecorte(d, selecaoVazia)`).
- `temFiltro(selecao): boolean`.

- [ ] **Step 1: testes que falham.**
  - Com recorte Administração + até R$ 1.621, o controle de curso dá Administração 38, Ciências Biológicas 59,
    Ciências Contábeis 31, Letras 48 e Engenharia Agrícola 36. O de turno dá Noturno 38, Integral 0 e Não informado 0.
  - Sem filtro, `contarOpcoes(d, vazia, 'curso')` bate com as contagens do Looker (95, 88, 85, 78, 71).
  - Uma opção com n entre 1 e 9 tem `rotuloN === 'menos de 10'`.
- [ ] **Step 2:** `npx vitest run src/dados`. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run src/dados`. Expected: PASS.
- [ ] **Step 5:** commit `Conta quantas pessoas cada opção de filtro traria`.

### Task 2: controle suspenso e barra de filtros (computador)

**Files:**
- Create: `src/painel/filtros/ControleFiltro.tsx`
- Modify: `src/painel/filtros/Filtros.tsx`, `src/painel/filtros/GrupoFiltro.tsx` (recebe `rotuloN` por opção)
- Test: `src/painel/Painel.test.tsx` (função auxiliar `escolher(dim, opcao)` que abre o controle e marca a opção)

- [ ] **Step 1: testes que falham.**
  - O botão mostra "Curso" e "Todos"; depois de marcar Administração, mostra "Administração"; com duas opções, "2 cursos".
  - Abrir um controle fecha o outro. Esc fecha e devolve o foco ao botão. Clique fora fecha.
  - O botão tem `aria-expanded` e `aria-controls` apontando para o `fieldset`.
  - O link "Todos os cursos" limpa só o curso.
  - "Redefinir" aparece só com algum filtro e limpa tudo.
- [ ] **Step 2:** adaptar os testes existentes de `filtros e recorte` e `estado na URL` para usar `escolher`.
  Expected: FAIL.
- [ ] **Step 3:** implementar `ControleFiltro` (padrão de divulgação, sem `role="listbox"`). O painel suspenso tem
  `max-height: min(60vh, 420px)` com rolagem interna. `Filtros` monta a barra: "Recorte", os quatro controles e
  "Redefinir".
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** commit `Troca as caixas de marcar por controles suspensos de filtro`.

### Task 3: frase curta e indicadores com comparação

**Files:**
- Create: `src/painel/Indicadores.tsx`
- Modify: `src/painel/leitura.ts` (a frase perde os números), `src/painel/Painel.tsx`
- Test: `src/painel/leitura.test.ts`, `src/painel/Painel.test.tsx`

- [ ] **Step 1: testes que falham.**
  - Com Administração + até R$ 1.621, os indicadores dizem 38 / "de 417 no total", 26% / "todos: 32%",
    50% / "todos: 49%" e 97% / "todos: 90%".
  - Sem filtro: 417 e "todos os participantes", sem "todos: X%".
  - PNAES = Sim: o indicador de PNAES diz "definido pelo filtro".
  - Substituir o teste "a frase do recorte substitui a faixa de indicadores" por um que verifique a frase curta e os
    quatro indicadores.
- [ ] **Step 2:** `npx vitest run src/painel`. Expected: FAIL.
- [ ] **Step 3:** implementar. Os indicadores ficam num `<dl>` (rótulo em `dt`, valor e comparação em `dd`), com
  `aria-live="polite"` só na frase, não em cada número.
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** commit `Mostra indicadores do recorte comparados com todos`.

### Task 4: referência "todos" nas barras e escala de 0 a 100

**Files:**
- Modify: `src/painel/graficos/GraficoBarras.tsx`, `src/painel/Painel.tsx` (calcula `distribuicao` também com
  `todosIndices`)
- Test: `src/painel/graficos/graficos.test.tsx`

**Interfaces:** `ItemBarra` ganha `referencia?: number | null` (percentual de todos).

- [ ] **Step 1: testes que falham.**
  - Com `referencia: 53`, o traço tem `--r: 0.53` e o texto "todos: 53%" aparece.
  - Sem `referencia` (recorte = todos), não há traço nem texto.
  - Contagem com porcentagem é desenhada de 0 a 100, não até o maior valor (substitui o teste "contagem continua
    proporcional ao maior valor" nesse caso; contagem sem porcentagem, com base pequena, segue proporcional).
  - Barra de 0%: sem `.pn-barra`, valor com a classe `zero`.
  - A tabela acessível ganha a coluna "Todos (%)" quando há referência.
- [ ] **Step 2:** `npx vitest run src/painel/graficos`. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** commit `Compara cada barra com todos os participantes`.

### Task 5: cartões de gráfico, largura e "Ver como tabela"

**Files:**
- Create: `src/painel/graficos/CartaoGrafico.tsx`
- Modify: `src/painel/abas.ts` (`largura?: 1 | 2` e `colunasInternas?: 2` em moradia, subsistência, modalidades,
  como_conheceu e ingresso_modalidades), `src/painel/graficos/GraficoBarras.tsx`,
  `src/painel/graficos/GraficoAfirmacoes.tsx`, `src/painel/graficos/TabelaAcessivel.tsx` (prop `visivel`)
- Test: `src/painel/graficos/graficos.test.tsx`

- [ ] **Step 1: testes que falham.**
  - O cartão tem o título como `h3` e um botão "Ver como tabela" com `aria-pressed`.
  - Ao apertar, a tabela fica visível (sem a classe `pn-sr`) e o desenho sai. O botão vira "Ver como gráfico".
  - Afirmações: com filtro, "todos: X%" aparece ao lado do percentual de "concorda".
- [ ] **Step 2:** `npx vitest run src/painel/graficos`. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** commit `Põe cada gráfico num cartão, com a opção de ver como tabela`.

### Task 6: esconder as contagens que o filtro já responde

**Files:**
- Modify: `src/painel/abas.ts` (`respondidaPor` também em contagem: curso → `curso`, turno → `turno`,
  renda → `renda`), `src/painel/Painel.tsx` (a regra `respondido` vale para os dois tipos; o aviso diz qual gráfico
  saiu e por quê)
- Test: `src/painel/Painel.test.tsx`

- [ ] **Step 1: testes que falham.**
  - Curso = Administração: a aba Perfil não tem "Em que curso estão?" e mostra "O gráfico de curso está oculto: o
    filtro já escolhe um só curso."
  - Dois cursos marcados: o gráfico de curso volta.
  - A regra que já existe para PNAES continua passando.
- [ ] **Step 2–4:** FAIL → implementar → PASS.
- [ ] **Step 5:** commit `Esconde as contagens que o filtro já responde`.

### Task 7: moldura, barra fixa, abas e celular (CSS)

**Files:**
- Modify: `src/painel/painel.css` (reescrita), `src/painel/Painel.tsx` (estrutura da moldura),
  `src/painel/filtros/Filtros.tsx` (gaveta em acordeão), `src/painel/filtros/ResumoRecorte.tsx` (só no celular),
  `index.html` (texto da introdução da seção `#painel`: "Escolha o recorte na barra de filtros. Todos os números e
  gráficos do painel mudam juntos.")
- Test: `src/painel/Painel.test.tsx` (`no celular`), `src/testes/landing.test.ts`

- [ ] **Step 1: testes que falham.**
  - Celular: a gaveta tem um botão por filtro com `aria-expanded`; abrir "Curso" mostra as opções com contagem; o
    rodapé diz "Ver 38 participantes"; Esc fecha e devolve o foco (o teste atual continua).
  - Computador: não há etiquetas removíveis; a barra de filtros tem a classe `pn-barra-filtros`.
  - Introdução da seção com o texto novo.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** CSS: moldura (`.pn-relatorio`), barra fixa (`position: sticky; top: 64px` no computador e
  `top: 64px` no celular), grade 3/2/1 colunas, `grid-column: span 2` para `largura: 2`, abas segmentadas abaixo de
  640 px, indicadores 4 → 2 colunas e `prefers-reduced-motion` mantido.
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** commit `Monta o painel como um relatório, com barra de filtros fixa`.

### Task 8: verificação visual e de acessibilidade

- [ ] `npm run build` sem erro; conferir o tamanho de `Painel-*.js` (alvo: até +4 KB gzip em relação aos 7,08 KB atuais).
- [ ] Capturas com Playwright em 360, 390, 768, 1280 e 1440 px, nas abas Perfil, Socioeconômico, PNAES, Percepções e
  Respostas abertas, sem e com filtro (Administração + até R$ 1.621). Comparar com o mockup.
- [ ] Sem rolagem horizontal em nenhuma das larguras (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] Teclado do início ao fim: filtros, Redefinir, abas (setas), "Ver como tabela".
- [ ] Contrastes: traço de referência sobre a barra verde-claro (4,4:1, ok para gráfico, ≥ 3:1); #55645e sobre
  #F6F9F7 (5,9:1).
- [ ] Painel suspenso aberto perto do pé da tela: não sai da tela.
- [ ] commit só se houver ajuste: `Ajusta o painel após a revisão visual`.
