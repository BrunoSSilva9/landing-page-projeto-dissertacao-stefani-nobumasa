import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  calcularAfirmacoes, calcularIndicadores, calcularTaxa, indicesDoRecorte,
  distribuicao, LIMITE_PEQUENO, maiores, resumirTaxa, tamanhoRecorte, temFiltro, todosIndices,
} from '../dados/agregacao';
import type { Dados, Dimensao, PerguntaAberta, Selecao } from '../dados/tipos';
import { abas, type Grafico } from './abas';
import Abertas from './Abertas';
import Indicadores from './Indicadores';
import Filtros from './filtros/Filtros';
import ResumoRecorte from './filtros/ResumoRecorte';
import GraficoAfirmacoes, { pctConcorda } from './graficos/GraficoAfirmacoes';
import GraficoBarras from './graficos/GraficoBarras';
import { textoBase, textoLeitura } from './graficos/estilo';
import { descreverRecorte } from './leitura';
import { usaCelular } from './usaCelular';
import './painel.css';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

/** Por que um gráfico sumiu: o filtro dessa dimensão já responde a pergunta. */
const OCULTOS: Record<Dimensao, string> = {
  curso: 'O gráfico de curso está oculto: o filtro já escolhe um só curso.',
  turno: 'O gráfico de turno está oculto: o filtro já escolhe um só turno.',
  renda: 'O gráfico de renda está oculto: o filtro já escolhe uma só faixa de renda.',
  pnaes: 'Os gráficos de quem recebe ou recebeu PNAES estão ocultos: o filtro de PNAES já responde a essa pergunta.',
};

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

  // A landing abre uma aba de fora do painel (as sete dimensões do questionário) com este evento.
  useEffect(() => {
    const abrir = (ev: Event) => {
      const aba = (ev as CustomEvent<string>).detail;
      if (abas.some((a) => a.id === aba)) setAbaId(aba);
    };
    window.addEventListener('painel:aba', abrir);
    return () => window.removeEventListener('painel:aba', abrir);
  }, []);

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
  const mostraFiltros = aba.id !== 'abertas';
  const respondido = (g: Grafico) => g.tipo !== 'afirmacoes' && !!g.respondidaPor && selecao[g.respondidaPor].length === 1;
  const visiveis = aba.graficos.filter((g) => !respondido(g));
  const ocultos = DIMENSOES.filter((dim) => aba.graficos.some((g) => respondido(g) && g.tipo !== 'afirmacoes' && g.respondidaPor === dim));
  const todos = useMemo(() => todosIndices(dados), [dados]);
  const comFiltro = temFiltro(selecao);
  const indTodos = useMemo(() => calcularIndicadores(dados, todos), [dados, todos]);
  const totalGeral = indTodos.participantes;
  const botaoLimpar = <button type="button" className="pn-acao" onClick={() => limpar()}>Limpar filtros</button>;

  const alternar = (dim: Dimensao, opcao: string) =>
    setSelecao((s) => ({
      ...s,
      [dim]: s[dim].includes(opcao) ? s[dim].filter((o) => o !== opcao) : [...s[dim], opcao],
    }));
  const limpar = () => setSelecao({ curso: [], turno: [], renda: [], pnaes: [] });
  const limparDimensao = (dim: Dimensao) => setSelecao((s) => ({ ...s, [dim]: [] }));

  const aoTeclarAba = (ev: KeyboardEvent, i: number) => {
    const destino = { ArrowRight: (i + 1) % abas.length, ArrowLeft: (i + abas.length - 1) % abas.length, Home: 0, End: abas.length - 1 }[ev.key];
    if (destino === undefined) return;
    ev.preventDefault();
    setAbaId(abas[destino].id);
    refsAbas.current[destino]?.focus();
  };

  const desenhar = (g: Grafico, i: number) => {
    switch (g.tipo) {
      case 'contagem': {
        const dist = distribuicao(dados, g.id, idx);
        const ref = comFiltro ? distribuicao(dados, g.id, todos).itens : null;
        const topo = maiores(dist.itens.map((it) => it.pct));
        return (
          <GraficoBarras
            key={g.id + i} titulo={g.titulo} formato="numero"
            itens={dist.itens.map((it, j) => (ref ? { ...it, referencia: ref[j].pct } : it))}
            destaque={dist.itens.filter((_, j) => topo[j]).map((it) => it.rotulo)}
            leitura={textoBase(dist) || undefined} colunas={g.colunas}
          />
        );
      }
      case 'taxa': {
        const linhas = calcularTaxa(dados, g.id, idx);
        const resumo = resumirTaxa(linhas);
        const mediaTodos = comFiltro ? resumirTaxa(calcularTaxa(dados, g.id, todos)).media : null;
        return (
          <GraficoBarras
            key={g.id} titulo={g.titulo} formato="percentual"
            itens={linhas.map((t) => ({ rotulo: t.rotulo, valor: t.pct, pequeno: t.den > 0 && t.pequeno }))}
            media={resumo.media} destaque={resumo.maior?.rotulo ?? null} leitura={textoLeitura(resumo, mediaTodos)}
          />
        );
      }
      case 'afirmacoes': {
        const ref = comFiltro
          ? Object.fromEntries(calcularAfirmacoes(dados, todos).map((a) => [a.id, pctConcorda(a.valores)]))
          : undefined;
        return <GraficoAfirmacoes titulo={g.titulo} itens={calcularAfirmacoes(dados, idx)} todos={ref} />;
      }
    }
  };

  return (
    <div className="pn-painel">
      {mostraFiltros && (
        <div className="pn-topo">
          <div className="pn-filtros-linha">
            <Filtros
              dados={dados} selecao={selecao} total={n} celular={celular}
              aoAlternar={alternar} aoLimparDimensao={limparDimensao} aoLimpar={limpar}
            />
            {celular && <ResumoRecorte n={n} total={totalGeral} selecao={selecao} aoRemover={alternar} />}
          </div>
        </div>
      )}

      {mostraFiltros && (
        <div className="pn-cabeca">
          <p className="pn-frase" aria-live="polite">{descreverRecorte(selecao, n)}</p>
          <Indicadores selecao={selecao} recorte={calcularIndicadores(dados, idx)} todos={indTodos} comFiltro={comFiltro} />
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

      <div id="pn-conteudo" role="tabpanel" aria-labelledby={`aba-${abaId}`} className="pn-conteudo">
        {!mostraFiltros ? (
          abertas ? <Abertas abertas={abertas} />
            : erroAbertas ? <p className="pn-aviso" role="alert">Não foi possível carregar as respostas abertas. Recarregue a página.</p>
            : <p className="pn-aviso" role="status">Carregando as respostas…</p>
        ) : n === 0 ? (
          <div className="pn-aviso" role="status"><p>Esta combinação de filtros não tem ninguém. Tire algum filtro para ver os dados.</p>{botaoLimpar}</div>
        ) : n < LIMITE_PEQUENO ? (
          <div className="pn-aviso" role="status"><p>Grupo pequeno demais para mostrar com segurança: menos de {LIMITE_PEQUENO} pessoas. Tire algum filtro para ver os dados.</p>{botaoLimpar}</div>
        ) : (
          <>
            <div className="pn-conteudo-topo">
              {ocultos.length > 0 && <div>{ocultos.map((dim) => <p key={dim} className="pn-oculto">{OCULTOS[dim]}</p>)}</div>}
              {visiveis.some((g) => g.tipo !== 'afirmacoes') && (
                <ul className="pn-legenda-recorte" aria-label="Legenda dos gráficos">
                  <li><span className="pn-amostra-barra" aria-hidden="true" />{comFiltro ? `Este recorte (${n.toLocaleString('pt-BR')})` : `Todos os participantes (${totalGeral.toLocaleString('pt-BR')})`}</li>
                  {comFiltro && <li><span className="pn-amostra-ref" aria-hidden="true" />{`Todos os participantes (${totalGeral.toLocaleString('pt-BR')})`}</li>}
                  <li><span className="pn-amostra-barra destaque" aria-hidden="true" />Maior resultado do gráfico</li>
                </ul>
              )}
            </div>
            <div className={`pn-grade pn-grade-${aba.colunas ?? 3}`}>
              {visiveis.map((g, i) => (
                <div
                  key={(g.tipo === 'afirmacoes' ? 'afirmacoes' : g.id) + i}
                  className={'pn-celula' + (g.tipo === 'afirmacoes' ? ' pn-largura-total' : g.largura === 2 ? ' pn-larga' : '')}
                >
                  {desenhar(g, i)}
                </div>
              ))}
            </div>
            <p className="pn-nota">
              Gráficos de contagem: % sobre todos do recorte, ou sobre quem respondeu quando cabe mais de uma opção.
              Taxas e afirmações: % sobre as respostas válidas. Amostra não probabilística.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
