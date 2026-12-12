import type { Dimensao } from '../../dados/tipos';

type Props = {
  dimensao: Dimensao;
  titulo: string;
  opcoes: string[];
  selecionadas: string[];
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
};

/** Caixas de marcar: dá para escolher várias opções no mesmo grupo (somam-se com "ou"). */
export default function GrupoFiltro({ dimensao, titulo, opcoes, selecionadas, aoAlternar }: Props) {
  return (
    <fieldset className="pn-grupo">
      <legend>{titulo}</legend>
      <div className="pn-opcoes">
        {opcoes.map((o) => (
          <label key={o} className="pn-opcao">
            <input type="checkbox" checked={selecionadas.includes(o)} onChange={() => aoAlternar(dimensao, o)} />
            <span className="pn-caixa" aria-hidden="true" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
