# Hero com o objetivo, 7 dimensões em destaque e créditos: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dizer na hero que a página é um painel de consulta, dar destaque às 7 dimensões em dois grupos e corrigir
os créditos.

**Architecture:** tudo no `index.html` (HTML e CSS inline da landing). Um teste novo em vitest lê o `index.html`
com `import html from '../../index.html?raw'` e `DOMParser`. O projeto não tem `@types/node`, então não use
`readFileSync`.

**Tech Stack:** Vite 8, Vitest (jsdom), HTML/CSS.

**Spec:** `docs/superpowers/specs/2026-12-15-hero-dimensoes-creditos-design.md`

## Global Constraints
- Sem número na hero. Sem mudanças em `src/painel/`, nas fontes, nas cores, na foto ou no rodapé verde.
- O efeito `.revelar` continua.
- Branch `painel-proprio`. Commits em português, verbo no presente, sem linha de coautoria.
- Sem rolagem horizontal de 360 a 1440 px.

## Review Focus
- Ordem de leitura das dimensões de 1 a 7 (leitor de tela e Tab). Teste na Task 2: os `a` dos dois grupos, em ordem de
  documento, têm números 1..7.
- Links das dimensões continuam abrindo a mesma aba. Teste na Task 2: `data-aba` de 1–3 é `perfil`, `socio`, `pnaes`, e
  de 4–7 é `percepcoes`.
