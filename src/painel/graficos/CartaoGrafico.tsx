import { useState, type ReactNode } from 'react';
import TabelaAcessivel from './TabelaAcessivel';

type Props = {
  titulo: string;
  /** frase calculada sob a pergunta */
  leitura?: string;
  /** os mesmos números do desenho, para a tabela */
  colunas: string[];
  linhas: (string | number)[][];
  /** o desenho do gráfico */
  children: ReactNode;
  className?: string;
};

/**
 * Moldura de um gráfico: título, botão para trocar o desenho por uma tabela e a leitura.
 * Com o desenho à vista, a tabela continua lá para leitores de tela, visualmente oculta.
 */
export default function CartaoGrafico({ titulo, leitura, colunas, linhas, children, className }: Props) {
  const [tabela, setTabela] = useState(false);
  const rotulo = tabela ? 'Ver como gráfico' : 'Ver como tabela';
  return (
    <figure className={'pn-grafico' + (className ? ` ${className}` : '')}>
      <div className="pn-cartao-topo">
        <h3>{titulo}</h3>
        <button type="button" className="pn-ver-tabela" aria-label={rotulo} title={rotulo} onClick={() => setTabela((t) => !t)}>
          {tabela ? (
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h10M4 12h16M4 18h7" />
            </svg>
          ) : (
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="16" rx="1.5" /><path d="M3 10h18M3 15h18M10 4v16" />
            </svg>
          )}
        </button>
      </div>
      {leitura && <p className="pn-leitura">{leitura}</p>}
      {tabela ? (
        <TabelaAcessivel titulo={titulo} colunas={colunas} linhas={linhas} visivel />
      ) : (
        <>
          {children}
          <TabelaAcessivel titulo={titulo} colunas={colunas} linhas={linhas} />
        </>
      )}
    </figure>
  );
}
