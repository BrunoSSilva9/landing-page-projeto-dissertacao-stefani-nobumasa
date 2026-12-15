import { describe, expect, it } from 'vitest';
import real from './painel.json';
import {
  calcularAfirmacoes,
  calcularIndicadores,
  calcularTaxa,
  contarOpcoes,
  maiores,
  temFiltro,
  todosIndices,
  distribuicao,
  indicesDoRecorte,
  LIMITE_PEQUENO,
  resumirTaxa,
  selecaoVazia,
  somarContagem,
  tamanhoRecorte,
} from './agregacao';
import type { Dados } from './tipos';

const real_ = real as unknown as Dados;
const AFIRM = ['Concorda', 'Neutro', 'Discorda', 'Não informado'];

// 2 cursos × (PNAES Sim/Não); combinações: A-Sim, A-Não, B-Sim, B-Não
const fx: Dados = {
  dimensoes: {
    curso: ['A', 'B'],
    turno: ['Noturno'],
    renda: ['Até R$ 1.621'],
    pnaes: ['Sim', 'Não'],
  },
  combinacoes: [[0, 0, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0], [1, 0, 0, 1]],
  populacao: [5, 15, 10, 10],
  contagens: {
    curso: { categorias: ['A', 'B'], multipla: false, valores: [[5, 0], [15, 0], [0, 10], [0, 10]] },
    renda: { categorias: ['Até R$ 1.621'], multipla: false, valores: [[5], [15], [10], [10]] },
    s7_abandonar: { categorias: AFIRM, multipla: false, valores: [[1, 0, 3, 1], [3, 1, 11, 0], [5, 2, 3, 0], [2, 0, 8, 0]] },
    s7_concluir: { categorias: AFIRM, multipla: false, valores: [[4, 0, 0, 1], [12, 3, 0, 0], [9, 1, 0, 0], [9, 1, 0, 0]] },
    // várias respostas: quem marcou ao menos uma opção é a base
    auxilios: { categorias: ['X', 'Y'], multipla: true, valores: [[3, 2], [4, 1], [6, 6], [0, 0]], base: [4, 4, 8, 0] },
  },
  taxas: {
    abandono_por_curso: {
      grupos: ['A', 'B'],
      num: [[1, 0], [3, 0], [0, 5], [0, 2]],
      den: [[4, 0], [15, 0], [0, 10], [0, 10]],
    },
  },
  afirmacoes: [{ id: 's7_abandonar', rotulo: 'S7 · Já pensei em abandonar o curso' }],
};

describe('indicesDoRecorte', () => {
  it('seleção vazia e seleção com todas as opções dão o mesmo recorte', () => {
    expect(indicesDoRecorte(fx, selecaoVazia)).toEqual(
      indicesDoRecorte(fx, { ...selecaoVazia, curso: fx.dimensoes.curso }),
    );
  });

  it('seleção múltipla soma as combinações das duas opções', () => {
    const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['A', 'B'], pnaes: ['Sim'] });
    expect(tamanhoRecorte(fx, idx)).toBe(15);
  });
});

describe('recorte sem ninguém', () => {
  it('taxa com pct null e indicadores null, sem divisão por zero', () => {
    const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['Inexistente'] });
    expect(tamanhoRecorte(fx, idx)).toBe(0);
    expect(calcularTaxa(fx, 'abandono_por_curso', idx).every((t) => t.pct === null)).toBe(true);
    expect(calcularIndicadores(fx, idx).abandonar).toBeNull();
    expect(calcularIndicadores(fx, idx).participantes).toBe(0);
  });
});

describe('somarContagem', () => {
  it('categoria com zero continua presente e na mesma ordem', () => {
    const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['A'] });
    const itens = somarContagem(fx, 'curso', idx);
    expect(itens.map((c) => c.rotulo)).toEqual(fx.contagens.curso.categorias);
    expect(itens.map((c) => c.valor)).toEqual([20, 0]);
  });
});

describe('calcularTaxa', () => {
  it('marca grupo pequeno quando o denominador é menor que o limite', () => {
    const idx = indicesDoRecorte(fx, { ...selecaoVazia, curso: ['A'], pnaes: ['Sim'] });
    const [a] = calcularTaxa(fx, 'abandono_por_curso', idx);
    expect(LIMITE_PEQUENO).toBe(10);
    expect(a).toMatchObject({ rotulo: 'A', num: 1, den: 4, pct: 25, pequeno: true });
  });
});

describe('distribuicao', () => {
  it('resposta única: porcentagem sobre todos do recorte', () => {
    const r = distribuicao(fx, 'curso', [0, 1, 2, 3]);
    expect(r.base).toBe(40);
    expect(r.multipla).toBe(false);
    expect(r.itens).toEqual([{ rotulo: 'A', valor: 20, pct: 50 }, { rotulo: 'B', valor: 20, pct: 50 }]);
  });

  it('várias respostas: porcentagem sobre quem marcou ao menos uma opção', () => {
    const r = distribuicao(fx, 'auxilios', [0, 1, 2, 3]);
    expect(r.base).toBe(16);
    expect(r.multipla).toBe(true);
    expect(r.itens.map((i) => i.pct)).toEqual([81, 56]); // 13/16, 9/16: soma passa de 100
  });

  it('base com menos de 10 pessoas mostra só a contagem', () => {
    const r = distribuicao(fx, 'auxilios', [0, 1]); // base 8
    expect(r.base).toBe(8);
    expect(r.itens.map((i) => i.pct)).toEqual([null, null]);
    expect(r.itens.map((i) => i.valor)).toEqual([7, 3]);
  });

  it('base zero não divide por zero', () => {
    const r = distribuicao(fx, 'auxilios', [3]);
    expect(r.base).toBe(0);
    expect(r.itens.every((i) => i.pct === null)).toBe(true);
  });

  it('dados reais: auxílios do PNAES têm base 133', () => {
    const todos = indicesDoRecorte(real_, selecaoVazia);
    expect(distribuicao(real_, 'modalidades', todos).base).toBe(133);
    expect(distribuicao(real_, 'cor', todos).itens.reduce((s, i) => s + i.valor, 0)).toBe(417);
  });
});

