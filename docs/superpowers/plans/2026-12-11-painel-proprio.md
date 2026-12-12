# Painel próprio de dados: plano de implementação

> **Para agentes:** sub-skill obrigatória: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas de seleção (`- [ ]`) para acompanhamento.

**Objetivo:** substituir o iframe do Looker Studio na landing por um painel React próprio, com todos os gráficos e os 4 filtros, legível no celular e com os mesmos números do Looker.

**Arquitetura:** um script Python lê a planilha localmente e gera `src/dados/painel.json`, que contém só contagens somadas por combinação de filtros e é conferido contra os números do Looker. O Vite usa o `index.html` atual como entrada. Um módulo React é carregado tarde, quando a pessoa se aproxima de `#painel`, e monta o painel em `#painel-app`. Funções puras em `agregacao.ts` aplicam os filtros e somam; os componentes Recharts só desenham.

**Tecnologias:** Python 3 (só biblioteca padrão), Vite, React 18, TypeScript, Recharts, Vitest, Testing Library e jsdom.

**Spec:** `docs/superpowers/specs/2026-12-11-painel-proprio-design.md`. Leia junto com este plano.

## Restrições globais

- A planilha (`C:/Slides/PLANILHA DE RESPOSTAS DOS QUESTIONÁRIOS.xlsx`) nunca entra no repositório. O `.gitignore` deve conter `*.xlsx`, `node_modules` e `dist`.
- Base de respostas: só as linhas cuja coluna 1 começa com `Li o TCLE e concordo`, ou seja, 417 linhas.
- `painel.json` não contém nenhuma linha individual nem texto ligado a perfil.
- Pacote JS do painel: no máximo **200 KB comprimido** (gzip), carregado de forma tardia.
- Limite de grupo pequeno: `LIMITE_PEQUENO = 10`.
- Percentuais arredondados com `Math.round` (Python: `round(x + 1e-9)`), exibidos como `51%`.
- Textos em português do Brasil e números com `toLocaleString('pt-BR')`.
- Layout legível a partir de 360 px de largura, sem rolagem horizontal da página.
- Respeitar `prefers-reduced-motion` (desligar a animação do Recharts com `isAnimationActive={false}`).
- Paleta e fontes vêm das variáveis CSS já definidas no `:root` do `index.html` (`--floresta`, `--verde`, `--verde-claro`, `--urucum`, `--urucum-escuro`, `--areia`, `--areia-2`, `--borda`, `--suave`, `--serif`, `--sans`).
- Cores do gráfico de afirmações: Concorda `var(--verde-claro)`, Neutro `#cbbf9f`, Discorda `var(--urucum)`, Não informado `#e3dccd`.

## Pontos de atenção para a revisão

1. **Recorte sem ninguém** (por exemplo, uma combinação de filtros inexistente): o painel mostra "Nenhum participante neste recorte" e nunca `NaN%` nem divisão por zero. Testado nas Tarefas 2 e 4.
2. **Todas as opções de um filtro marcadas** devem dar o mesmo resultado que nenhuma marcada. Testado na Tarefa 2.
3. **Rótulos longos em 360 px** (como "S6 · Práticas pedagógicas contribuem para a aprendizagem"): quebram linha, nunca são cortados com "…". Testado na Tarefa 3 e conferido por captura de tela na Tarefa 6.
4. **Categoria com zero no recorte** continua aparecendo com 0, e a ordem das barras não muda entre filtros. Testado na Tarefa 2.
5. **Busca nas respostas abertas** ignora acento e maiúsculas ("nao" encontra "Não"). Testado na Tarefa 5.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `scripts/gerar_dados.py` | Lê o xlsx, normaliza as categorias, monta e confere o `painel.json` |
| `scripts/alvos_looker.json` | Números do Looker (spec, seção 6.2) |
| `scripts/test_gerar_dados.py` | Testes unittest das normalizações e da conferência |
| `src/dados/painel.json` | Saída do script (versionada no Git) |
| `src/dados/tipos.ts` | Tipos `Dados`, `Selecao` e afins |
| `src/dados/agregacao.ts` | Funções puras de filtro e soma |
| `src/dados/agregacao.test.ts` | Testes com dados de exemplo e com o `painel.json` real |
| `src/painel/abas.ts` | Configuração de abas e gráficos |
| `src/painel/graficos/GraficoBarras.tsx` | Barras horizontais (contagem ou %) |
| `src/painel/graficos/GraficoAfirmacoes.tsx` | Barras empilhadas a 100% (afirmações) |
| `src/painel/graficos/Indicadores.tsx` | Os 5 indicadores |
| `src/painel/graficos/TabelaAcessivel.tsx` | Tabela oculta para leitor de tela |
| `src/painel/filtros/GrupoFiltro.tsx` | Botões de escolha de uma dimensão |
| `src/painel/filtros/Filtros.tsx` | Barra (computador) e gaveta (celular) |
| `src/painel/filtros/ResumoRecorte.tsx` | "n = X" e etiquetas removíveis |
| `src/painel/Abertas.tsx` | Aba de respostas abertas |
| `src/painel/Painel.tsx` | Estado (seleção e aba) e composição |
| `src/painel/usaCelular.ts` | Hook `usaCelular(): boolean` (largura < 640 px) |
| `src/painel/painel.css` | Estilos do painel |
| `src/main.tsx` | Montagem tardia em `#painel-app` |
| `index.html` | Seção `#painel` reescrita; sai o iframe e o script do pulo de rolagem |
| `package.json`, `vite.config.ts`, `tsconfig.json`, `.gitignore` | Projeto |