- Contraste do número verde-claro (#1D9E75) sobre a névoa: só serve em tamanho grande (40 px). Conferir na Task 4.
- Celular 360 px: dois grupos empilhados, sem estouro. Conferir na Task 4.
- Hierarquia de títulos: `h2` da seção, `h3` dos grupos e `h4` dos itens, sem pular nível. Teste na Task 2.

---

### Task 1: texto do objetivo na hero

**Files:**
- Modify: `index.html`
- Create: `src/testes/landing.test.ts`

**Interfaces:**
- Produces: `lerLanding(): Document` em `src/testes/landing.test.ts`, usado pelas Tasks 2 e 3 no mesmo arquivo.

- [ ] **Step 1: teste que falha** (`describe('hero')`): `it('diz que a página é um painel de consulta')`.
  - `header.hero p.objetivo` tem exatamente o texto "Painel de consulta dos dados da dissertação: as respostas dos
    estudantes sobre permanência e PNAES, com filtros por curso, turno, renda e PNAES."
  - O elemento anterior a ele é `p.autora`.
  - O `textContent` da hero não contém nenhum dígito, exceto dentro do `img` e da `figcaption`. Teste assim: remova a
    `figure` de um clone da hero e verifique `/\d/` com `not.toMatch`.
- [ ] **Step 2:** `npx vitest run src/testes/landing.test.ts`. Expected: FAIL.
- [ ] **Step 3:** no `index.html`, insira `<p class="objetivo">` depois de `.autora`. Estilo: `.objetivo{margin-top:20px;
  font-size:18px;line-height:1.55;color:rgba(255,255,255,.92);max-width:30em}`.
- [ ] **Step 4:** `npx vitest run src/testes/landing.test.ts`. Expected: PASS.
- [ ] **Step 5:** commit com a mensagem `Diz na hero que a página é um painel de consulta`.

### Task 2: as 7 dimensões em dois grupos (versão B)

**Files:**
- Modify: `index.html`
- Test: `src/testes/landing.test.ts`

- [ ] **Step 1: testes que falham** (`describe('dimensões')`):
  - `it('dois grupos com os nomes das abas')`: os `h3` de `#secoes .grupo-dimensoes` são
    `['Perfil e PNAES', 'Percepções']`.
  - `it('ordem de 1 a 7 e mesmas abas de hoje')`: os `#secoes .grupo-dimensoes a`, em ordem, têm `.n` igual a
    `'1'…'7'` e `data-aba` igual a `['perfil','socio','pnaes','percepcoes','percepcoes','percepcoes','percepcoes']`.
  - `it('títulos dos itens em h4')`: há 7 `#secoes h4`, com os mesmos textos de hoje ("Perfil sociodemográfico e
    acadêmico" … "Intenção de persistência"), e nenhum `h3` dentro dos `a`.
  - `it('seção em faixa névoa, sem padding-top zerado')`: `#secoes` não tem atributo `style` e tem a classe `faixa`.
    O CSS contém `.faixa{background:var(--nevoa)}`.
- [ ] **Step 2:** `npx vitest run src/testes/landing.test.ts`. Expected: FAIL nos quatro.
- [ ] **Step 3: implemente.**
  - Substitua o `ol.secoes` por `div.grupos-dimensoes` com dois `div.grupo-dimensoes`. Cada grupo tem um `h3` e uma
    `ol class="secoes"` (a segunda com `start="4"`). Mantenha `href`, `data-aba` e `.revelar` dos `li`.
  - Troque o `h3` de cada item por `h4`.
  - CSS:
    - `.grupos-dimensoes`: grid de 2 colunas `minmax(0,1fr)`, gap 56px, `margin-top:40px`, `align-items:start`.
    - `.grupo-dimensoes h3`: 16px, peso 700, floresta, `padding-bottom:10px`.
    - `.secoes`: sem `columns`.
    - `.secoes a`: `grid-template-columns:52px 1fr`, `padding:22px 0`.
    - `.secoes .n`: `font-family:var(--serif)`, 40px, `line-height:1`, `color:var(--verde-claro)`, `font-weight:400`.
    - `.secoes h4`: 20px, `line-height:1.3`, floresta, com o sublinhado no hover que hoje está no h3.
    - `.secoes p`: 16px.
    - Em `@media (max-width:760px)`: `.grupos-dimensoes{grid-template-columns:1fr;gap:32px}`. Esta regra substitui a
      de `.secoes{columns:1}` em 700px.
  - Troque `style="padding-top:0"` por `class="faixa"` no `section#secoes`.
- [ ] **Step 4:** `npx vitest run src/testes/landing.test.ts`. Expected: PASS.
- [ ] **Step 5:** commit com a mensagem `Destaca as 7 dimensões em dois grupos, como as abas do painel`.

### Task 3: créditos

**Files:**
- Modify: `index.html`
- Test: `src/testes/landing.test.ts`

- [ ] **Step 1: teste que falha** (`describe('créditos')`): `it('o mestrado fica no bloco do PROFIAP')`.
  - Os blocos são os `div` de `.creditos`. O bloco cujo `.nome` é "Prof.ª Dr.ª Jamille Carla Oliveira Araújo" tem só
    os textos `['Prof.ª Dr.ª Jamille Carla Oliveira Araújo', 'Orientadora']` nos seus `p`.
  - O bloco cujo `.nome` é "PROFIAP" tem, nos seus `p`, os textos `['PROFIAP', 'Programa', 'Mestrado Profissional em
    Administração Pública', 'Unidade de análise: UFRA, campus Tomé-Açu']`.
- [ ] **Step 2:** `npx vitest run src/testes/landing.test.ts`. Expected: FAIL.
- [ ] **Step 3:** mova o `<p>Mestrado Profissional em Administração Pública</p>` para o bloco do PROFIAP, entre
  `.papel` e o parágrafo da unidade de análise.
- [ ] **Step 4:** `npm test`. Expected: todos passam.
- [ ] **Step 5:** commit com a mensagem `Move o nome do mestrado para o bloco do PROFIAP`.

### Task 4: verificação visual

- [ ] **Step 1:** `npm run build`. Expected: sem erros.
- [ ] **Step 2:** `npx vite preview --port 4173` em segundo plano. Tire capturas no Chrome headless a 360 e 1440 px
  (hero, `#secoes` e créditos). Antes da captura, remova a classe `js` do `html` ou adicione `.visivel`, para os
  blocos `.revelar` aparecerem.
- [ ] **Step 3:** confira:
  - `document.documentElement.scrollWidth <= innerWidth` nas duas larguras;
  - os grupos lado a lado a 1440 px e empilhados a 360 px;
  - o texto da hero legível sobre o verde;
  - o número de 40 px distinguível sobre a névoa.
- [ ] **Step 4:** encerre o preview. Corrija o que falhar e, se houver correção, faça commit com a mensagem
  `Ajustes da verificação visual`.
