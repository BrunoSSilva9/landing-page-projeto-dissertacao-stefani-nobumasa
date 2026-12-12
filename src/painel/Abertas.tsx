import { useMemo, useState } from 'react';
import type { PerguntaAberta } from '../dados/tipos';

const PASSO = 30;

const SEM_RESPOSTA = new Set(['sem resposta', 'prefiro nao responder']);
const ehSemResposta = (texto: string) => SEM_RESPOSTA.has(normalizarBusca(texto).replace(/[.!\s]+$/, ''));
/** "Q21 · Pergunta" → "Pergunta": o código é do questionário, não de quem lê. */
const semCodigo = (pergunta: string) => pergunta.replace(/^Q\d+\s*·\s*/, '');

/** Tira acentos, passa para minúsculas e remove espaços nas pontas. */
export function normalizarBusca(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export default function Abertas({ abertas }: { abertas: PerguntaAberta[] }) {
  const [id, setId] = useState(abertas[0].id);
  const [busca, setBusca] = useState('');
  const [mostradas, setMostradas] = useState(PASSO);

  const pergunta = abertas.find((a) => a.id === id) ?? abertas[0];
  const termo = normalizarBusca(busca);
  const { textos, semResposta } = useMemo(() => {
    const com = pergunta.respostas.filter((r) => !ehSemResposta(r.texto));
    return {
      // mais repetidas primeiro; entre as únicas, as mais desenvolvidas
      textos: [...com].sort((x, y) => y.n - x.n || y.texto.length - x.texto.length),
      semResposta: pergunta.respostas.filter((r) => ehSemResposta(r.texto)).reduce((s, r) => s + r.n, 0),
    };
  }, [pergunta]);
  const lista = useMemo(
    () => (termo ? textos.filter((r) => normalizarBusca(r.texto).includes(termo)) : textos),
    [textos, termo],
  );
  const totalRespostas = lista.reduce((s, r) => s + r.n, 0);

  return (
    <div className="pn-abertas">
      <p className="pn-nota-abertas">Textos livres, sem vínculo com o perfil de quem respondeu.</p>
      <div className="pn-abertas-controles">
        <label>
          <span>Pergunta</span>
          <select value={id} onChange={(e) => { setId(e.target.value); setMostradas(PASSO); }}>
            {abertas.map((a) => <option key={a.id} value={a.id}>{semCodigo(a.pergunta)}</option>)}
          </select>
        </label>
        <label>
          <span>Buscar nas respostas</span>
          <input
            type="search" value={busca} autoComplete="off"
            onChange={(e) => { setBusca(e.target.value); setMostradas(PASSO); }}
          />
        </label>
      </div>

      <p className="pn-pergunta-atual">{semCodigo(pergunta.pergunta)}</p>
      <p className="pn-contagem" aria-live="polite">
        {lista.length.toLocaleString('pt-BR')} textos diferentes, {totalRespostas.toLocaleString('pt-BR')} respostas
      </p>
      {semResposta > 0 && (
        <p className="pn-contagem">{semResposta.toLocaleString('pt-BR')} não responderam ou preferiram não responder.</p>
      )}

      {lista.length === 0 ? (
        <p className="pn-aviso" role="status">Nenhuma resposta contém “{busca.trim()}”.</p>
      ) : (
        <ul className="pn-lista-abertas">
          {lista.slice(0, mostradas).map((r) => (
            <li key={r.texto}>
              <blockquote><p>{r.texto}</p></blockquote>
              {r.n > 1 && <p className="pn-repetida">{r.n.toLocaleString('pt-BR')} pessoas escreveram isso</p>}
            </li>
          ))}
        </ul>
      )}

      {lista.length > mostradas && (
        <button type="button" className="pn-mais" onClick={() => setMostradas((m) => m + PASSO)}>Mostrar mais</button>
      )}
    </div>
  );
}
