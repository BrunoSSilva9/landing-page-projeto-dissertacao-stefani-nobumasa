import type { CSSProperties } from 'react';
import CartaoGrafico from './CartaoGrafico';

type Categoria = 'Concorda' | 'Neutro' | 'Discorda' | 'Não informado';
export type ItemAfirmacao = { id: string; rotulo: string; valores: Record<Categoria, number> };

/** Ordem da tabela acessível (contagens). */
const COLUNAS: Categoria[] = ['Concorda', 'Neutro', 'Discorda', 'Não informado'];

/** As dimensões com os nomes que a landing usa; o prefixo do id diz a seção do questionário. */
const SECOES: { prefixo: string; nome: string }[] = [
  { prefixo: 's4', nome: 'Autoeficácia acadêmica' },
  { prefixo: 's5', nome: 'Senso de pertencimento' },
  { prefixo: 's6', nome: 'Relevância curricular' },
  { prefixo: 's7', nome: 'Intenção de persistência' },
];

/** "S4 · Confio…" → "Confio…": o código é do questionário, não de quem lê. */
const semCodigo = (rotulo: string) => rotulo.replace(/^S\d+\s*·\s*/, '');

const secaoDe = (id: string) => SECOES.find((s) => id.startsWith(s.prefixo + '_'))?.nome ?? '';

const largura = (w: number) => ({ '--w': w }) as CSSProperties;

function Linha({ item, todos }: { item: ItemAfirmacao; todos?: number | null }) {
  const { Concorda: c, Neutro: n, Discorda: d, 'Não informado': semResposta } = item.valores;
  const validas = c + n + d;
  const rotulo = semCodigo(item.rotulo);
  if (validas === 0) {
    return (
      <li>
        <span className="pn-rotulo">{rotulo}</span>
        <span className="pn-sem-respostas">Sem respostas neste recorte</span>
      </li>
    );
  }
  const [pc, pn, pd] = [c, n, d].map((v) => (100 * v) / validas);
  // Cada lado do eixo vale 100% das respostas (metade da trilha); o neutro fica dividido sobre o eixo.
  const recuo = 50 - (pd + pn / 2) / 2;
  return (
    <li>
      <span className="pn-rotulo">{rotulo}</span>
      <span className="pn-divergente">
        <span className="pn-lado pn-lado-discorda">{Math.round(pd)}%</span>
        <span className="pn-escala">
          <span className="pn-recuo" style={largura(recuo)} />
          <span className="pn-segmento pn-c-discorda" style={largura(pd / 2)} />
          <span className="pn-segmento pn-c-neutro" style={largura(pn / 2)} />
          <span className="pn-segmento pn-c-concorda" style={largura(pc / 2)} />
        </span>
        <span className="pn-lado pn-lado-concorda">{Math.round(pc)}%</span>
      </span>
      {typeof todos === 'number' && <span className="pn-todos-afirmacao">todos: {todos}% concordam</span>}
      {semResposta > 0 && <span className="pn-sem-respostas">{semResposta.toLocaleString('pt-BR')} sem resposta</span>}
    </li>
  );
}

/** Porcentagem de quem concorda entre as respostas válidas; null sem respostas. */
export function pctConcorda(v: Record<Categoria, number>): number | null {
  const validas = v.Concorda + v.Neutro + v.Discorda;
  return validas > 0 ? Math.round((100 * v.Concorda) / validas) : null;
}

type Props = {
  itens: ItemAfirmacao[];
  titulo?: string;
  /** % de todos os participantes que concordam, por id; ausente quando o recorte já é todos */
  todos?: Record<string, number | null>;
};

export default function GraficoAfirmacoes({ itens, titulo = 'Quanto concordam com cada afirmação?', todos }: Props) {
  const grupos = SECOES.map((s) => ({ ...s, itens: itens.filter((i) => i.id.startsWith(s.prefixo + '_')) }))
    .filter((g) => g.itens.length > 0);
  const soltos = itens.filter((i) => !SECOES.some((s) => i.id.startsWith(s.prefixo + '_')));
  const linha = (i: ItemAfirmacao) => <Linha key={i.id} item={i} todos={todos?.[i.id]} />;

  return (
    <CartaoGrafico
      titulo={titulo} className="pn-afirmacoes"
      leitura="Porcentagens de quem respondeu. Discorda à esquerda do eixo, concorda à direita; neutro fica dividido sobre o eixo."
      colunas={['Dimensão', 'Afirmação', ...COLUNAS, ...(todos ? ['Todos: concordam (%)'] : [])]}
      linhas={itens.map((i) => [
        secaoDe(i.id), semCodigo(i.rotulo), ...COLUNAS.map((c) => i.valores[c]),
        ...(todos ? [typeof todos[i.id] === 'number' ? `${todos[i.id]}%` : '—'] : []),
      ])}
    >
      <div aria-hidden="true">
        <ul className="pn-legenda">
          <li><span className="pn-amostra pn-c-discorda" />Discorda</li>
          <li><span className="pn-amostra pn-c-neutro" />Neutro</li>
          <li><span className="pn-amostra pn-c-concorda" />Concorda</li>
        </ul>
        {grupos.map((g) => (
          <div key={g.prefixo} className="pn-secao-afirmacoes">
            <h4>{g.nome}</h4>
            <ul className="pn-linhas">{g.itens.map(linha)}</ul>
          </div>
        ))}
        {soltos.length > 0 && <ul className="pn-linhas">{soltos.map(linha)}</ul>}
      </div>
    </CartaoGrafico>
  );
}