## Formato do `painel.json` (contrato entre Python e TypeScript)

```ts
// src/dados/tipos.ts
export type Dimensao = 'curso' | 'turno' | 'renda' | 'pnaes';
export type Dados = {
  dimensoes: Record<Dimensao, string[]>;              // rótulos das opções, em ordem
  combinacoes: [number, number, number, number][];    // índices em dimensoes: curso, turno, renda, pnaes
  populacao: number[];                                // pessoas por combinação
  contagens: Record<string, {
    categorias: string[];                             // ordem fixa de exibição
    multipla: boolean;                                 // true quando uma pessoa conta em várias categorias
    valores: number[][];                               // valores[combinação][categoria]
  }>;
  taxas: Record<string, {
    grupos: string[];
    num: number[][];                                   // num[combinação][grupo]
    den: number[][];
  }>;
  afirmacoes: { id: string; rotulo: string }[];        // ordem do gráfico; contagens[id] tem as 4 categorias
  abertas: { id: string; pergunta: string; respostas: { texto: string; n: number }[] }[];
};
export type Selecao = Record<Dimensao, string[]>;      // vazio = todas as opções
```

**Dimensões, na ordem exata:**
- curso: `Administração`, `Ciências Biológicas`, `Ciências Contábeis`, `Letras – Língua Portuguesa`, `Engenharia Agrícola`
- turno: `Noturno`, `Integral`, `Não informado`
- renda: `Até R$ 1.621`, `R$ 1.621 a R$ 3.300`, `Acima de R$ 3.300`
- pnaes: `Sim`, `Não`

**Colunas da planilha** (índice começando em 0): curso 3 · turno 4 · semestre 5 · origem 6 · moradia 7 · deslocamento 8 · cor 9 · ingresso 10 · trabalho 11 · renda 12 · subsistência 13 · conhecimento 14 · PNAES 15 · modalidades 16 · como conheceu 17 · afirmações: s4_dificuldades 18, s4_confio 19, s5_acolhido 21, s5_valorizado 22, s6_objetivos 24, s6_praticas 25, s7_concluir 27, s7_abandonar 28 · abertas: Q18=20, Q21=23, Q24=26, Q27=29, Q28=30, Q29=31.

---

### Tarefa 1: script de dados com conferência contra o Looker

**Arquivos:**
- Criar: `scripts/gerar_dados.py`, `scripts/alvos_looker.json`, `scripts/test_gerar_dados.py`, `src/dados/painel.json` (gerado), `.gitignore`

**Interfaces:**
- Produz: `src/dados/painel.json` no formato acima e a CLI `python scripts/gerar_dados.py [caminho_xlsx]` (padrão: `C:/Slides/PLANILHA DE RESPOSTAS DOS QUESTIONÁRIOS.xlsx`). Sai com código 1 e lista as divergências se a conferência falhar.
- Funções em `gerar_dados.py`:
  - `ler_xlsx(caminho: str) -> list[list[str | None]]`: primeira aba, com cabeçalho, via `zipfile` e `xml.etree`.
  - `normalizar(campo: str, valor: str | None) -> str | list[str] | None`: categoria, lista de categorias (para os campos múltiplos) ou `None` para excluir.
  - `montar(linhas: list[list]) -> dict`: o painel.
  - `conferir(painel: dict, alvos: dict) -> list[str]`: mensagens de divergência; lista vazia significa ok.

**Regras de normalização** (cada uma confere com a spec, seção 6.2). Compare sem diferenciar maiúsculas, sem acento e sem espaços nas pontas:

