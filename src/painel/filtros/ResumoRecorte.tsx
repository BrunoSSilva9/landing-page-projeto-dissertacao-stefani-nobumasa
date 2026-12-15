import type { Dimensao, Selecao } from '../../dados/tipos';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

type Props = {
  /** pessoas no recorte */
  n: number;
  /** pessoas no total */
  total: number;
  selecao: Selecao;
  aoRemover: (dimensao: Dimensao, opcao: string) => void;
};

/** Faixa fixa do celular: o tamanho do recorte e as etiquetas que tiram cada filtro. */
export default function ResumoRecorte({ n, total, selecao, aoRemover }: Props) {
  const etiquetas = DIMENSOES.flatMap((d) => selecao[d].map((o) => ({ d, o })));
  return (
    <div className="pn-resumo">
      <p className="pn-n">
        <b>{n.toLocaleString('pt-BR')}</b> de {total.toLocaleString('pt-BR')} {total === 1 ? 'participante' : 'participantes'}
      </p>
      {etiquetas.length > 0 && (
        <ul className="pn-etiquetas">
          {etiquetas.map(({ d, o }) => (
            <li key={d + o}>
              <button type="button" aria-label={`Remover filtro ${o}`} onClick={() => aoRemover(d, o)}>
                {o} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
