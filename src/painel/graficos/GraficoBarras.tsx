import type { CSSProperties } from 'react';
import { formatar } from './estilo';
import CartaoGrafico from './CartaoGrafico';

export type ItemBarra = {
  rotulo: string;
  valor: number | null;
  pequeno?: boolean;
  /** contagens: porcentagem sobre a base; null quando a base é pequena demais */
  pct?: number | null;
  /** porcentagem de todos os participantes; ausente quando o recorte já é todos */
  referencia?: number | null;
};
type Props = {
  titulo: string;
  itens: ItemBarra[];
  formato: 'numero' | 'percentual';
  /** média do recorte (só taxas): desenha um traço vertical */
  media?: number | null;
  /** rótulo (ou rótulos, num empate) da barra que leva o destaque em açaí: o maior resultado */
  destaque?: string | string[] | null;
  /** frase calculada sob a pergunta */
  leitura?: string;
  /** gráficos com muitas categorias quebram as barras em duas colunas */
  colunas?: 1 | 2;
};

/**
 * Barras em HTML. Rótulo e valor numa linha, a barra embaixo.
 * --p é a fração da trilha ocupada pela barra; --m, a posição da média; --r, a de todos os participantes.
 */
export default function GraficoBarras({ titulo, itens, formato, media = null, destaque = null, leitura, colunas = 1 }: Props) {
  const comPct = itens.some((i) => typeof i.pct === 'number');
  const comRef = itens.some((i) => typeof i.referencia === 'number');
  // Porcentagem vai de 0 a 100: escalar pelo maior valor faria 63% parecer o dobro de 41%,
  // e o recorte não poderia ser comparado com todos na mesma trilha.
  const maximo = Math.max(0, ...itens.map((i) => i.valor ?? 0));
  const fracao = (i: ItemBarra): number => {
    if (formato === 'percentual') return (i.valor ?? 0) / 100;
    if (comPct) return (i.pct ?? 0) / 100;
    return maximo > 0 ? (i.valor ?? 0) / maximo : 0;
  };
  const destaques = destaque === null ? [] : Array.isArray(destaque) ? destaque : [destaque];
  const temPequeno = itens.some((i) => i.pequeno);

  const valor = (i: ItemBarra) =>
    typeof i.pct === 'number'
      ? <><b>{i.pct}%</b> ({formatar(i.valor, formato)})</>
      : <b>{formatar(i.valor, formato)}</b>;

  const tabela = {
    colunas: comPct ? ['Categoria', 'Pessoas', '%', ...(comRef ? ['Todos (%)'] : [])] : ['Categoria', 'Valor'],
    linhas: itens.map((i) =>
      comPct
        ? [
          i.rotulo, formatar(i.valor, formato), typeof i.pct === 'number' ? `${i.pct}%` : '—',
          ...(comRef ? [typeof i.referencia === 'number' ? `${i.referencia}%` : '—'] : []),
        ]
        : [i.rotulo, formatar(i.valor, formato) + (i.pequeno ? ' (n < 10)' : '')],
    ),
  };

  return (
    <CartaoGrafico titulo={titulo} leitura={leitura} colunas={tabela.colunas} linhas={tabela.linhas}>
      <ul className={'pn-barras' + (colunas === 2 ? ' pn-barras-2' : '')} aria-hidden="true">
        {itens.map((i) => {
          const f = fracao(i);
          return (
            <li key={i.rotulo}>
              <span className="pn-linha-rotulo">
                <span className="pn-rotulo">{i.rotulo}</span>
                <span className={'pn-valor' + (i.valor === 0 ? ' zero' : '')}>{valor(i)}</span>
              </span>
              <span className="pn-trilha">
                {i.valor !== null && f > 0 && (
                  <span
                    className={'pn-barra' + (i.pequeno ? ' pequena' : '') + (destaques.includes(i.rotulo) ? ' destaque' : '')}
                    style={{ '--p': Math.min(f, 1) } as CSSProperties}
                  />
                )}
                {media !== null && i.valor !== null && <span className="pn-media" style={{ '--m': media / 100 } as CSSProperties} />}
                {typeof i.referencia === 'number' && <span className="pn-ref" style={{ '--r': i.referencia / 100 } as CSSProperties} />}
              </span>
              {typeof i.referencia === 'number' && <span className="pn-todos">todos: {i.referencia}%</span>}
            </li>
          );
        })}
      </ul>

      {temPequeno && <p className="pn-nota-pequeno">Barras hachuradas: grupo com menos de 10 respostas, leia com cautela.</p>}
    </CartaoGrafico>
  );
}