| Campo | Regra |
|---|---|
| turno | vazio → `Não informado` |
| semestre | `1º ao 4º` → `1º ao 4º semestre`; `5º ao 8º` e `9º…` → `5º semestre ou mais`; `Concluí o curso` → `Concluiu o curso` |
| origem | `Escola pública` → `Escola pública`; o resto → `Escola privada ou mista` |
| moradia | `Com os pais`, ou textos com mãe, pai ou pais → `Com os pais`; textos com cônjuge → `Com cônjuge e/ou filhos`; `Sozinho(a)`; `Com amigos` (exato); textos com irmã, tia, tio, avó, avô, avós, primo(s), parentes → `Com outros familiares`; o resto (sem resposta, aluguel, cedida, não informado) → `Outra / não informado`. Totais esperados: 220/81/64/24/17/11 |
| deslocamento | valores já limpos |
| cor | Pardo → `Parda`, Preto → `Preta`, Branco → `Branca`, Amarelo e Indígena → `Amarela ou indígena`, o resto → `Não informado` |
| renda | `Até…` / `R$ 1.621,00  a…` / `Acima…` → os 3 rótulos da dimensão |
| trabalho | Não trabalho → `Não trabalha`; formal e servidor público → `Trabalho formal`; `Trabalho informal`; `Autônomo(a)`; o resto → `Outra / não informado` |
| subsistência (única) | Separe em tokens por vírgula. Mapa: `Apoio familiar`→A; `Trabalho próprio`, `CLT`, `Bico`, `Trabalho formal` e `estágio` → T; `Auxílios/bolsas` e `bolsa permanencia` → B. Rótulo da combinação: A→`Apoio familiar`, T→`Trabalho próprio`, B→`Auxílios/bolsas`, A+B→`Apoio familiar + Auxílios/bolsas`, A+T→`Apoio familiar + Trabalho próprio`, A+T+B→`Apoio familiar + Trabalho próprio + Auxílios/bolsas`, T+B→`Trabalho próprio + Auxílios/bolsas`; sem token reconhecido → `Outra / não informado` |
| sustento (múltipla) | Os mesmos tokens A/T/B, cada um contado uma vez: `Apoio familiar`, `Auxílios/bolsas`, `Trabalho próprio` (254/137/125) |
| ingresso_resumo | Exatamente `Ampla concorrência` → `Ampla concorrência`; sem resposta, PSE, MOBEX e "outra não indicada" → `Outra / não informado`; o resto → `Cotas / ações afirmativas` (157/9/251) |
| ingresso_modalidades (múltipla) | Tokens por presença de texto: ampla → `Ampla concorrência`; racial (inclui o erro "cora racial") → `Cota racial`; escola púb… → `Cota escola pública`; renda → `Cota renda/social`; indígena ou quilombola → `Cota indígena ou quilombola`; deficiência, PSE, MOBEX e "outra não indicada" → `Outra modalidade`; sem resposta → nada |
| conhecimento | valores já limpos: `Não conhecia`, `Já tinha ouvido falar`, `Sim, conhecia bem` |
| modalidades (múltipla) | alimentação → `Alimentação`; transporte → `Transporte`; moradia → `Moradia`; auxílio financeiro, bolsa, creche, permanência e eventual → `Auxílio financeiro/bolsa ou outros`, contado uma vez por pessoa; "Não recebi" e sem resposta → nada |
| como_conheceu (múltipla) | tokens por presença: colegas, editais, site/redes, professores ou servidores, coordenação → os 5 rótulos da spec; o resto → nada |
| afirmações | Concordo e Concordo totalmente → `Concorda`; Nem… → `Neutro`; Discordo e Discordo totalmente → `Discorda`; vazio → `Não informado` |

Se alguma regra não fechar com os números do Looker, ajuste a regra, nunca o alvo. Escreva a decisão em comentário no script.

**Ordem das categorias:** escalas ordinais (semestre, renda, deslocamento, conhecimento) seguem a ordem natural. As demais seguem o total geral, da maior para a menor, com `Outra / não informado` sempre por último.

**Taxas** (`num` e `den` por combinação e grupo):
- `abandono_por_curso`, `abandono_por_trabalho`, `abandono_por_renda` e `abandono_por_pnaes`: num = s7_abandonar é `Concorda`; den = s7_abandonar diferente de `Não informado`.
- `pnaes_por_renda` e `pnaes_por_conhecimento`: num = PNAES `Sim`; den = todas as pessoas do grupo.

**Abertas:** para cada pergunta, agrupe pelo texto exato sem espaços nas pontas, descarte vazios e ordene por `n` decrescente e depois por texto. `pergunta` recebe o cabeçalho da coluna. Use o rótulo `Q18 · ` + o cabeçalho.

