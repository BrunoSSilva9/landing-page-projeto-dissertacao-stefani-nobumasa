# Painel imersivo: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar à página uma abertura 3D com os 417 participantes, uma história ao rolar e um painel com visual novo, sem mudar nenhum número.

**Architecture:** a geometria (posições, rolagem, projeção) é TypeScript puro em `src/cena/`, testável sem navegador. Dois desenhistas usam essa geometria: um parado, em canvas 2D, e um em Three.js, baixado depois. Os textos e números da história ficam no `index.html`, e um teste os compara com `painel.json`.

**Tech Stack:** Vite 8, TypeScript, React 18 (só no painel), Three.js 0.188.0, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-26-painel-imersivo-design.md`

## Global Constraints

- Única dependência nova: `three@0.188.0`; em desenvolvimento, `@types/three@0.188.0`. Lockfile versionado.
- Não alterar `scripts/`, `src/dados/*.json` nem `src/dados/agregacao.ts`.
- Exatamente 417 pontos. Nenhum ponto decorativo.
- Cada cena usa o total de uma só dimensão; os pontos são sorteados de novo em cada cena.
- Cores: `--noite:#06231B`, `--ponto:#8FE0C2`, `--acai-claro:#D58BC4`. Raios: 14, 6 e 2 px.
- Contraste AA, 360 px sem rolagem horizontal, `prefers-reduced-motion` respeitado, `.revelar` mantido.
- Interface e commits em pt-BR. Classes do painel com prefixo `pn-`.
- Commit só com autorização do Bruno; sem ela, entregar a mensagem pronta.
- Rodar a partir de `C:` maiúsculo. **Verificação completa**, em paralelo: `npm test -- src/dados src/cena src/testes`, `npm test -- src/painel` e `npm run build`.

## Review Focus

- O 3D falha no download ou perde o contexto gráfico: a versão parada continua na tela (Tarefa 4).
- Abrir direto em `?aba=pnaes#painel`: a página para no painel, na aba certa (Tarefa 6).
- Girar o celular ou redimensionar no meio de uma cena: pontos e rótulos se realinham (Tarefa 4).
- Tela baixa (640×360) ou zoom de 200%: o texto da cena não é cortado (Tarefa 6).
- Trocar filtros rapidamente: a malha mostra o último recorte, e recorte vazio mostra zero pontos acesos (Tarefa 5).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/cena/formacoes.ts` | posições dos pontos: nuvem e torres |
| `src/cena/roteiro.ts` | as cinco formações a partir dos dados |
| `src/cena/geometria.ts` | rolagem → progresso; enquadramento; projeção |
| `src/cena/parado.ts` | desenho em 2D |
| `src/cena/cena3d.ts` | desenho em Three.js; único arquivo que importa `three` |
| `src/cena/iniciar.ts` | escolhe o modo, liga eventos, pausa, trata falhas |
| `src/cena/inclinar.ts` | inclinação dos cartões |
| `src/painel/MalhaParticipantes.tsx` | os 417 pontos do painel |
| `src/painel/graficos/usaEntrada.ts` | avisa quando o gráfico aparece na tela |
| `index.html`, `src/main.tsx`, `src/painel/*` | alterados |

---

### Task 1: Posições dos pontos

**Files:** Create `src/cena/formacoes.ts`, `src/cena/roteiro.ts`. Test `src/cena/formacoes.test.ts`, `src/cena/roteiro.test.ts` (ambos com `// @vitest-environment node`).

**Interfaces:**
- Produces:
  - `type Formacao = { pontos: Float32Array; grupos: Uint8Array; bases: { x: number; y: number }[] }`
  - `nuvem(total: number, semente: number): Formacao`
  - `torres(contagens: number[], lado: number, semente: number): Formacao`
  - `interpolar(a: Float32Array, b: Float32Array, t: number, saida: Float32Array): void`
  - `type Cena = { id: 'abertura'|'todos'|'curso'|'renda'|'pnaes'; formacao: Formacao; rotulos: string[]; valores: number[]; destaque: number | null }`
  - `montarRoteiro(d: Dados): Cena[]`

Geometria das torres: camadas quadradas `lado × lado`, passo 1, vão de 2,5 entre torres. O conjunto fica centrado em x, y e z, e todas as torres têm a mesma base. `bases` guarda o centro da base de cada torre. Uma permutação com semente decide qual ponto ocupa cada vaga. A nuvem é uma esfera de raio 8, com um único grupo.
Lados: `todos` 7, `curso` 3, `renda` 4, `pnaes` 5. Rótulos curtos dos cursos: Adm., Biológicas, Contábeis, Letras, Eng. Agrícola.

- [ ] **Step 1: Testes que falham**

```ts
it('torres: um ponto por pessoa, no grupo certo', () => {
  const f = torres([95, 88, 85, 78, 71], 3, 1);
  expect(f.pontos.length).toBe(417 * 3);
  expect([0, 1, 2, 3, 4].map((g) => f.grupos.filter((x) => x === g).length)).toEqual([95, 88, 85, 78, 71]);
});
it('torres: mesma base e altura proporcional', () => {
  const f = torres([18, 9], 3, 1); // 2 camadas e 1 camada
  const ys = (g: number) => [...f.grupos].flatMap((x, i) => (x === g ? [f.pontos[i * 3 + 1]] : []));
  expect(Math.min(...ys(0))).toBeCloseTo(Math.min(...ys(1)));
  expect(Math.max(...ys(0)) - Math.min(...ys(0))).toBeCloseTo(1);
  expect(Math.max(...ys(1)) - Math.min(...ys(1))).toBeCloseTo(0);
});
it('mesma semente repete; outra semente embaralha', () => {
  expect(torres([200, 217], 5, 1).grupos).toEqual(torres([200, 217], 5, 1).grupos);
  expect(torres([200, 217], 5, 1).grupos).not.toEqual(torres([200, 217], 5, 2).grupos);
});
it('nenhum ponto coincide com outro dentro da torre'); // 417 chaves "x,y,z" distintas
it('nuvem: todos os pontos dentro do raio 8, sem NaN');
it('interpolar: t=0 dá a, t=1 dá b, t fora de 0..1 é limitado');
// roteiro.test.ts, com o painel.json real
it('valores do roteiro', () => {
  expect(montarRoteiro(dados).map((c) => [c.id, c.valores, c.destaque])).toEqual([
    ['abertura', [417], null], ['todos', [417], null],
    ['curso', [95, 88, 85, 78, 71], null], ['renda', [212, 139, 66], 0], ['pnaes', [132, 285], 0],
  ]);
});
it('nenhum grupo do roteiro tem menos de LIMITE_PEQUENO pessoas');
```

- [ ] **Step 2:** `npm test -- src/cena` → FAIL, módulos inexistentes.
- [ ] **Step 3:** Implementar. Os valores vêm de `combinacoes` e `populacao`, somados por dimensão.
- [ ] **Step 4:** `npm test -- src/cena` → PASS.
- [ ] **Step 5:** Commit: `feat: calcula as posições dos 417 pontos`

### Task 2: Rolagem, enquadramento e projeção

**Files:** Create `src/cena/geometria.ts`. Test `src/cena/geometria.test.ts` (ambiente node).

**Interfaces:**
- Produces:
  - `calcularProgresso(centros: number[], meio: number): number`: 0 a `centros.length - 1`. Entre dois centros, com fração `f`, vale `clamp((f - 0.25) / 0.5, 0, 1)`: a cena para, muda e para de novo.
  - `type Quadro = { dx: number; dy: number; escala: number; pxPorUnidade: number }`
  - `enquadrar(largura: number, altura: number): Quadro`
  - `projetar(p: { x: number; y: number; z: number }, q: Quadro, largura: number, altura: number, giro: number): { x: number; y: number; tamanho: number }`
  - `CAMERA = { distancia: 40, fov: 35 }`

`pxPorUnidade = altura / (2 · 40 · tan(17,5°))`. Largura ≥ 900 px: região de 50% × 75% da tela, `dx = 0,22 · largura`, `dy = 0`. Menor: região de 92% × 42%, `dx = 0`, `dy = -0,2 · altura`. `escala` faz caber 24 × 16 unidades na região. `projetar` aplica escala, giro em torno de y, perspectiva e deslocamento, com y da tela para baixo.

- [ ] **Step 1: Testes que falham**

```ts
it('progresso para nas cenas e anda entre elas', () => {
  const c = [500, 1500, 2500];
  expect(calcularProgresso(c, 0)).toBe(0);
  expect(calcularProgresso(c, 700)).toBe(0);
  expect(calcularProgresso(c, 1000)).toBeCloseTo(0.5);
  expect(calcularProgresso(c, 1300)).toBe(1);
  expect(calcularProgresso(c, 9999)).toBe(2);
});
it('a origem cai no centro deslocado', () => {
  const q = enquadrar(1440, 900);
  const p = projetar({ x: 0, y: 0, z: 0 }, q, 1440, 900, 0);
  expect(p.x).toBeCloseTo(720 + 0.22 * 1440);
  expect(p.y).toBeCloseTo(450);
});
it.each([[360, 640], [640, 360], [768, 1024], [1440, 900]])('todas as torres cabem em %i×%i');
// projeta cada ponto de curso, renda e pnaes com giro 0 e exige 0 ≤ x ≤ largura e 0 ≤ y ≤ altura
```

- [ ] **Step 2:** `npm test -- src/cena/geometria.test.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** Commit: `feat: liga a rolagem às cenas`

### Task 3: Abertura e história no HTML, com a versão parada

**Files:** Modify `index.html`, `src/main.tsx`, `src/testes/landing.test.ts`. Create `src/cena/parado.ts`, `src/cena/iniciar.ts`. Test `src/cena/iniciar.test.ts`.

**Interfaces:**
- Consumes: `montarRoteiro`, `calcularProgresso`, `enquadrar`, `projetar`.
- Produces:
  - `desenharParado(ctx: CanvasRenderingContext2D, cena: Cena, largura: number, altura: number): void`
  - `type Modo = 'parado' | '3d'`
  - `escolherModo(a: { menosMovimento: boolean; economia: boolean; webgl: boolean }): Modo`
  - `iniciarCena(raiz: HTMLElement, dados: Dados): Promise<void>`
  - Marcação: `div.cena#topo > div.cena-palco(canvas[aria-hidden], div.cena-rotulos[aria-hidden]) + header.hero[data-cena=abertura] + section.passo[data-cena=…]×4`. O palco é `position:sticky; top:0; height:100svh`.

A foto vai para `#pesquisa`, com o mesmo `alt` e a mesma legenda, `loading="lazy"` e sem `fetchpriority`. O menu ganha `a.nav-painel[href="#painel"]` "Ver o painel", visível em todas as larguras. Sem a classe `.js`, o palco some e as cenas viram blocos comuns.

- [ ] **Step 1: Testes que falham** (`landing.test.ts`; o teste da abertura deixa de remover a `figure` e mantém texto exato e ausência de dígitos)

```ts
it('cenas na ordem, com os títulos aprovados', () => {
  const cenas = [...lerLanding().querySelectorAll('section.passo')];
  expect(cenas.map((c) => c.getAttribute('data-cena'))).toEqual(['todos', 'curso', 'renda', 'pnaes']);
  expect(cenas.map((c) => c.querySelector('h2')!.textContent)).toEqual([
    'Cada ponto é uma pessoa', 'Os cinco cursos estão representados',
    'Cerca de metade tem renda familiar de até R$ 1.621', 'Quase um em cada três recebe ou recebeu PNAES',
  ]);
});
it('as listas têm os números do painel.json');
// curso, renda e pnaes: cada li traz .nome, .valor e .pct iguais a dimensoes, somarContagem e pct arredondado
it('as frases citam os totais dos dados'); // 417; 71 e 95; 212 e 51%; 132 e 32%, calculados do JSON
it('a foto fica em A pesquisa, com o crédito');
it('o menu tem o atalho para o painel');
// iniciar.test.ts
it('só usa 3D quando nada impede', () => {
  const ok = { menosMovimento: false, economia: false, webgl: true };
  expect(escolherModo(ok)).toBe('3d');
  expect(escolherModo({ ...ok, menosMovimento: true })).toBe('parado');
  expect(escolherModo({ ...ok, economia: true })).toBe('parado');
  expect(escolherModo({ ...ok, webgl: false })).toBe('parado');
});
it('canvas sem contexto 2D não lança erro');
```

- [ ] **Step 2:** `npm test -- src/testes src/cena` → FAIL.
- [ ] **Step 3:** Escrever marcação e CSS com os textos da spec. No celular, o texto da cena fica na metade de baixo, com fundo `--noite`.
- [ ] **Step 4:** Implementar `parado.ts` e `iniciar.ts`, só com o modo parado: redesenha quando muda a cena arredondada ou o tamanho. `main.tsx` chama `iniciarCena` com o `painel.json` importado dinamicamente.
- [ ] **Step 5:** `npm test -- src/testes src/cena` → PASS. Ver no navegador em 360 e 1440 px: as cinco cenas trocam ao rolar.
- [ ] **Step 6:** Commit: `feat: conta a pesquisa em quatro cenas ao rolar`

### Task 4: A cena em 3D

**Files:** Create `src/cena/cena3d.ts`. Modify `src/cena/iniciar.ts`, `index.html`, `package.json`, `package-lock.json`. Test `src/cena/iniciar.test.ts`.

**Interfaces:**
- Consumes: `Cena[]`, `interpolar`, `enquadrar`, `projetar`, `CAMERA`.
- Produces: `criarCena(canvas: HTMLCanvasElement, cenas: Cena[], aoFalhar: () => void): Cena3d`, com `type Cena3d = { irPara(progresso: number): void; apontar(x: number, y: number): void; redimensionar(largura: number, altura: number): void; animar(ligado: boolean): void; destruir(): void }`

Decisões: `InstancedMesh` com 417 esferas de raio 0,34, luz de hemisfério e direcional, névoa em `--noite`. `setViewOffset` aplica `dx` e `dy` para coincidir com `projetar`. Densidade de pixels no máximo 2 (1,5 abaixo de 900 px). A abertura gira devagar; nas torres, o mouse gira no máximo 0,12 rad. O progresso se aproxima do alvo a cada quadro, e cada ponto parte com um atraso próprio. `aoFalhar` dispara em `webglcontextlost` ou quando 60 quadros seguidos têm média acima de 40 ms.

- [ ] **Step 1:** `npm install three@0.188.0 --save-exact && npm install -D @types/three@0.188.0 --save-exact`; `npm audit` sem alerta novo.
- [ ] **Step 2: Testes que falham** (com `vi.mock('./cena3d')`)

```ts
it('falha ao baixar o 3D: a versão parada continua e nenhum erro escapa');
it('aoFalhar: chama destruir uma vez e volta a desenhar parado');
it('movimento reduzido: criarCena nunca é chamado');
it('Pausar animação: chama animar(false), e o texto vira "Retomar animação"');
it('aba oculta ou palco fora da tela chama animar(false); ao voltar, animar(true), exceto se pausado pela pessoa');
it('redimensionar repassa a nova largura e altura e reposiciona os rótulos');
```

- [ ] **Step 3:** `npm test -- src/cena` → FAIL.
- [ ] **Step 4:** Implementar `cena3d.ts` e ligar em `iniciar.ts`. O import acontece depois do evento `load`; o canvas 3D aparece sobre o parado só após o primeiro quadro.
- [ ] **Step 5:** `npm test -- src/cena` → PASS. `npm run build`: `three` em arquivo separado, até 160 KB com gzip.
- [ ] **Step 6:** Conferir no navegador em 360, 768 e 1440 px: transições, rótulos sob as torres, pausa e console sem erros.
- [ ] **Step 7:** Commit: `feat: anima os 417 pontos em 3D`

### Task 5: Painel com visual novo

**Files:** Create `src/painel/MalhaParticipantes.tsx`, `src/painel/graficos/usaEntrada.ts`. Modify `src/painel/Painel.tsx`, `src/painel/graficos/GraficoBarras.tsx`, `src/painel/graficos/GraficoAfirmacoes.tsx`, `src/painel/painel.css`. Test `src/painel/MalhaParticipantes.test.tsx`, `src/painel/graficos/graficos.test.tsx`, `src/painel/Painel.test.tsx`.

**Interfaces:**
- Produces: `MalhaParticipantes(props: { total: number; n: number })`; `usaEntrada(ref: RefObject<HTMLElement | null>): boolean`, que passa a `true` uma vez e já começa `true` sem `IntersectionObserver`.

- [ ] **Step 1: Testes que falham**

```tsx
it('acende um ponto por pessoa do recorte', () => {
  const { container, rerender } = render(<MalhaParticipantes total={417} n={95} />);
  expect(container.querySelectorAll('circle')).toHaveLength(417);
  expect(container.querySelectorAll('circle.aceso')).toHaveLength(95);
  rerender(<MalhaParticipantes total={417} n={0} />);
  expect(container.querySelectorAll('circle.aceso')).toHaveLength(0);
});
it('a malha é escondida do leitor de tela'); // a frase já diz o número
it('Painel: marcar e desmarcar filtros em sequência deixa a malha igual ao último recorte');
it('gráfico já visível sem IntersectionObserver'); // figure com a classe "visto"
it('gráfico ganha "visto" ao entrar na tela e não perde ao sair');
```

- [ ] **Step 2:** `npm test -- src/painel` → FAIL só nos novos.
- [ ] **Step 3:** Implementar componentes e CSS: cartão branco de 14 px por gráfico, `.pn-valor` com fundo branco, barras de 0 à largura final em 600 ms com atraso de 40 ms por item, entrada da aba em 250 ms. Tudo desligado em `prefers-reduced-motion` e na impressão. A malha some na aba de respostas abertas.
- [ ] **Step 4:** `npm test -- src/painel` → PASS, sem mudar nenhum teste antigo de número.
- [ ] **Step 5:** Commit: `feat: renova o visual do painel e mostra o recorte em pontos`

### Task 6: Cartões das dimensões e conferência final

**Files:** Create `src/cena/inclinar.ts`. Modify `index.html`, `src/main.tsx`, `src/testes/landing.test.ts`. Test `src/cena/inclinar.test.ts`.

**Interfaces:**
- Produces: `calcularInclinacao(x: number, y: number, largura: number, altura: number): { rx: number; ry: number }`, em graus, limitada a ±8; `ligarInclinacao(cartoes: Iterable<HTMLElement>): void`, que grava `--rx` e `--ry` e só age com `(hover: hover) and (pointer: fine)` e sem movimento reduzido.

- [ ] **Step 1: Testes que falham**

```ts
it('centro não inclina; cantos inclinam 8 graus; fora é limitado', () => {
  expect(calcularInclinacao(100, 50, 200, 100)).toEqual({ rx: 0, ry: 0 });
  expect(calcularInclinacao(200, 0, 200, 100)).toEqual({ rx: 8, ry: 8 });
  expect(calcularInclinacao(900, -900, 200, 100)).toEqual({ rx: 8, ry: 8 });
});
```

Em `landing.test.ts`, "seção em faixa névoa" vira "seção em fundo noite". Os testes de ordem, abas e títulos ficam como estão.

- [ ] **Step 2:** `npm test -- src/cena/inclinar.test.ts src/testes` → FAIL.
- [ ] **Step 3:** Implementar. `.revelar` fica no `li` e a inclinação no `a`, para as duas transformações não se anularem.
- [ ] **Step 4:** Rodar a verificação completa → tudo passa.
- [ ] **Step 5: Conferência no navegador**, com capturas em 360, 768 e 1440 px:
  - `document.documentElement.scrollWidth <= innerWidth` nas três larguras.
  - `?aba=pnaes#painel` abre no painel, com a aba PNAES ativa.
  - Em 640×360 e com zoom de 200%, o texto das cenas aparece inteiro.
  - Com movimento reduzido, `three` não é baixado e o conteúdo é o mesmo.
  - Sem JavaScript, as listas aparecem.
  - Contraste AA dos textos sobre `--noite` e do foco; percurso completo com Tab.
- [ ] **Step 6:** Entregar ao Bruno o texto proposto para atualizar o `CLAUDE.md` (cena, novas cores e raios, regra dos 417 pontos). Só gravar com aprovação.
- [ ] **Step 7:** Commit: `feat: dá profundidade aos cartões das sete dimensões`

Push e publicação de prévia na Vercel ficam fora deste plano e dependem de pedido.
