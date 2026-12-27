import { useRef, type CSSProperties } from 'react';
import TabelaAcessivel from './TabelaAcessivel';
import { usaEntrada } from './usaEntrada';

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

function Linha({ item }: { item: ItemAfirmacao }) {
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
      {semResposta > 0 && <span className="pn-sem-respostas">{semResposta.toLocaleString('pt-BR')} sem resposta</span>}
    </li>
  );
}

export default function GraficoAfirmacoes({ itens, titulo = 'Quanto concordam com cada afirmação?' }: { itens: ItemAfirmacao[]; titulo?: string }) {
  const grupos = SECOES.map((s) => ({ ...s, itens: itens.filter((i) => i.id.startsWith(s.prefixo + '_')) }))
    .filter((g) => g.itens.length > 0);
  const figura = useRef<HTMLElement>(null);
  const visto = usaEntrada(figura);
  const soltos = itens.filter((i) => !SECOES.some((s) => i.id.startsWith(s.prefixo + '_')));

  return (
    <figure ref={figura} className={'pn-grafico pn-afirmacoes' + (visto ? ' visto' : '')}>
      <h3>{titulo}</h3>
      <p className="pn-leitura">Porcentagens de quem respondeu. Discorda à esquerda do eixo, concorda à direita; neutro fica dividido sobre o eixo.</p>
      <div aria-hidden="true">
        <ul className="pn-legenda">
          <li><span className="pn-amostra pn-c-discorda" />Discorda</li>
          <li><span className="pn-amostra pn-c-neutro" />Neutro</li>
          <li><span className="pn-amostra pn-c-concorda" />Concorda</li>
        </ul>
        {grupos.map((g) => (
          <div key={g.prefixo} className="pn-secao-afirmacoes">
            <h4>{g.nome}</h4>
            <ul className="pn-linhas">{g.itens.map((i) => <Linha key={i.id} item={i} />)}</ul>
          </div>
        ))}
        {soltos.length > 0 && <ul className="pn-linhas">{soltos.map((i) => <Linha key={i.id} item={i} />)}</ul>}
      </div>
      <TabelaAcessivel
        titulo={titulo}
        colunas={['Dimensão', 'Afirmação', ...COLUNAS]}
        linhas={itens.map((i) => [secaoDe(i.id), semCodigo(i.rotulo), ...COLUNAS.map((c) => i.valores[c])])}
      />
    </figure>
  );
}