- [ ] **Passo 1: testes que falham.** Em `scripts/test_gerar_dados.py` (unittest):

```python
def test_moradia(self):
    self.assertEqual(normalizar('moradia', 'mãe'), 'Com os pais')
    self.assertEqual(normalizar('moradia', 'Tia e tio'), 'Com outros familiares')
    self.assertEqual(normalizar('moradia', 'de aluguel'), 'Outra / não informado')
def test_subsistencia(self):
    self.assertEqual(normalizar('subsistencia', 'Apoio familiar, Bico'), 'Apoio familiar + Trabalho próprio')
    self.assertEqual(normalizar('subsistencia', 'Deus'), 'Outra / não informado')
def test_ingresso_modalidades(self):
    self.assertEqual(sorted(normalizar('ingresso_modalidades', 'Cora racial; renda/social; Escola Pública')),
                     ['Cota escola pública', 'Cota racial', 'Cota renda/social'])
def test_afirmacao(self):
    self.assertEqual(normalizar('s7_abandonar', 'Concordo totalmente'), 'Concorda')
    self.assertEqual(normalizar('s7_abandonar', None), 'Não informado')
@unittest.skipUnless(os.path.exists(PLANILHA), 'planilha ausente')
def test_planilha_real_confere_com_looker(self):
    painel = montar(ler_xlsx(PLANILHA))
    self.assertEqual(sum(painel['populacao']), 417)
    self.assertEqual(conferir(painel, json.load(open(ALVOS, encoding='utf-8'))), [])
```

- [ ] **Passo 2:** rode `python -m unittest scripts/test_gerar_dados.py -v` e confirme que falha (ImportError).
- [ ] **Passo 3:** transcreva a tabela da spec, seção 6.2, em `scripts/alvos_looker.json` com o formato `{"contagens": {id: {categoria: n}}, "taxas": {id: {grupo: pct}}, "afirmacoes": {id: [concorda, neutro, discorda]}, "indicadores": {"participantes": 417, "renda_ate_1621": 51, "pnaes": 32, "abandonar": 49, "concluir": 90}}`.
- [ ] **Passo 4:** implemente `ler_xlsx`, `normalizar`, `montar`, `conferir` e o `main` em `scripts/gerar_dados.py`. O `main` escreve `src/dados/painel.json` com `ensure_ascii=False` e `separators=(',', ':')`.
- [ ] **Passo 5:** rode `python -m unittest scripts/test_gerar_dados.py -v`. Esperado: todos `ok`.
- [ ] **Passo 6:** rode `python scripts/gerar_dados.py`. Esperado: `Conferência ok: 0 divergências` e o arquivo `src/dados/painel.json` criado. Confirme que o arquivo não contém nenhum carimbo de data/hora: `grep -c "2026-" src/dados/painel.json` deve retornar `0`.
- [ ] **Passo 7:** crie `.gitignore` com `node_modules/`, `dist/`, `*.xlsx` e `__pycache__/`. Commit:

```bash
git add .gitignore scripts src/dados/painel.json
git commit -m "Gera dados agregados do painel a partir da planilha, conferidos com o Looker"
```

---

### Tarefa 2: projeto Vite e funções de agregação

**Arquivos:**
- Criar: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/dados/tipos.ts`, `src/dados/agregacao.ts`, `src/dados/agregacao.test.ts`

**Interfaces:**
- Consome: `src/dados/painel.json` (Tarefa 1).
- Produz, em `agregacao.ts`:
  - `export const LIMITE_PEQUENO = 10`
  - `export const selecaoVazia: Selecao`
  - `indicesDoRecorte(d: Dados, s: Selecao): number[]`: combinações que batem com a seleção.
  - `tamanhoRecorte(d: Dados, idx: number[]): number`
  - `somarContagem(d: Dados, id: string, idx: number[]): { rotulo: string; valor: number }[]`: todas as categorias, na ordem do JSON, inclusive as com zero.
  - `calcularTaxa(d: Dados, id: string, idx: number[]): { rotulo: string; num: number; den: number; pct: number | null; pequeno: boolean }[]`: `pct = null` quando `den === 0`; `pequeno = den < LIMITE_PEQUENO`.
  - `calcularAfirmacoes(d: Dados, idx: number[]): { id: string; rotulo: string; valores: Record<'Concorda'|'Neutro'|'Discorda'|'Não informado', number> }[]`
  - `calcularIndicadores(d: Dados, idx: number[]): { participantes: number; rendaAte1621: number | null; pnaes: number | null; abandonar: number | null; concluir: number | null }`: percentuais inteiros; `null` quando a base é 0.

- [ ] **Passo 1: projeto.** Rode `npm create vite@latest . -- --template react-ts` numa pasta temporária e copie só a configuração, sem sobrescrever o `index.html`. Ou crie à mão: dependências `react@18`, `react-dom@18` e `recharts@2`; dependências de desenvolvimento `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@types/react` e `@types/react-dom`. Scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"`, `"test": "vitest run"`. No `vite.config.ts`, configure `test: { environment: 'jsdom' }`. Rode `npm install`.
- [ ] **Passo 2: testes que falham** em `agregacao.test.ts`. Use dados de exemplo com 2 cursos, 1 turno, 1 renda e 2 opções de PNAES, e também o `painel.json` real:

