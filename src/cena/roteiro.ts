import type { Dados, Dimensao } from '../dados/tipos';
import { nuvem, torres, type Formacao } from './formacoes';

export type Cena = {
  id: 'abertura' | 'todos' | 'curso' | 'renda' | 'pnaes';
  formacao: Formacao;
  /** nome sob cada torre */
  rotulos: string[];
  /** pessoas em cada torre */
  valores: number[];
  /** torre em destaque, ou null */
  destaque: number | null;
};

const POSICAO: Record<Dimensao, number> = { curso: 0, turno: 1, renda: 2, pnaes: 3 };

/** Nomes curtos para caber sob as torres; o nome inteiro está na lista ao lado. */
const CURTOS: Record<string, string> = {
  Administração: 'Adm.',
  'Ciências Biológicas': 'Biológicas',
  'Ciências Contábeis': 'Contábeis',
  'Letras – Língua Portuguesa': 'Letras',
  'Engenharia Agrícola': 'Eng. Agrícola',
  'Até R$ 1.621': 'Até 1.621',
  'R$ 1.621 a R$ 3.300': '1.621–3.300',
  'Acima de R$ 3.300': '+ de 3.300',
  Sim: 'Com PNAES',
  Não: 'Sem PNAES',
};

/** Total por opção de UMA dimensão: a cena nunca mostra cruzamento. */
function totais(d: Dados, dim: Dimensao): number[] {
  const soma = d.dimensoes[dim].map(() => 0);
  d.combinacoes.forEach((combo, i) => (soma[combo[POSICAO[dim]]] += d.populacao[i]));
  return soma;
}

export function montarRoteiro(d: Dados): Cena[] {
  const total = d.populacao.reduce((a, b) => a + b, 0);
  const porDimensao = (id: Cena['id'] & Dimensao, lado: number, semente: number, destaque: number | null): Cena => {
    const valores = totais(d, id);
    return {
      id,
      formacao: torres(valores, lado, semente),
      rotulos: d.dimensoes[id].map((o) => CURTOS[o] ?? o),
      valores,
      destaque,
    };
  };
  return [
    { id: 'abertura', formacao: nuvem(total, 11), rotulos: [], valores: [total], destaque: null },
    { id: 'todos', formacao: torres([total], 7, 23), rotulos: [`${total} participantes`], valores: [total], destaque: null },
    porDimensao('curso', 3, 37, null),
    porDimensao('renda', 4, 41, d.dimensoes.renda.indexOf('Até R$ 1.621')),
    porDimensao('pnaes', 5, 53, d.dimensoes.pnaes.indexOf('Sim')),
  ];
}
