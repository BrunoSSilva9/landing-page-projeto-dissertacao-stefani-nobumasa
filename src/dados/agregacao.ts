import type { Dados, Dimensao, Selecao } from './tipos';

export const LIMITE_PEQUENO = 10;

export const selecaoVazia: Selecao = { curso: [], turno: [], renda: [], pnaes: [] };

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Percentual inteiro, ou null quando a base é zero. */
function pct(num: number, den: number): number | null {
  return den > 0 ? Math.round((100 * num) / den) : null;
}

/** Índices das combinações que batem com a seleção (lista vazia de uma dimensão = todas as opções). */
export function indicesDoRecorte(d: Dados, s: Selecao): number[] {
  const indices: number[] = [];
  d.combinacoes.forEach((combo, i) => {
    const confere = DIMENSOES.every((dim, k) => {
      const escolhidas = s[dim];
      return escolhidas.length === 0 || escolhidas.includes(d.dimensoes[dim][combo[k]]);
    });
    if (confere) indices.push(i);
  });
  return indices;
}

export function tamanhoRecorte(d: Dados, idx: number[]): number {
  return soma(idx.map((i) => d.populacao[i]));
}

/** Todas as categorias, na ordem do JSON, inclusive as que ficaram com zero. */
export function somarContagem(d: Dados, id: string, idx: number[]): { rotulo: string; valor: number }[] {
  const c = d.contagens[id];
  return c.categorias.map((rotulo, j) => ({ rotulo, valor: soma(idx.map((i) => c.valores[i][j])) }));
}

export function calcularTaxa(
  d: Dados,
  id: string,
  idx: number[],
): LinhaTaxa[] {
  const t = d.taxas[id];
  return t.grupos.map((rotulo, j) => {
    const num = soma(idx.map((i) => t.num[i][j]));
    const den = soma(idx.map((i) => t.den[i][j]));
    return { rotulo, num, den, pct: pct(num, den), pequeno: den < LIMITE_PEQUENO };
  });
}

export type Distribuicao = {
  itens: { rotulo: string; valor: number; pct: number | null }[];
  /** quem conta no denominador: todos do recorte, ou quem respondeu nas de várias respostas */
  base: number;
  multipla: boolean;
};

/**
 * Contagem com porcentagem. Resposta única: sobre todos do recorte (soma 100%).
 * Várias respostas: sobre quem marcou ao menos uma opção (soma passa de 100%).
 * Base abaixo de LIMITE_PEQUENO: só a contagem.
 */
export function distribuicao(d: Dados, id: string, idx: number[]): Distribuicao {
  const c = d.contagens[id];
  const base = c.base ? soma(idx.map((i) => c.base![i])) : tamanhoRecorte(d, idx);
  const mostra = base >= LIMITE_PEQUENO;
  return {
    itens: somarContagem(d, id, idx).map(({ rotulo, valor }) => ({ rotulo, valor, pct: mostra ? pct(valor, base) : null })),
    base,
    multipla: c.multipla,
  };
}

export type LinhaTaxa = { rotulo: string; num: number; den: number; pct: number | null; pequeno: boolean };
export type ResumoTaxa = { media: number | null; maior: { rotulo: string; pct: number } | null };

/**
 * Média do recorte (total de "sim" sobre o total de respostas) e o grupo mais alto.
 * Só grupos com n >= LIMITE_PEQUENO concorrem; empate ou menos de dois grupos não apontam ninguém.
 */
export function resumirTaxa(linhas: LinhaTaxa[]): ResumoTaxa {
  const media = pct(soma(linhas.map((l) => l.num)), soma(linhas.map((l) => l.den)));
  const comparaveis = linhas.filter((l) => !l.pequeno && l.pct !== null) as (LinhaTaxa & { pct: number })[];
  if (comparaveis.length < 2) return { media, maior: null };
  const topo = Math.max(...comparaveis.map((l) => l.pct));
  const noTopo = comparaveis.filter((l) => l.pct === topo);
  return { media, maior: noTopo.length === 1 ? { rotulo: noTopo[0].rotulo, pct: topo } : null };
}

type CategoriaAfirmacao = 'Concorda' | 'Neutro' | 'Discorda' | 'Não informado';

export function calcularAfirmacoes(
  d: Dados,
  idx: number[],
): { id: string; rotulo: string; valores: Record<CategoriaAfirmacao, number> }[] {
  return d.afirmacoes.map(({ id, rotulo }) => {
    const valores = {} as Record<CategoriaAfirmacao, number>;
    for (const { rotulo: cat, valor } of somarContagem(d, id, idx)) valores[cat as CategoriaAfirmacao] = valor;
    return { id, rotulo, valores };
  });
}

export function calcularIndicadores(
  d: Dados,
  idx: number[],
): {
  participantes: number;
  rendaAte1621: number | null;
  pnaes: number | null;
  abandonar: number | null;
  concluir: number | null;
} {
  const n = tamanhoRecorte(d, idx);
  const renda = somarContagem(d, 'renda', idx).find((c) => c.rotulo === 'Até R$ 1.621')?.valor ?? 0;
  const iSim = d.dimensoes.pnaes.indexOf('Sim');
  const comPnaes = soma(idx.filter((i) => d.combinacoes[i][3] === iSim).map((i) => d.populacao[i]));
  const respondeu = (id: string) => {
    const v = Object.fromEntries(somarContagem(d, id, idx).map((c) => [c.rotulo, c.valor]));
    return pct(v['Concorda'] ?? 0, n - (v['Não informado'] ?? 0));
  };
  return {
    participantes: n,
    rendaAte1621: pct(renda, n),
    pnaes: pct(comPnaes, n),
    abandonar: respondeu('s7_abandonar'),
    concluir: respondeu('s7_concluir'),
  };
}

/** Índices de todas as combinações: o recorte "todos os participantes". */
export function todosIndices(d: Dados): number[] {
  return d.populacao.map((_, i) => i);
}

/** Alguma opção marcada em algum filtro. */
export function temFiltro(s: Selecao): boolean {
  return DIMENSOES.some((dim) => s[dim].length > 0);
}

export type ContagemOpcao = { opcao: string; n: number; rotuloN: string };

/**
 * Quantas pessoas cada opção de `dim` traria sozinha, mantidos os outros filtros.
 * Abaixo de LIMITE_PEQUENO o rótulo não diz o número, como o painel não mostra grupos pequenos.
 */
export function contarOpcoes(d: Dados, s: Selecao, dim: Dimensao): ContagemOpcao[] {
  return d.dimensoes[dim].map((opcao) => {
    const n = tamanhoRecorte(d, indicesDoRecorte(d, { ...s, [dim]: [opcao] }));
    const rotuloN = n === 0 ? '0' : n < LIMITE_PEQUENO ? 'menos de 10' : n.toLocaleString('pt-BR');
    return { opcao, n, rotuloN };
  });
}

/** Marca o maior valor (e os empatados com ele). Nulo não concorre; máximo zero não aponta ninguém. */
export function maiores(valores: (number | null)[]): boolean[] {
  const topo = Math.max(0, ...valores.map((v) => v ?? 0));
  return valores.map((v) => topo > 0 && v === topo);
}
