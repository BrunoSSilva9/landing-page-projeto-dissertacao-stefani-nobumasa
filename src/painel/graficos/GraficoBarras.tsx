import { useId, type CSSProperties } from 'react';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usaCelular, usaMenosMovimento } from '../usaCelular';
import { COR_BARRA, COR_TEXTO, formatar, quebrar } from './estilo';
import TabelaAcessivel from './TabelaAcessivel';

export type ItemBarra = { rotulo: string; valor: number | null; pequeno?: boolean };
type Props = { titulo: string; itens: ItemBarra[]; formato: 'numero' | 'percentual' };

const LARGURA_ROTULO = 180;
const CARACTERES_POR_LINHA = 30;

function TickRotulo({ x, y, payload }: { x: number; y: number; payload: { value: string } }) {
  const linhas = quebrar(payload.value, CARACTERES_POR_LINHA);
  const inicio = 0.35 - (linhas.length - 1) * 0.575;
  return (
    <text x={x - 8} y={y} textAnchor="end" fontSize={12} fill={COR_TEXTO}>
      {linhas.map((l, i) => (
        <tspan key={i} x={x - 8} dy={i === 0 ? `${inicio}em` : '1.15em'}>{l}</tspan>
      ))}
    </text>
  );
}

export default function GraficoBarras({ titulo, itens, formato }: Props) {
  const celular = usaCelular();
  const menosMovimento = usaMenosMovimento();
  const idHachura = 'hachura-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // Porcentagem vai de 0 a 100: escalar pelo maior valor faria 63% parecer o dobro de 41%.
  const maximo = formato === 'percentual' ? 100 : Math.max(0, ...itens.map((i) => i.valor ?? 0));
  const temPequeno = itens.some((i) => i.pequeno);
  const dados = itens.map((i) => ({ ...i, valor: i.valor ?? 0, texto: formatar(i.valor, formato) }));

  const maxLinhas = Math.max(1, ...itens.map((i) => quebrar(i.rotulo, CARACTERES_POR_LINHA).length));
  const alturaCategoria = Math.max(34, 15 * maxLinhas + 14);
  const altura = itens.length * alturaCategoria + 8;

  return (
    <figure className="pn-grafico">
      <h3>{titulo}</h3>

      <div aria-hidden="true">
        {celular ? (
          <ul className="pn-barras-celular">
            {itens.map((i) => (
              <li key={i.rotulo}>
                <span className="pn-rotulo">{i.rotulo}</span>
                <span className="pn-trilha">
                  <span
                    className={'pn-barra' + (i.pequeno ? ' pequena' : '')}
                    style={{ '--p': maximo > 0 ? (i.valor ?? 0) / maximo : 0 } as CSSProperties}
                  />
                  <span className="pn-valor">{formatar(i.valor, formato)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ResponsiveContainer width="100%" height={altura} initialDimension={{ width: 360, height: altura }}>
            <BarChart data={dados} layout="vertical" margin={{ top: 0, right: 56, bottom: 0, left: 0 }} barCategoryGap={6}>
              <defs>
                <pattern id={idHachura} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="6" height="6" fill="#cfe9df" />
                  <rect width="3" height="6" fill={COR_BARRA} />
                </pattern>
              </defs>
              <XAxis type="number" hide domain={[0, maximo]} />
              <YAxis
                type="category"
                dataKey="rotulo"
                width={LARGURA_ROTULO}
                interval={0}
                tickLine={false}
                axisLine={false}
                tick={<TickRotulo x={0} y={0} payload={{ value: '' }} />}
              />
              <Tooltip
                cursor={{ fill: 'rgba(11,74,58,.06)' }}
                formatter={(_v: unknown, _n: unknown, p: { payload?: { texto?: string } }) => p.payload?.texto ?? ''}
              />
              <Bar dataKey="valor" name="Valor" radius={[0, 3, 3, 0]} isAnimationActive={!menosMovimento} animationDuration={400}>
                {dados.map((d) => (
                  <Cell key={d.rotulo} fill={d.pequeno ? `url(#${idHachura})` : COR_BARRA} />
                ))}
                <LabelList dataKey="texto" position="right" fontSize={12} fill={COR_TEXTO} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {temPequeno && <p className="pn-nota-pequeno">Barras hachuradas: grupo com menos de 10 respostas, leia com cautela.</p>}
      <TabelaAcessivel
        titulo={titulo}
        colunas={['Categoria', 'Valor']}
        linhas={itens.map((i) => [i.rotulo, formatar(i.valor, formato) + (i.pequeno ? ' (n < 10)' : '')])}
      />
    </figure>
  );
}
