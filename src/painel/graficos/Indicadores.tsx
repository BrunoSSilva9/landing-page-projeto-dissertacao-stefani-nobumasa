export type ValoresIndicadores = {
  participantes: number;
  rendaAte1621: number | null;
  pnaes: number | null;
  abandonar: number | null;
  concluir: number | null;
};

const percentual = (v: number | null) => (v === null ? '—' : `${v}%`);

export default function Indicadores({ valores }: { valores: ValoresIndicadores }) {
  const itens: { valor: string; rotulo: string; destaque?: boolean }[] = [
    { valor: valores.participantes.toLocaleString('pt-BR'), rotulo: 'participantes' },
    { valor: percentual(valores.rendaAte1621), rotulo: 'têm renda familiar de até R$ 1.621' },
    { valor: percentual(valores.pnaes), rotulo: 'recebem ou receberam auxílio do PNAES' },
    { valor: percentual(valores.abandonar), rotulo: 'já pensaram em abandonar o curso', destaque: true },
    { valor: percentual(valores.concluir), rotulo: 'pretendem (ou pretendiam) concluir o curso' },
  ];
  return (
    <div className="pn-indicadores" role="group" aria-label="Indicadores do recorte">
      {itens.map((i) => (
        <div key={i.rotulo} className={'pn-indicador' + (i.destaque ? ' destaque' : '')}>
          <p className="pn-ind-valor">{i.valor}</p>
          <p className="pn-ind-rotulo">{i.rotulo}</p>
        </div>
      ))}
    </div>
  );
}
