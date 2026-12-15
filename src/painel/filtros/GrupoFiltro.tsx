import { useId } from 'react';
import type { ContagemOpcao } from '../../dados/agregacao';
import type { Dimensao } from '../../dados/tipos';

type Props = {
  dimensao: Dimensao;
  titulo: string;
  /** opções na ordem dos dados, com quantas pessoas cada uma traria */
  opcoes: ContagemOpcao[];
  selecionadas: string[];
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
  /** a legenda já está no botão que abre o grupo */
  legendaOculta?: boolean;
};

/**
 * Caixas de marcar: dá para escolher várias opções no mesmo grupo (somam-se com "ou").
 * O nome da caixa é só a opção; a contagem é a descrição, para o leitor de tela ler "Administração, 38 pessoas".
 */
export default function GrupoFiltro({ dimensao, titulo, opcoes, selecionadas, aoAlternar, legendaOculta }: Props) {
  const base = useId();
  return (
    <fieldset className="pn-grupo">
      <legend className={legendaOculta ? 'pn-sr' : undefined}>{titulo}</legend>
      <div className="pn-opcoes">
        {opcoes.map(({ opcao, n, rotuloN }, i) => {
          const marcada = selecionadas.includes(opcao);
          return (
            <label key={opcao} className={'pn-opcao' + (marcada ? ' marcada' : '') + (n === 0 ? ' vazia' : '')}>
              <input
                type="checkbox" aria-label={opcao} aria-describedby={`${base}-${i}`}
                checked={marcada} onChange={() => aoAlternar(dimensao, opcao)}
              />
              <span className="pn-caixa" aria-hidden="true" />
              <span className="pn-opcao-nome" aria-hidden="true">{opcao}</span>
              <span className="pn-opcao-n" aria-hidden="true">{rotuloN}</span>
              <span id={`${base}-${i}`} hidden>{`${rotuloN} pessoas`}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