```ts
it('seleção vazia e seleção com todas as opções dão o mesmo recorte', () => {
  expect(indicesDoRecorte(fx, selecaoVazia)).toEqual(indicesDoRecorte(fx, { ...selecaoVazia, curso: fx.dimensoes.curso }));
});
it('recorte sem ninguém: taxa com pct null e indicadores null', () => {
  const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['Inexistente'] });
  expect(tamanhoRecorte(fx, idx)).toBe(0);
  expect(calcularTaxa(fx, 'abandono_por_curso', idx).every(t => t.pct === null)).toBe(true);
  expect(calcularIndicadores(fx, idx).abandonar).toBeNull();
});
it('categoria com zero continua presente e na mesma ordem', () => {
  const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['A'] });
  expect(somarContagem(fx, 'curso', idx).map(c => c.rotulo)).toEqual(fx.contagens.curso.categorias);
});
it('dados reais: indicadores do Looker', () => {
  const idx = indicesDoRecorte(real, selecaoVazia);
  expect(calcularIndicadores(real, idx)).toEqual({ participantes: 417, rendaAte1621: 51, pnaes: 32, abandonar: 49, concluir: 90 });
});
it('dados reais: Administração tem 95 pessoas', () => {
  expect(tamanhoRecorte(real, indicesDoRecorte(real, { ...selecaoVazia, curso: ['Administração'] }))).toBe(95);
});
it('dados reais: abandono por curso, Ciências Biológicas 63%', () => {
  const t = calcularTaxa(real, 'abandono_por_curso', indicesDoRecorte(real, selecaoVazia));
  expect(t.find(x => x.rotulo === 'Ciências Biológicas')!.pct).toBe(63);
});
```

- [ ] **Passo 3:** rode `npm test`. Esperado: falha por falta de exportações.
- [ ] **Passo 4:** implemente `tipos.ts` (o contrato acima) e `agregacao.ts`.
- [ ] **Passo 5:** rode `npm test`. Esperado: todos passam.
- [ ] **Passo 6:** rode `npm run build`. Esperado: build sem erro, com `dist/index.html` igual à landing atual.
- [ ] **Passo 7:** commit com a mensagem `"Cria projeto Vite e funções de agregação do painel"`, incluindo `package-lock.json`.

---

### Tarefa 3: componentes de gráfico

**Arquivos:**
- Criar: `src/painel/graficos/GraficoBarras.tsx`, `GraficoAfirmacoes.tsx`, `Indicadores.tsx`, `TabelaAcessivel.tsx`, `src/painel/usaCelular.ts`, `src/painel/painel.css`, `src/painel/graficos/graficos.test.tsx`

**Interfaces:**
- Consome: os tipos de retorno da Tarefa 2.
- Produz:
  - `GraficoBarras(props: { titulo: string; itens: { rotulo: string; valor: number | null; pequeno?: boolean }[]; formato: 'numero' | 'percentual' }): JSX.Element`
  - `GraficoAfirmacoes(props: { itens: ReturnType<typeof calcularAfirmacoes> }): JSX.Element`
  - `Indicadores(props: { valores: ReturnType<typeof calcularIndicadores> }): JSX.Element`
  - `TabelaAcessivel(props: { titulo: string; colunas: string[]; linhas: (string | number)[][] }): JSX.Element`, com a classe `.sr` (visualmente oculta).
  - `usaCelular(): boolean`, usando `matchMedia('(max-width: 639px)')` com listener.

