import { LIMITE_PEQUENO, type calcularIndicadores } from '../dados/agregacao';
import type { Selecao } from '../dados/tipos';

type Valores = ReturnType<typeof calcularIndicadores>;

type Props = {
  selecao: Selecao;
  /** números do recorte */
  recorte: Valores;
  /** números de todos os participantes */
  todos: Valores;
  comFiltro: boolean;
};

type Cartao = { rotulo: string; valor: string; nota: string; comparacao?: boolean; filtro?: boolean };

const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

/**
 * Quatro números do recorte, cada um com o de todos os participantes embaixo.
 * Grupo pequeno: só o tamanho. Número que o filtro define (PNAES com uma opção): "definido pelo filtro".
 */
export default function Indicadores({ selecao, recorte, todos, comFiltro }: Props) {
  const n = recorte.participantes;
  const pequeno = n < LIMITE_PEQUENO;
  const taxa = (rotulo: string, chave: 'pnaes' | 'abandonar' | 'concluir'): Cartao => {
    if (chave === 'pnaes' && selecao.pnaes.length === 1) return { rotulo, valor: 'definido pelo filtro', nota: '', filtro: true };
    if (pequeno) return { rotulo, valor: '—', nota: 'grupo pequeno demais' };
    if (!comFiltro) return { rotulo, valor: pct(recorte[chave]), nota: '' };
    return { rotulo, valor: pct(recorte[chave]), nota: `todos: ${pct(todos[chave])}`, comparacao: true };
  };

  const cartoes: Cartao[] = [
    {
      rotulo: 'Participantes no recorte',
      valor: n.toLocaleString('pt-BR'),
      nota: comFiltro ? `de ${todos.participantes.toLocaleString('pt-BR')} no total` : 'todos os participantes',
    },
    taxa('Recebem ou receberam PNAES', 'pnaes'),
    taxa('Já pensaram em abandonar o curso', 'abandonar'),
    taxa('Pretendem concluir o curso', 'concluir'),
  ];

  return (
    <dl className="pn-indicadores">
      {cartoes.map((c) => (
        <div key={c.rotulo} className="pn-indicador">
          <dt>{c.rotulo}</dt>
          <dd className={'pn-ind-valor' + (c.filtro ? ' pn-ind-filtro' : '')}>{c.valor}</dd>
          {c.nota && <dd className={'pn-ind-nota' + (c.comparacao ? ' pn-ind-comparacao' : '')}>{c.nota}</dd>}
        </div>
      ))}
    </dl>
  );
}
