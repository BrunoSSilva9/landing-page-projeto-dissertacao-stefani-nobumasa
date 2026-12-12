import TabelaAcessivel from './TabelaAcessivel';

type Categoria = 'Concorda' | 'Neutro' | 'Discorda' | 'Não informado';
export type ItemAfirmacao = { id: string; rotulo: string; valores: Record<Categoria, number> };

const CATEGORIAS: { nome: Categoria; classe: string }[] = [
  { nome: 'Concorda', classe: 'pn-c-concorda' },
  { nome: 'Neutro', classe: 'pn-c-neutro' },
  { nome: 'Discorda', classe: 'pn-c-discorda' },
  { nome: 'Não informado', classe: 'pn-c-sem-resposta' },
];
// A barra cobre só quem respondeu; "Não informado" vira texto, para a nota "respostas válidas" ser verdadeira.
const NA_BARRA = CATEGORIAS.filter((c) => c.nome !== 'Não informado');

const MINIMO_PARA_NUMERO = 8; // % do segmento

export default function GraficoAfirmacoes({ itens, titulo = 'Afirmações por seção' }: { itens: ItemAfirmacao[]; titulo?: string }) {
  return (
    <figure className="pn-grafico pn-afirmacoes">
      <h3>{titulo}</h3>
      <div aria-hidden="true">
        <ul className="pn-legenda">
          {NA_BARRA.map((c) => (
            <li key={c.nome}><span className={`pn-amostra ${c.classe}`} />{c.nome}</li>
          ))}
        </ul>
        <ul className="pn-linhas">
          {itens.map((item) => {
            const total = NA_BARRA.reduce((s, c) => s + item.valores[c.nome], 0);
            const semResposta = item.valores['Não informado'];
            return (
              <li key={item.id}>
                <span className="pn-rotulo">{item.rotulo}</span>
                {total === 0 ? (
                  <span className="pn-sem-respostas">Sem respostas neste recorte</span>
                ) : (
                  <span className="pn-empilhada">
                    {NA_BARRA.map((c) => {
                      const v = item.valores[c.nome];
                      const pct = (100 * v) / total;
                      return v === 0 ? null : (
                        <span key={c.nome} className={`pn-segmento ${c.classe}`} style={{ width: `${pct}%` }}>
                          {pct >= MINIMO_PARA_NUMERO ? `${Math.round(pct)}%` : ''}
                        </span>
                      );
                    })}
                  </span>
                )}
                {total > 0 && semResposta > 0 && (
                  <span className="pn-sem-respostas pn-lacuna">{semResposta.toLocaleString('pt-BR')} sem resposta</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <TabelaAcessivel
        titulo={titulo}
        colunas={['Afirmação', ...CATEGORIAS.map((c) => c.nome)]}
        linhas={itens.map((i) => [i.rotulo, ...CATEGORIAS.map((c) => i.valores[c.nome])])}
      />
    </figure>
  );
}
