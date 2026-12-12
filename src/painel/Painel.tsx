import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  calcularAfirmacoes, calcularIndicadores, calcularTaxa, indicesDoRecorte,
  LIMITE_PEQUENO, selecaoVazia, somarContagem, tamanhoRecorte,
} from '../dados/agregacao';
import type { Dados, Dimensao, PerguntaAberta, Selecao } from '../dados/tipos';
import { abas, type Grafico } from './abas';
import Abertas from './Abertas';
import Filtros from './filtros/Filtros';
import ResumoRecorte from './filtros/ResumoRecorte';
import GraficoAfirmacoes from './graficos/GraficoAfirmacoes';
import GraficoBarras from './graficos/GraficoBarras';
import Indicadores from './graficos/Indicadores';
import { usaCelular } from './usaCelular';
import './painel.css';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

function lerUrl(d: Dados): { selecao: Selecao; aba: string } {
  const p = new URLSearchParams(window.location.search);
  const selecao: Selecao = { curso: [], turno: [], renda: [], pnaes: [] };
  for (const dim of DIMENSOES) selecao[dim] = p.getAll(dim).filter((v) => d.dimensoes[dim].includes(v));
  const aba = p.get('aba');
  return { selecao, aba: abas.some((a) => a.id === aba) ? (aba as string) : abas[0].id };
}

function escreverUrl(selecao: Selecao, aba: string) {
  const p = new URLSearchParams();
  for (const dim of DIMENSOES) for (const o of selecao[dim]) p.append(dim, o);
  if (aba !== abas[0].id) p.set('aba', aba);
  const qs = p.toString();
  history.replaceState(null, '', `${window.location.pathname}${qs ? '?' + qs : ''}${window.location.hash}`);
}

export default function Painel({ dados }: { dados: Dados }) {
  const inicial = useMemo(() => lerUrl(dados), [dados]);
  const [selecao, setSelecao] = useState<Selecao>(inicial.selecao);
  const [abaId, setAbaId] = useState(inicial.aba);
  const celular = usaCelular();
  const refsAbas = useRef<(HTMLButtonElement | null)[]>([]);
  const [abertas, setAbertas] = useState<PerguntaAberta[] | null>(null);
  const [erroAbertas, setErroAbertas] = useState(false);

  useEffect(() => escreverUrl(selecao, abaId), [selecao, abaId]);

  // As respostas abertas pesam mais que o resto: só são baixadas quando a aba é aberta.
  useEffect(() => {
    if (abaId !== 'abertas' || abertas) return;
    import('../dados/abertas.json')
      .then((m) => setAbertas(m.default as PerguntaAberta[]))
      .catch(() => setErroAbertas(true));
  }, [abaId, abertas]);

  const idx = useMemo(() => indicesDoRecorte(dados, selecao), [dados, selecao]);
  const n = tamanhoRecorte(dados, idx);
  const aba = abas.find((a) => a.id === abaId)!;
  const comFiltros = aba.id !== 'abertas';

  const alternar = (dim: Dimensao, opcao: string) =>
    setSelecao((s) => ({
      ...s,
      [dim]: s[dim].includes(opcao) ? s[dim].filter((o) => o !== opcao) : [...s[dim], opcao],
    }));
  const limpar = () => setSelecao({ curso: [], turno: [], renda: [], pnaes: [] });

  const aoTeclarAba = (ev: KeyboardEvent, i: number) => {
    const destino = { ArrowRight: (i + 1) % abas.length, ArrowLeft: (i + abas.length - 1) % abas.length, Home: 0, End: abas.length - 1 }[ev.key];
    if (destino === undefined) return;
    ev.preventDefault();
    setAbaId(abas[destino].id);
    refsAbas.current[destino]?.focus();
  };

  const desenhar = (g: Grafico, i: number) => {
    switch (g.tipo) {
      case 'indicadores':
        return <div key="ind" className="pn-largura-total"><Indicadores valores={calcularIndicadores(dados, idx)} /></div>;
      case 'contagem':
        return <GraficoBarras key={g.id + i} titulo={g.titulo} formato="numero" itens={somarContagem(dados, g.id, idx)} />;
      case 'taxa':
        return (
          <GraficoBarras
            key={g.id} titulo={g.titulo} formato="percentual"
            itens={calcularTaxa(dados, g.id, idx).map((t) => ({ rotulo: t.rotulo, valor: t.pct, pequeno: t.den > 0 && t.pequeno }))}
          />
        );
      case 'afirmacoes':
        return <div key="afirm" className="pn-largura-total"><GraficoAfirmacoes titulo={g.titulo} itens={calcularAfirmacoes(dados, idx)} /></div>;
    }
  };

  return (
    <div className="pn-painel">
      <div className="pn-topo">
        {comFiltros && (
          <div className="pn-filtros-linha">
            <Filtros dados={dados} selecao={selecao} total={n} celular={celular} aoAlternar={alternar} aoLimpar={limpar} />
            <ResumoRecorte n={n} selecao={selecao} aoRemover={alternar} />
          </div>
        )}
        <div className="pn-abas" role="tablist" aria-label="Seções do painel">
          {abas.map((a, i) => (
            <button
              key={a.id} ref={(el) => { refsAbas.current[i] = el; }}
              id={`aba-${a.id}`} type="button" role="tab" aria-selected={a.id === abaId} aria-controls="pn-conteudo"
              tabIndex={a.id === abaId ? 0 : -1} onClick={() => setAbaId(a.id)} onKeyDown={(ev) => aoTeclarAba(ev, i)}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div id="pn-conteudo" role="tabpanel" aria-labelledby={`aba-${abaId}`} className="pn-conteudo">
        {!comFiltros ? (
          abertas ? <Abertas abertas={abertas} />
            : erroAbertas ? <p className="pn-aviso" role="alert">Não foi possível carregar as respostas abertas. Recarregue a página.</p>
            : <p className="pn-aviso" role="status">Carregando as respostas…</p>
        ) : n === 0 ? (
          <p className="pn-aviso" role="status">Nenhum participante neste recorte. Remova algum filtro.</p>
        ) : n < LIMITE_PEQUENO ? (
          <p className="pn-aviso" role="status">Grupo pequeno demais para exibir com segurança (n &lt; {LIMITE_PEQUENO}). Remova algum filtro.</p>
        ) : (
          <>
            <div className="pn-grade">{aba.graficos.map(desenhar)}</div>
            <p className="pn-nota">Percentuais calculados sobre as respostas válidas de cada pergunta. Amostra não probabilística.</p>
          </>
        )}
      </div>
    </div>
  );
}