**Comportamento:**
- **Cada gráfico** é um `<figure>` com `<h3>` de título, gráfico com `aria-hidden="true"` e `TabelaAcessivel` com os mesmos números.
- **Celular:** rótulo da categoria acima da barra, em texto HTML com quebra de linha. Não use eixo Y do Recharts. Valor na ponta da barra. Altura de cerca de 44 px por categoria.
- **Computador:** eixo Y com componente próprio que quebra o rótulo em até 2 linhas, sem reticências, e largura de 40% do gráfico.
- **`valor === null`** exibe "—". **`pequeno: true`** desenha a barra com padrão hachurado (`<pattern>` em SVG) e o sufixo "n < 10" no valor.
- **Valores formatados:** `formato: 'percentual'` → `63%`; `formato: 'numero'` → `1.234`.
- **`GraficoAfirmacoes`:** cada afirmação é uma barra empilhada a 100% com as 4 cores das restrições globais, legenda em HTML acima, e o número só dentro de segmentos com 8% ou mais. No celular, o rótulo da afirmação fica acima da barra.
- **`Indicadores`:** os 5 valores, com os rótulos da landing ("participantes", "têm renda familiar de até R$ 1.621" etc.). `null` exibe "—".
- **Animação:** `isAnimationActive` vale `!prefersReducedMotion` e dura 400 ms.

- [ ] **Passo 1: testes que falham** em `graficos.test.tsx` (mock de `ResizeObserver` e `matchMedia` no setup):

```tsx
it('tabela acessível tem os mesmos números', () => {
  render(<GraficoBarras titulo="Turno" formato="numero" itens={[{ rotulo: 'Noturno', valor: 255 }]} />);
  expect(screen.getByRole('table', { name: 'Turno' })).toHaveTextContent('Noturno255');
});
it('rótulo longo aparece inteiro, sem reticências', () => {
  const longo = 'S6 · Práticas pedagógicas contribuem para a aprendizagem';
  render(<GraficoBarras titulo="t" formato="numero" itens={[{ rotulo: longo, valor: 1 }]} />);
  expect(screen.getAllByText(longo).length).toBeGreaterThan(0);
});
it('valor nulo vira travessão e grupo pequeno é marcado', () => {
  render(<GraficoBarras titulo="t" formato="percentual" itens={[{ rotulo: 'A', valor: null }, { rotulo: 'B', valor: 40, pequeno: true }]} />);
  expect(screen.getByRole('table')).toHaveTextContent('A—');
  expect(screen.getByRole('table')).toHaveTextContent('n < 10');
});
```

- [ ] **Passo 2:** rode `npm test`. Esperado: falha.
- [ ] **Passo 3:** implemente os componentes, `usaCelular` e o `painel.css`.
- [ ] **Passo 4:** rode `npm test`. Esperado: todos passam.
- [ ] **Passo 5:** commit com a mensagem `"Adiciona componentes de gráfico do painel"`.

---

### Tarefa 4: filtros, abas e montagem do painel

**Arquivos:**
- Criar: `src/painel/abas.ts`, `src/painel/filtros/GrupoFiltro.tsx`, `Filtros.tsx`, `ResumoRecorte.tsx`, `src/painel/Painel.tsx`, `src/painel/Painel.test.tsx`

**Interfaces:**
- Consome: as Tarefas 2 e 3.
- Produz: `Painel(props: { dados: Dados }): JSX.Element` (export default) e `abas: Aba[]` em `abas.ts`:

```ts
type Grafico =
  | { tipo: 'contagem'; id: string; titulo: string }
  | { tipo: 'taxa'; id: string; titulo: string }
  | { tipo: 'afirmacoes'; titulo: string }
  | { tipo: 'indicadores' };
type Aba = { id: string; rotulo: string; graficos: Grafico[] };
```

**Conteúdo das abas** (os títulos repetem os do Looker):
- `geral` · Visão geral: indicadores; contagem `curso` "Participantes por curso"; taxa `abandono_por_curso` "% que já pensou em abandonar o curso".
- `perfil` · Perfil: `curso`, `turno` "Turno do curso", `semestre` "Semestre atual (ou concluiu)", `moradia` "Situação de moradia", `origem` "Origem escolar no ensino médio", `deslocamento` "Tempo de deslocamento até a UFRA".
- `socio` · Socioeconômico: `cor` "Cor/raça autodeclarada", `renda` "Renda familiar mensal", `trabalho` "Situação de trabalho", `subsistencia` "Principal meio de subsistência", `ingresso_resumo` "Forma de ingresso (resumo)", `ingresso_modalidades` "Forma de ingresso (todas as modalidades)".
- `pnaes` · PNAES: `conhecimento` "Conhecimento sobre o PNAES", taxa `pnaes_por_renda` "% que recebe/recebeu PNAES, por renda", taxa `pnaes_por_conhecimento` "% que recebe/recebeu PNAES, por conhecimento", `modalidades` "Modalidades do PNAES recebidas", `como_conheceu` "Como conheceu o PNAES", `sustento` "Como se sustenta durante o curso".
- `percepcoes` · Percepções: taxas `abandono_por_trabalho`, `abandono_por_renda` e `abandono_por_pnaes` ("% que já pensou em abandonar, por …"); afirmações "Afirmações por seção".
- `abertas` · Respostas abertas (Tarefa 5; até lá, renderize um espaço reservado).

