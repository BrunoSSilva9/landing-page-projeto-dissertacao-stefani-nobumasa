# Painel da main, topo e celular: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** deixar o painel idêntico ao da `main`, tirar "Ver o painel" do topo e corrigir a página no celular, mantendo todo o 3D.

**Architecture:** um merge de `origin/main` traz o painel, sem adaptação. A regra "lado a lado ou empilhado" passa a existir em um só lugar (`geometria.ts`), usada pelo JavaScript e conferida no CSS por teste. O menu do celular é um módulo pequeno, ligado em `main.tsx` como a inclinação dos cartões.

**Tech Stack:** Vite 8, TypeScript, React 18, Three.js 0.188.0, Vitest 5. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-27-painel-da-main-e-celular-design.md`

## Global Constraints

- `git diff ea8c304 -- src/painel` vazio ao fim de **cada** tarefa.
- A nuvem, as torres e os cartões das dimensões continuam em 3D; exatamente 417 pontos.
- Não alterar `scripts/` nem `src/dados/*.json`.
- Alvos de toque ≥ 44 px, exceto links dentro de frases. Nenhum texto abaixo de 12 px nas cenas.
- Interface e commits em pt-BR. `prefers-reduced-motion`, contraste AA e `.revelar` mantidos.
- Commits locais, sem push. O `CLAUDE.md` não entra em commit.
- Rodar a partir de `C:` maiúsculo. **Verificação completa**, em paralelo: `npm test -- src/dados src/cena src/testes src/menu`, `npm test -- src/painel` e `npm run build`.

## Review Focus

- Girar o celular no meio de uma cena: o layout troca e os nomes acompanham as torres (Tarefa 3).
- Girar o aparelho com o menu aberto: não sobra uma lista solta sobre a página larga (Tarefa 2).
- Janela com barra de rolagem perto do corte de 900 px: CSS e desenho escolhem o mesmo layout (Tarefa 3).
- Pausar pelo botão só com ícone: o leitor de tela ouve "Retomar animação" (Tarefa 3).
- Abrir `?aba=pnaes#painel` no celular: a página para no painel, na aba certa, com a barra de filtros abaixo do topo (Tarefa 4).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/painel/**`, `src/dados/agregacao*.ts` | vêm de `origin/main` |
| `src/menu.ts`, `src/menu.test.ts` | novos: abrir e fechar o menu |
| `src/cena/geometria.ts` | regra do layout, enquadramento, centro das cenas |
| `src/cena/iniciar.ts`, `parado.ts`, `cena3d.ts`, `roteiro.ts` | usam a regra; pausa; medida zero; nomes curtos |
| `index.html`, `src/main.tsx`, `src/testes/landing.test.ts` | topo, CSS e testes da landing |

---

### Task 1: Painel da main

**Files:** Merge de `origin/main`. Delete `src/painel/MalhaParticipantes.tsx`, `src/painel/MalhaParticipantes.test.tsx`, `src/painel/graficos/usaEntrada.ts`, `src/painel/graficos/usaEntrada.test.tsx`. Resolve `src/testes/landing.test.ts`.

- [ ] **Step 1:** `git fetch origin && git rev-parse --short origin/main` → `ea8c304`. Se for outro commit, parar e avisar o Bruno.
- [ ] **Step 2:** `git merge --no-ff --no-commit origin/main` → conflitos esperados em `Painel.tsx`, `GraficoAfirmacoes.tsx`, `GraficoBarras.tsx`, `painel.css` e `landing.test.ts`.
- [ ] **Step 3:** Resolver: `git checkout origin/main -- src/painel` e `git rm -f` nos quatro arquivos acima. Em `landing.test.ts`, manter os blocos dos dois lados. Em `index.html`, conferir que a introdução de `#painel` é a da `main` e que `.cena` está intacta.
- [ ] **Step 4:** Conferir:
  - `git diff ea8c304 -- src/painel src/dados` → vazio.
  - `git grep -nE "MalhaParticipantes|usaEntrada|pn-malha" -- src index.html` → nada.
  - `git grep -n "<<<<<<<" -- src index.html` → nada.
- [ ] **Step 5:** Verificação completa → tudo passa, inclusive o teste da introdução vindo da `main`.
- [ ] **Step 6:** Commit do merge: `Traz para a versão imersiva o painel em formato de relatório da main`

### Task 2: Topo sem "Ver o painel" e com menu no celular

**Files:** Create `src/menu.ts`, `src/menu.test.ts`. Modify `index.html`, `src/main.tsx`, `src/testes/landing.test.ts`.

**Interfaces:**
- Produces: `ligarMenu(nav: HTMLElement): void`. Usa `button.nav-menu` e `ul#nav-lista` dentro de `nav`. Alterna `aria-expanded` e a classe `aberto` no `nav`.

Marcação: `<button type="button" class="nav-menu" aria-expanded="false" aria-controls="nav-lista">Menu</button>` antes da `ul`. O botão só aparece com `.js` e até 980 px. A classe `aberto` só tem efeito dentro dessa mesma media query, então girar o aparelho desfaz a lista suspensa. Botão com 44 px de altura, texto branco, contorno `rgba(255,255,255,.45)`, sem fundo. A lista abre sob o topo, em `--noite`, com links de 48 px de altura.

- [ ] **Step 1: Testes que falham**

```ts
// landing.test.ts: substitui "o menu tem o atalho para o painel…"
it('o topo não tem botão destacado e leva ao painel pela lista', () => {
  const nav = lerLanding().querySelector('nav')!;
  expect(nav.querySelector('.nav-painel')).toBeNull();
  expect(nav.textContent).not.toContain('Ver o painel');
  expect([...nav.querySelectorAll('#nav-lista a')].map((a) => a.getAttribute('href')))
    .toEqual(['#pesquisa', '#secoes', '#painel', '#metodo']);
  expect(nav.querySelector('button.nav-menu')!.getAttribute('aria-controls')).toBe('nav-lista');
});
// menu.test.ts: nav montado no jsdom com botão e quatro links
it('o botão abre e fecha', …);                      // aria-expanded "true"/"false" e classe aberto
it('escolher um link fecha', …);
it('Esc fecha e devolve o foco ao botão', …);       // document.activeElement === botão
it('Esc com o menu fechado não mexe no foco', …);
it('toque fora fecha; toque dentro da lista, não', …);
it('nav sem botão não lança erro', …);
```

- [ ] **Step 2:** `npm test -- src/menu src/testes` → FAIL.
- [ ] **Step 3:** Implementar `menu.ts`, a marcação e o CSS. Remover `.nav-painel` da marcação e do CSS. Chamar `ligarMenu` em `main.tsx`.
- [ ] **Step 4:** Mesmo comando → PASS. Ver em 320, 390 e 1440 px: nome do site inteiro, lista abre, links rolam até a seção.
- [ ] **Step 5:** Commit: `feat: troca o botão do topo por um menu discreto no celular`

### Task 3: Cenas no celular em pé e deitado

**Files:** Modify `src/cena/geometria.ts`, `src/cena/iniciar.ts`, `src/cena/parado.ts`, `src/cena/cena3d.ts`, `src/cena/roteiro.ts`, `index.html` e os testes `geometria.test.ts`, `iniciar.test.ts`, `roteiro.test.ts`, `landing.test.ts`.

**Interfaces:**
- Produces, em `geometria.ts`:
  - `LADO_A_LADO = '(min-width:900px), (min-width:560px) and (max-height:500px)'`
  - `EMPILHADO = '(max-width:559.98px), (max-width:899.98px) and (min-height:500.02px)'`
  - `estaLadoALado(): boolean`, que lê `window.matchMedia(LADO_A_LADO).matches`
  - `enquadrar(largura: number, altura: number, ladoALado: boolean): Quadro` (o terceiro parâmetro deixa de ser a largura da janela)
  - `centroDaCena(topo: number, alturaDaCena: number, alturaDoPalco: number): number` = `topo + min(alturaDaCena, alturaDoPalco) / 2`

Valores: lado a lado, região de 50% × 75%, `dx = 0,22 · largura`; com altura do palco até 436 px (tela de 500 menos o topo), 64% da altura. Empilhado: 92% × 36%, `dy = -0,24 · altura`, e o texto começa em `50svh`.

- [ ] **Step 1: Testes que falham**

```ts
// geometria.test.ts. Os testes atuais passam a informar ladoALado: true ou false.
it.each([[640, 296], [720, 386], [844, 326], [900, 636], [1440, 836]])(
  'lado a lado em %i×%i: torres fora do texto e nomes dentro do palco', …);
// texto termina em max(24, (l - 1180)/2 + 24) + min(480, 0.42 * l)
// para cada base: projetar(base).y + tamanho * 1.4 + 39 <= altura
it.each([[320, 504], [360, 576], [390, 780], [430, 868], [768, 960]])(
  'empilhado em %i×%i: os nomes terminam antes do texto', …);
// projetar(base).y + tamanho * 1.4 + 39 <= 0.5 * (altura + 64) - 14
it('cena mais alta que o palco se forma quando o começo dela encosta no topo', () => {
  expect(centroDaCena(1000, 600, 500)).toBe(1250);
  expect(centroDaCena(1000, 400, 500)).toBe(1200);
});
// landing.test.ts
it('o CSS usa as mesmas regras de layout do desenho', () => {
  const css = lerLanding().querySelector('style')!.textContent!;
  expect(css).toContain(`@media ${LADO_A_LADO}{`);
  expect(css).toContain(`@media ${EMPILHADO}{`);
  expect(css).not.toMatch(/@media \((min-width:900px|max-width:899px)\)\{/);
});
it('nenhum nome de torre abaixo de 12 px'); // font-size das regras .cena-rotulos no <style>
// roteiro.test.ts
it('nomes curtos dos cursos'); // ['Adm.', 'Biol.', 'Contáb.', 'Letras', 'Agríc.']
// iniciar.test.ts. montarMarcacao passa a dar 1000×700 ao palco.
it('sem medida, não desenha nem lança erro; ao ganhar tamanho, desenha');
// palco 0×0 com contexto 2D falso: createRadialGradient não é chamado; após resize para 360×576, é chamado 417 vezes
it('girar o aparelho troca o layout e reposiciona os nomes');
// matchMedia falso muda LADO_A_LADO de false para true, 360×576 → 640×296, evento resize: style.left muda
it('o botão de pausa troca o nome acessível'); // textContent 'Pausar animação' → 'Retomar animação', data-pausado
```

- [ ] **Step 2:** `npm test -- src/cena` e `npm test -- src/testes`, em paralelo → FAIL nos novos.
- [ ] **Step 3:** Implementar `geometria.ts` e trocar os três usos de `window.innerWidth` como terceiro argumento por `estaLadoALado()`. Em `iniciar.ts`, usar `centroDaCena` no progresso e sair de `desenhar` quando largura ou altura for zero.
- [ ] **Step 4:** CSS: trocar as media queries das cenas pelas duas regras. Rótulos com 12 px. Em telas de até 500 px de altura, abertura com título de 36 px, texto de 15 px e espaçamentos menores. Empilhado: abertura com `padding-top:20svh`, título de 38 px e texto de 15 px.
- [ ] **Step 5:** Pausa: o texto fica num `span`; empilhado ou com altura até 500 px, o `span` fica visualmente oculto e o ícone é desenhado em CSS por `data-pausado`. Botão de 44×44 px a 8 px do topo do palco e da borda direita.
- [ ] **Step 6:** `npm test -- src/cena` e `npm test -- src/testes` → PASS.
- [ ] **Step 7:** Conferir no navegador, com 3D, em 320×568, 360×640, 390×844, 640×360, 844×390, 911×700 e 1440×900: nomes visíveis com o começo da cena no topo; `.hero .btn` termina antes de `innerHeight` nos três tamanhos pedidos na spec.
- [ ] **Step 8:** Commit: `fix: ajusta as cenas em 3D ao celular em pé e deitado`

### Task 4: Toque e conferência final

**Files:** Modify `index.html`, `src/testes/landing.test.ts`.

- [ ] **Step 1:** CSS: 44 px de altura mínima em `.marca`, `.link-claro`, `footer a[href="#topo"]` e nos links de `.creditos`, por `min-height` com `display:inline-flex` e `align-items:center`, sem mudar o tamanho da letra.
- [ ] **Step 2:** Auditoria automática nos oito tamanhos da spec, em lotes de dois navegadores, cada lote em até um minuto. Medir: `scrollWidth - innerWidth` = 0; nenhum `a`, `button` ou `select` visível com menos de 44 px, exceto links dentro de frases; nenhum texto das cenas abaixo de 12 px; nenhum erro no console. A altura mínima é conferida aqui, porque o jsdom não calcula layout.
- [ ] **Step 3:** Painel por toque, em 360×640: abrir "Filtros", marcar Administração, conferir "95 de 417 participantes", fechar; trocar de aba; "Ver como tabela". Falha que exista também na `main` é relatada, não corrigida.
- [ ] **Step 4:** Regressões: `?aba=pnaes#painel` em 360 e 1440 px; movimento reduzido sem baixar `cena3d`; sem JavaScript, as listas das cenas aparecem.
- [ ] **Step 5:** Comparar o painel com o da `main`, lado a lado, em 360 e 1440 px, nas seis abas.
- [ ] **Step 6:** Verificação completa → tudo passa; `git diff ea8c304 -- src/painel` vazio.
- [ ] **Step 7:** Commit: `fix: aumenta as áreas de toque no celular`
- [ ] **Step 8:** Entregar ao Bruno o texto atualizado para o `CLAUDE.md`, agora com o painel em relatório e a regra de layout. Só gravar com aprovação.

Depois das tarefas: uma revisão independente do intervalo de commits deste plano. Push e prévia na Vercel dependem de pedido.
