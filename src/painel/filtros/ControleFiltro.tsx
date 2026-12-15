import { useEffect, useId, useRef } from 'react';
import type { ContagemOpcao } from '../../dados/agregacao';
import type { Dimensao } from '../../dados/tipos';
import GrupoFiltro from './GrupoFiltro';

type Props = {
  dimensao: Dimensao;
  titulo: string;
  /** o que o botão diz da seleção: "Todos", a opção ou "2 cursos" */
  valor: string;
  /** texto do link que limpa só este filtro */
  textoTodos: string;
  opcoes: ContagemOpcao[];
  selecionadas: string[];
  aberto: boolean;
  aoAbrir: () => void;
  aoFechar: () => void;
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
  aoLimpar: () => void;
};

/**
 * Controle suspenso no padrão de divulgação: um botão abre um painel com caixas de marcar.
 * Esc fecha e devolve o foco ao botão; clique fora fecha.
 */
export default function ControleFiltro({
  dimensao, titulo, valor, textoTodos, opcoes, selecionadas, aberto, aoAbrir, aoFechar, aoAlternar, aoLimpar,
}: Props) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      aoFechar();
      botao.current?.focus();
    };
    const aoClicar = (ev: MouseEvent) => {
      if (!caixa.current?.contains(ev.target as Node)) aoFechar();
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('mousedown', aoClicar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('mousedown', aoClicar);
    };
  }, [aberto, aoFechar]);

  const ativo = selecionadas.length > 0;
  return (
    <div
      ref={caixa} className="pn-controle"
      // Tab para fora do controle fecha o painel, sem prender o foco
      onBlur={(ev) => { if (aberto && ev.relatedTarget && !caixa.current?.contains(ev.relatedTarget as Node)) aoFechar(); }}
    >
      <button
        ref={botao} type="button" className={'pn-controle-botao' + (ativo ? ' ativo' : '')}
        aria-expanded={aberto} aria-controls={id} onClick={aberto ? aoFechar : aoAbrir}
      >
        <span className="pn-controle-texto">
          <span className="pn-controle-rotulo">{titulo}</span>
          <span className="pn-controle-valor">{valor}</span>
        </span>
        <svg className="pn-seta" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div id={id} className="pn-suspenso" hidden={!aberto}>
        <p className="pn-suspenso-nota">
          Pode marcar mais de um. O número é quantas pessoas cada opção traria, com os outros filtros mantidos.
        </p>
        <GrupoFiltro
          dimensao={dimensao} titulo={titulo} opcoes={opcoes} selecionadas={selecionadas}
          aoAlternar={aoAlternar} legendaOculta
        />
        <div className="pn-suspenso-rodape">
          <button type="button" className="pn-limpar" onClick={aoLimpar} disabled={!ativo}>{textoTodos}</button>
        </div>
      </div>
    </div>
  );
}