**Comportamento:**
- **Estado:** `selecao: Selecao` e `aba: string`, guardados na URL com `history.replaceState` (por exemplo, `#painel?curso=Administração&aba=pnaes`) para o recorte poder ser compartilhado.
- **`GrupoFiltro`:** botões com `aria-pressed`, dentro de `<fieldset>` com `<legend>`.
- **Celular:** botão "Filtros (N)", onde N é o número de opções marcadas. Ele abre uma gaveta (`role="dialog"`, `aria-modal`, com foco preso) com "Limpar" e "Ver X resultados". `Esc` fecha e devolve o foco ao botão.
- **Computador:** os 4 grupos ficam visíveis numa barra acima das abas.
- **Barra fixa:** `ResumoRecorte` mostra "n = X participantes" e etiquetas removíveis ("Administração ×"). No celular, a barra de filtros e as abas ficam fixas (`position: sticky; top: 64px`) enquanto a pessoa rola o painel.
- **Abas:** `role="tablist"`, setas do teclado trocam de aba e rolagem horizontal no celular.
- **Recorte com 0 pessoas:** os gráficos dão lugar a "Nenhum participante neste recorte. Remova algum filtro."
- **Recorte de 1 a 9 pessoas:** "Grupo pequeno demais para exibir com segurança (n < 10). Remova algum filtro." Vale para as abas 1 a 5.
- **Nota fixa** abaixo dos gráficos: "Percentuais calculados sobre as respostas válidas de cada pergunta. Amostra não probabilística."

- [ ] **Passo 1: testes que falham** em `Painel.test.tsx`, usando o `painel.json` real:

```tsx
it('filtrar por Administração mostra n = 95', async () => {
  render(<Painel dados={real} />);
  await userEvent.click(screen.getByRole('button', { name: 'Administração' }));
  expect(screen.getByText(/n = 95 participantes/)).toBeInTheDocument();
});
it('recorte pequeno esconde os gráficos', async () => {
  render(<Painel dados={real} />);
  await userEvent.click(screen.getByRole('button', { name: 'Não informado' })); // turno com 1 pessoa
  expect(screen.getByText(/Grupo pequeno demais/)).toBeInTheDocument();
});
it('remover a etiqueta limpa o filtro', async () => {
  render(<Painel dados={real} />);
  await userEvent.click(screen.getByRole('button', { name: 'Integral' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Integral' }));
  expect(screen.getByText(/n = 417 participantes/)).toBeInTheDocument();
});
it('aba Percepções mostra o gráfico de afirmações', async () => {
  render(<Painel dados={real} />);
  await userEvent.click(screen.getByRole('tab', { name: 'Percepções' }));
  expect(screen.getByRole('heading', { name: 'Afirmações por seção' })).toBeInTheDocument();
});
```

- [ ] **Passo 2:** rode `npm test`. Esperado: falha.
- [ ] **Passo 3:** implemente `abas.ts`, os filtros, `ResumoRecorte` e `Painel.tsx`.
- [ ] **Passo 4:** rode `npm test`. Esperado: todos passam.
- [ ] **Passo 5:** commit com a mensagem `"Adiciona filtros, abas e montagem do painel"`.

---

### Tarefa 5: aba de respostas abertas

**Arquivos:**
- Criar: `src/painel/Abertas.tsx`, `src/painel/Abertas.test.tsx`
- Modificar: `src/painel/Painel.tsx` (trocar o espaço reservado da aba `abertas`)

**Interfaces:**
- Consome: `Dados['abertas']`.
- Produz: `Abertas(props: { abertas: Dados['abertas'] }): JSX.Element` e `normalizarBusca(s: string): string`, que tira acentos com `normalize('NFD')`, converte para minúsculas e remove espaços nas pontas.

**Comportamento:**
- Seletor (`<select>`) com as 6 perguntas, mostrando o texto da pergunta.
- Campo "Buscar nas respostas".
- Lista em cartões com o texto e "×N" quando `n > 1`, mostrando 30 por vez com o botão "Mostrar mais".
- Contador "X respostas" e a nota "Textos livres, sem vínculo com o perfil de quem respondeu."
- Sem resultado: "Nenhuma resposta contém “termo”."
- Os filtros de perfil ficam ocultos nesta aba.