describe('resumirTaxa', () => {
  const linha = (rotulo: string, num: number, den: number) =>
    ({ rotulo, num, den, pct: den ? Math.round((100 * num) / den) : null, pequeno: den < LIMITE_PEQUENO });

  it('média é o total de sim sobre o total de respostas, não a média das porcentagens', () => {
    expect(resumirTaxa([linha('A', 10, 20), linha('B', 30, 40)]).media).toBe(67); // 40/60
  });

  it('grupo pequeno nunca é apontado como o mais alto', () => {
    const r = resumirTaxa([linha('A', 9, 9), linha('B', 30, 40), linha('C', 10, 40)]);
    expect(r.maior).toEqual({ rotulo: 'B', pct: 75 });
  });

  it('empate no topo não aponta ninguém', () => {
    expect(resumirTaxa([linha('A', 20, 40), linha('B', 20, 40)]).maior).toBeNull();
  });

  it('com menos de dois grupos comparáveis não aponta ninguém', () => {
    expect(resumirTaxa([linha('A', 20, 40), linha('B', 0, 0)]).maior).toBeNull();
  });

  it('sem respostas a média é null', () => {
    expect(resumirTaxa([linha('A', 0, 0)]).media).toBeNull();
  });
});

describe('calcularAfirmacoes', () => {
  it('devolve as 4 categorias por afirmação, na ordem do JSON', () => {
    const [af] = calcularAfirmacoes(fx, indicesDoRecorte(fx, selecaoVazia));
    expect(af.rotulo).toBe('S7 · Já pensei em abandonar o curso');
    expect(af.valores).toEqual({ Concorda: 11, Neutro: 3, Discorda: 25, 'Não informado': 1 });
  });
});

describe('dados reais (painel.json)', () => {
  const todos = indicesDoRecorte(real_, selecaoVazia);

  it('indicadores do Looker: 417 · 51% · 32% · 49% · 90%', () => {
    expect(calcularIndicadores(real_, todos)).toEqual({
      participantes: 417, rendaAte1621: 51, pnaes: 32, abandonar: 49, concluir: 90,
    });
  });

  it('Administração tem 95 pessoas', () => {
    const idx = indicesDoRecorte(real_, { ...selecaoVazia, curso: ['Administração'] });
    expect(tamanhoRecorte(real_, idx)).toBe(95);
  });

  it('abandono por curso: Ciências Biológicas 63%', () => {
    const t = calcularTaxa(real_, 'abandono_por_curso', todos);
    expect(t.find((x) => x.rotulo === 'Ciências Biológicas')!.pct).toBe(63);
  });

  it('afirmação S6 · objetivos: 348 concordam, 57 neutros, 12 discordam', () => {
    const af = calcularAfirmacoes(real_, todos).find((a) => a.id === 's6_objetivos')!;
    expect([af.valores.Concorda, af.valores.Neutro, af.valores.Discorda]).toEqual([348, 57, 12]);
  });
});

describe('contarOpcoes', () => {
  const adm = { ...selecaoVazia, curso: ['Administração'], renda: ['Até R$ 1.621'] };

  it('conta quantas pessoas cada opção traria, com os outros filtros mantidos', () => {
    expect(contarOpcoes(real_, adm, 'curso').map((o) => o.n)).toEqual([38, 59, 31, 48, 36]);
    expect(contarOpcoes(real_, adm, 'turno').map((o) => o.n)).toEqual([38, 0, 0]);
    expect(contarOpcoes(real_, adm, 'pnaes').map((o) => [o.opcao, o.n])).toEqual([['Sim', 10], ['Não', 28]]);
  });

  it('sem filtro bate com as contagens do Looker', () => {
    expect(contarOpcoes(real_, selecaoVazia, 'curso').map((o) => o.n)).toEqual([95, 88, 85, 78, 71]);
  });

  it('abaixo de 10 o rótulo não mostra o número; zero continua zero', () => {
    const turno = contarOpcoes(real_, selecaoVazia, 'turno');
    expect(turno.find((o) => o.opcao === 'Não informado')).toMatchObject({ n: 1, rotuloN: 'menos de 10' });
    expect(contarOpcoes(real_, adm, 'turno')[1].rotuloN).toBe('0');
    expect(contarOpcoes(real_, selecaoVazia, 'turno')[0].rotuloN).toBe('255');
  });
});

describe('todosIndices e temFiltro', () => {
  it('todos os índices dão os 417 participantes', () => {
    expect(tamanhoRecorte(real_, todosIndices(real_))).toBe(417);
  });

  it('temFiltro só com alguma opção marcada', () => {
    expect(temFiltro(selecaoVazia)).toBe(false);
    expect(temFiltro({ ...selecaoVazia, pnaes: ['Sim'] })).toBe(true);
  });
});

describe('maiores', () => {
  it('aponta o maior valor e os empatados com ele', () => {
    expect(maiores([10, 40, 25])).toEqual([false, true, false]);
    expect(maiores([40, 40, 5])).toEqual([true, true, false]);
  });

  it('nulo não concorre; tudo zero ou tudo nulo não aponta ninguém', () => {
    expect(maiores([null, 3])).toEqual([false, true]);
    expect(maiores([0, 0])).toEqual([false, false]);
    expect(maiores([null, null])).toEqual([false, false]);
  });
});
