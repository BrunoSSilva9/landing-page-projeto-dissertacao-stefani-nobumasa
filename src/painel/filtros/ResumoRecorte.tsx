import type { Dimensao, Selecao } from '../../dados/tipos';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

type Props = {
  n: number;
  /** no celular a frase do recorte rola para fora da tela; a faixa fixa mantém o total */
  mostrarTotal: boolean;
  selecao: Selecao;
  aoRemover: (dimensao: Dimensao, opcao: string) => void;
};

export default function ResumoRecorte({ n, mostrarTotal, selecao, aoRemover }: Props) {
  return (
    <div className="pn-resumo">
      {mostrarTotal && <p className="pn-n">{n.toLocaleString('pt-BR')} {n === 1 ? 'participante' : 'participantes'}</p>}
      <ul className="pn-etiquetas">
        {DIMENSOES.flatMap((d) =>
          selecao[d].map((o) => (
            <li key={d + o}>
              <button type="button" aria-label={`Remover filtro ${o}`} onClick={() => aoRemover(d, o)}>
                {o} <span aria-hidden="true">×</span>
              </button>
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
