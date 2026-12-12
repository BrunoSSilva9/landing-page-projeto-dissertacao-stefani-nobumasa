import { useMemo, useState } from 'react';
import type { PerguntaAberta } from '../dados/tipos';

const PASSO = 30;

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
  const lista = useMemo(
    () => (termo ? pergunta.respostas.filter((r) => normalizarBusca(r.texto).includes(termo)) : pergunta.respostas),
    [pergunta, termo],
  );
  const totalRespostas = lista.reduce((s, r) => s + r.n, 0);

  return (
    <div className="pn-abertas">
      <p className="pn-nota-abertas">Textos livres, sem vínculo com o perfil de quem respondeu.</p>
      <div className="pn-abertas-controles">
        <label>
          <span>Pergunta</span>
          <select value={id} onChange={(e) => { setId(e.target.value); setMostradas(PASSO); }}>
            {abertas.map((a) => <option key={a.id} value={a.id}>{a.pergunta}</option>)}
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

      <p className="pn-contagem" aria-live="polite">
        {lista.length.toLocaleString('pt-BR')} textos diferentes, {totalRespostas.toLocaleString('pt-BR')} respostas
      </p>

      {lista.length === 0 ? (
        <p className="pn-aviso" role="status">Nenhuma resposta contém “{busca.trim()}”.</p>
      ) : (
        <ul className="pn-lista-abertas">
          {lista.slice(0, mostradas).map((r) => (
            <li key={r.texto}>
              <span>{r.texto}</span>
              {r.n > 1 && <span className="pn-repetida">×{r.n}</span>}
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
