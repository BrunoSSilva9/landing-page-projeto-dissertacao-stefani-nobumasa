import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Dados, Dimensao, Selecao } from '../../dados/tipos';
import GrupoFiltro from './GrupoFiltro';

const DIMENSOES: Dimensao[] = ['curso', 'turno', 'renda', 'pnaes'];
const TITULOS: Record<Dimensao, string> = {
  curso: 'Curso',
  turno: 'Turno',
  renda: 'Renda familiar',
  pnaes: 'Recebe ou recebeu PNAES',
};

type Props = {
  dados: Dados;
  selecao: Selecao;
  /** pessoas no recorte atual (para o botão "Ver X resultados") */
  total: number;
  celular: boolean;
  aoAlternar: (dimensao: Dimensao, opcao: string) => void;
  aoLimpar: () => void;
};

function Gaveta({ aoFechar, children }: { aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const focaveis = () => Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled])'));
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
      <div ref={ref} className="pn-gaveta" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export default function Filtros({ dados, selecao, total, celular, aoAlternar, aoLimpar }: Props) {
  const [aberta, setAberta] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const fechar = useCallback(() => {
    setAberta(false);
    botao.current?.focus();
  }, []);

  const quantas = DIMENSOES.reduce((s, d) => s + selecao[d].length, 0);
  const grupos = DIMENSOES.map((d) => (
    <GrupoFiltro key={d} dimensao={d} titulo={TITULOS[d]} opcoes={dados.dimensoes[d]} selecionadas={selecao[d]} aoAlternar={aoAlternar} />
  ));

  if (!celular) {
    return (
      <div className="pn-filtros">
        {grupos}
        {quantas > 0 && <button type="button" className="pn-limpar" onClick={aoLimpar}>Limpar filtros</button>}
      </div>
    );
  }

  return (
    <>
      <button ref={botao} type="button" className="pn-abrir-filtros" aria-haspopup="dialog" onClick={() => setAberta(true)}>
        {quantas > 0 ? `Filtros (${quantas})` : 'Filtros'}
      </button>
      {aberta && (
        <Gaveta aoFechar={fechar}>
          <h3>Filtros</h3>
          {grupos}
          <div className="pn-gaveta-rodape">
            <button type="button" className="pn-limpar" onClick={aoLimpar} disabled={quantas === 0}>Limpar</button>
            <button type="button" className="pn-ver" onClick={fechar}>{`Ver ${total.toLocaleString('pt-BR')} resultados`}</button>
          </div>
        </Gaveta>
      )}
    </>
  );
}
