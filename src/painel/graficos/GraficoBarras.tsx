import { useRef, type CSSProperties } from 'react';
import { formatar } from './estilo';
import TabelaAcessivel from './TabelaAcessivel';
import { usaEntrada } from './usaEntrada';

export type ItemBarra = {
  rotulo: string;
  valor: number | null;
  pequeno?: boolean;
  /** contagens: porcentagem sobre a base; null quando a base é pequena demais */
  pct?: number | null;
};
type Props = {
  titulo: string;
  itens: ItemBarra[];
  formato: 'numero' | 'percentual';
  /** média do recorte (só taxas): desenha um traço vertical */
  media?: number | null;
  /** rótulo da barra que leva o destaque (só taxas) */
  destaque?: string | null;
  /** frase calculada sob a pergunta */
  leitura?: string;
};

/**
 * Barras em HTML: rótulo acima no celular, à esquerda no computador (CSS).
 * --p é a fração da trilha ocupada pela barra; --m, a posição do traço da média.
 */
export default function GraficoBarras({ titulo, itens, formato, media = null, destaque = null, leitura }: Props) {
  // Porcentagem vai de 0 a 100: escalar pelo maior valor faria 63% parecer o dobro de 41%.
  const maximo = formato === 'percentual' ? 100 : Math.max(0, ...itens.map((i) => i.valor ?? 0));
  const temPequeno = itens.some((i) => i.pequeno);
  const fracao = (v: number) => (maximo > 0 ? v / maximo : 0);
  const comPct = itens.some((i) => typeof i.pct === 'number');
  const figura = useRef<HTMLElement>(null);
  const visto = usaEntrada(figura);
  const texto = (i: ItemBarra) =>
    typeof i.pct === 'number' ? `${i.pct}% (${formatar(i.valor, formato)})` : formatar(i.valor, formato);

  return (
    <figure ref={figura} className={'pn-grafico' + (visto ? ' visto' : '')}>
      <h3>{titulo}</h3>
      {leitura && <p className="pn-leitura">{leitura}</p>}

      <ul className="pn-barras" aria-hidden="true" style={comPct ? ({ '--reserva': '6.6rem' } as CSSProperties) : undefined}>
        {itens.map((i, ordem) => (
          <li key={i.rotulo} style={{ '--i': ordem } as CSSProperties}>
            <span className="pn-rotulo">{i.rotulo}</span>
            <span className="pn-trilha">
              {i.valor !== null && <span
                className={'pn-barra' + (i.pequeno ? ' pequena' : '') + (i.rotulo === destaque ? ' destaque' : '')}
                style={{ '--p': fracao(i.valor) } as CSSProperties}
              />}
              <span className="pn-valor">{texto(i)}</span>
              {media !== null && i.valor !== null && <span className="pn-media" style={{ '--m': fracao(media) } as CSSProperties} />}
            </span>
          </li>
        ))}
      </ul>

      {temPequeno && <p className="pn-nota-pequeno">Barras hachuradas: grupo com menos de 10 respostas, leia com cautela.</p>}
      <TabelaAcessivel
        titulo={titulo}
        colunas={comPct ? ['Categoria', 'Pessoas', '%'] : ['Categoria', 'Valor']}
        linhas={itens.map((i) =>
          comPct
            ? [i.rotulo, formatar(i.valor, formato), typeof i.pct === 'number' ? `${i.pct}%` : '—']
            : [i.rotulo, formatar(i.valor, formato) + (i.pequeno ? ' (n < 10)' : '')],
        )}
      />
    </figure>
  );
}
