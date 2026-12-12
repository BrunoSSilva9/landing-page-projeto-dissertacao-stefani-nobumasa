import type { Dimensao, Selecao } from '../../dados/tipos';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

type Props = {
  n: number;
  selecao: Selecao;
  aoRemover: (dimensao: Dimensao, opcao: string) => void;
};

export default function ResumoRecorte({ n, selecao, aoRemover }: Props) {
  return (
    <div className="pn-resumo">
      <p className="pn-n" aria-live="polite">n = {n.toLocaleString('pt-BR')} participantes</p>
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