- [ ] **Passo 1: testes que falham:**

```tsx
it('busca ignora acento e maiúsculas', async () => {
  render(<Abertas abertas={[{ id: 'Q21', pergunta: 'P', respostas: [{ texto: 'Não', n: 92 }, { texto: 'Sim', n: 3 }] }]} />);
  await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar nas respostas' }), 'nao');
  expect(screen.getByText('Não')).toBeInTheDocument();
  expect(screen.queryByText('Sim')).not.toBeInTheDocument();
});
it('mostra 30 e carrega mais', async () => {
  const respostas = Array.from({ length: 45 }, (_, i) => ({ texto: `r${i}`, n: 1 }));
  render(<Abertas abertas={[{ id: 'Q18', pergunta: 'P', respostas }]} />);
  expect(screen.getAllByRole('listitem')).toHaveLength(30);
  await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(45);
});
```

- [ ] **Passo 2:** rode `npm test`. Esperado: falha.
- [ ] **Passo 3:** implemente `Abertas.tsx` e ligue no `Painel.tsx`.
- [ ] **Passo 4:** rode `npm test`. Esperado: todos passam.
- [ ] **Passo 5:** commit com a mensagem `"Adiciona aba de respostas abertas"`.

---

### Tarefa 6: integração na landing, peso e conferência visual

**Arquivos:**
- Criar: `src/main.tsx`
- Modificar: `index.html`, nas regras CSS `.moldura`, `.tela`, `.dicas` e `.dica`, na seção `<section id="painel">` e no script que segura o pulo de rolagem (o bloco que começa em `// Painel do Looker Studio`).

**Interfaces:**
- Consome: `Painel` (Tarefa 4) e `painel.json`.

**Mudanças:**
- **Seção `#painel`:** mantém o `<h2>Explore os dados</h2>` e o texto introdutório, ajustado para "Filtre por curso, turno, renda e PNAES para comparar grupos." Em seguida vêm `<div id="painel-app"></div>`, um `<noscript>` com link para o Looker e, ao final, o link discreto "Ver no Looker Studio" (`https://lookerstudio.google.com/reporting/72a9f9d2-124d-4750-a26b-23561b958013`, `target="_blank" rel="noopener"`).
- **Saem do `index.html`:** a moldura, o iframe, as 3 dicas, os estilos `.moldura`, `.tela`, `.dicas` e `.dica`, e o bloco JS do pulo de rolagem. Ficam a rolagem suave dos links e o `scroll-padding-top`. O botão do topo volta a apontar para `#painel`.
- **`main.tsx`:** um `IntersectionObserver` com `rootMargin: '800px'` observa `#painel-app`. Ao disparar, carrega com `import()` o `Painel` e o `painel.json` e monta com `createRoot`. Enquanto carrega, mostra "Carregando o painel…". Se der erro, mostra "Não foi possível carregar o painel. Use o link do Looker Studio abaixo."
- **No `index.html`:** `<script type="module" src="/src/main.tsx"></script>` antes do fechamento de `</body>`.

- [ ] **Passo 1:** faça as mudanças e rode `npm run dev`. Abra `http://localhost:5173/#painel` e confirme que o painel aparece, filtra e troca de aba.
- [ ] **Passo 2:** rode `npm run build`. Confira o peso com `gzip -c dist/assets/<chunk-do-painel>.js | wc -c`. Esperado: menos de 204800 bytes. Confirme também que o JS inicial da landing (chunk de entrada) tem menos de 5 KB.
- [ ] **Passo 3:** rode `npx vite preview` e tire capturas no Chrome headless em 360, 390, 768 e 1440 px de largura, sem filtros e com o recorte "Administração + Noturno". Confira que não há rolagem horizontal (`document.documentElement.scrollWidth <= innerWidth`), que os rótulos longos não aparecem cortados e que os números da visão geral são 417 · 51% · 32% · 49% · 90%.
- [ ] **Passo 4:** compare os recortes "Administração + Noturno", "Renda até R$ 1.621 + PNAES Sim" e "Engenharia Agrícola" com o Looker, usando o script de captura que já existe. Os números devem bater nos gráficos com n ≥ 10.
- [ ] **Passo 5:** rode `npm test` e `python -m unittest scripts/test_gerar_dados.py`. Esperado: tudo passa.
- [ ] **Passo 6:** commit com a mensagem `"Substitui o iframe do Looker pelo painel próprio na landing"` e entregue ao usuário as instruções de push e de ajuste do framework para "Vite" na Vercel (build `npm run build`, saída `dist`).
