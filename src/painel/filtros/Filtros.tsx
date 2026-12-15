import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { contarOpcoes } from '../../dados/agregacao';
import type { Dados, Dimensao, Selecao } from '../../dados/tipos';
import ControleFiltro from './ControleFiltro';
import GrupoFiltro from './GrupoFiltro';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];

/** Nome do filtro, plural para "2 cursos" e texto do link que limpa só ele. */
const TEXTOS: Record<Dimensao, { titulo: string; plural: string; todos: string }> = {
  curso: { titulo: 'Curso', plural: 'cursos', todos: 'Todos os cursos' },
  turno: { titulo: 'Turno', plural: 'turnos', todos: 'Todos os turnos' },
  renda: { titulo: 'Renda familiar', plural: 'faixas de renda', todos: 'Todas as rendas' },
  pnaes: { titulo: 'Recebe ou recebeu PNAES', plural: 'respostas', todos: 'Sim e não' },
};

/** O que o controle diz da seleção. */
export function valorDoFiltro(dim: Dimensao, selecionadas: string[]): string {
  if (selecionadas.length === 0) return 'Todos';
  if (selecionadas.length === 1) return selecionadas[0];
  return dim === 'pnaes' ? 'Sim e não' : `${selecionadas.length} ${TEXTOS[dim].plural}`;
}

type Props = {
  dados: Dados;
  selecao: Selecao;
  /** pessoas no recorte atual (para o botão "Ver X participantes") */
  total: number;
  celular: boolean;
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
  aoLimparDimensao: (dimensao: Dimensao) => void;
  aoLimpar: () => void;
};

function Gaveta({ aoFechar, children }: { aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const focaveis = () => Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled]), input'));
    focaveis()[0]?.focus();
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') return aoFechar();
      if (ev.key !== 'Tab') return;
      const f = focaveis();
      if (!f.length) return;
      const primeiro = f[0];
      const ultimo = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === primeiro) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', aoTeclar);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = overflow;
    };
  }, [aoFechar]);

  return (
    <div className="pn-gaveta-fundo" onClick={aoFechar}>
      <div ref={ref} className="pn-gaveta" role="dialog" aria-modal="true" aria-labelledby="pn-gaveta-titulo" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export default function Filtros({ dados, selecao, total, celular, aoAlternar, aoLimparDimensao, aoLimpar }: Props) {
  const [aberto, setAberto] = useState<Dimensao | null>(celular ? 'curso' : null);
  const [gaveta, setGaveta] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const fecharControle = useCallback(() => setAberto(null), []);
  const fecharGaveta = useCallback(() => {
    setGaveta(false);
    botao.current?.focus();
  }, []);

  const quantas = DIMENSOES.reduce((s, d) => s + selecao[d].length, 0);

  if (!celular) {
    return (
      <div className="pn-barra-filtros">
        <span className="pn-barra-rotulo" aria-hidden="true">Recorte</span>
        {DIMENSOES.map((d) => (
          <ControleFiltro
            key={d} dimensao={d} titulo={TEXTOS[d].titulo} valor={valorDoFiltro(d, selecao[d])} textoTodos={TEXTOS[d].todos}
            opcoes={contarOpcoes(dados, selecao, d)} selecionadas={selecao[d]} aberto={aberto === d}
            aoAbrir={() => setAberto(d)} aoFechar={fecharControle} aoAlternar={aoAlternar} aoLimpar={() => aoLimparDimensao(d)}
          />
        ))}
        {quantas > 0 && (
          <button type="button" className="pn-redefinir" onClick={aoLimpar}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" />
            </svg>
            Redefinir
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <button ref={botao} type="button" className="pn-abrir-filtros" aria-haspopup="dialog" onClick={() => setGaveta(true)}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        {quantas > 0 ? `Filtros · ${quantas}` : 'Filtros'}
      </button>
      {gaveta && (
        <Gaveta aoFechar={fecharGaveta}>
          <div className="pn-gaveta-cabeca">
            <h3 id="pn-gaveta-titulo">Filtros</h3>
            <button type="button" className="pn-fechar" aria-label="Fechar" onClick={fecharGaveta}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="pn-gaveta-corpo">
            {DIMENSOES.map((d) => (
              <div key={d} className="pn-acordeao">
                <button
                  type="button" aria-expanded={aberto === d} aria-controls={`pn-acordeao-${d}`}
                  onClick={() => setAberto(aberto === d ? null : d)}
                >
                  <span className="pn-controle-texto">
                    <span className="pn-acordeao-titulo">{TEXTOS[d].titulo}</span>
                    <span className="pn-acordeao-valor">{valorDoFiltro(d, selecao[d])}</span>
                  </span>
                  <svg className="pn-seta" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                <div id={`pn-acordeao-${d}`} hidden={aberto !== d}>
                  <GrupoFiltro
                    dimensao={d} titulo={TEXTOS[d].titulo} opcoes={contarOpcoes(dados, selecao, d)}
                    selecionadas={selecao[d]} aoAlternar={aoAlternar} legendaOculta
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pn-gaveta-rodape">
            <button type="button" className="pn-limpar" onClick={aoLimpar} disabled={quantas === 0}>Limpar tudo</button>
            <button type="button" className="pn-ver" onClick={fecharGaveta}>
              {`Ver ${total.toLocaleString('pt-BR')} ${total === 1 ? 'participante' : 'participantes'}`}
            </button>
          </div>
        </Gaveta>
      )}
    </>
  );
}
