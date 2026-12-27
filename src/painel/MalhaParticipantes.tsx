const COLUNAS = 30;

/** Um ponto por participante; ficam acesos tantos quantos o recorte deixar. Não diz quem são. */
export default function MalhaParticipantes({ total, n }: { total: number; n: number }) {
  return (
    <svg className="pn-malha" viewBox={`0 0 ${COLUNAS * 10} ${Math.ceil(total / COLUNAS) * 10}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <circle
          key={i}
          className={i < n ? 'aceso' : undefined}
          cx={(i % COLUNAS) * 10 + 5}
          cy={Math.floor(i / COLUNAS) * 10 + 5}
          r={3.6}
        />
      ))}
    </svg>
  );
}
