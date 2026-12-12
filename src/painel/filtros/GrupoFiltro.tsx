import type { Dimensao } from '../../dados/tipos';

type Props = {
  dimensao: Dimensao;
  titulo: string;
  opcoes: string[];
  selecionadas: string[];
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
};

export default function GrupoFiltro({ dimensao, titulo, opcoes, selecionadas, aoAlternar }: Props) {
  return (
    <fieldset className="pn-grupo">
      <legend>{titulo}</legend>
      <div className="pn-opcoes">
        {opcoes.map((o) => (
          <button
            key={o}
            type="button"
            className="pn-opcao"
            aria-pressed={selecionadas.includes(o)}
            onClick={() => aoAlternar(dimensao, o)}
          >
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
