import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GraficoAfirmacoes from './GraficoAfirmacoes';
import GraficoBarras from './GraficoBarras';

const barras = <GraficoBarras titulo="t" formato="numero" itens={[{ rotulo: 'a', valor: 1 }]} />;

afterEach(() => vi.unstubAllGlobals());

describe('entrada do gráfico na tela', () => {
  it('sem IntersectionObserver o gráfico já aparece completo', () => {
    const { container } = render(barras);
    expect(container.querySelector('figure')!.classList.contains('visto')).toBe(true);
  });

  it.each([['barras', barras], ['afirmações', <GraficoAfirmacoes itens={[]} />]])(
    'o gráfico de %s ganha "visto" ao entrar na tela e não perde ao sair',
    (_, grafico) => {
      let avisar: (visivel: boolean) => void = () => {};
      vi.stubGlobal('IntersectionObserver', class {
        constructor(f: (e: { isIntersecting: boolean }[]) => void) {
          avisar = (v) => f([{ isIntersecting: v }]);
        }
        observe() {}
        disconnect() {}
      });
      const { container } = render(grafico);
      const figura = container.querySelector('figure')!;
      expect(figura.classList.contains('visto')).toBe(false);
      act(() => avisar(true));
      expect(figura.classList.contains('visto')).toBe(true);
      act(() => avisar(false));
      expect(figura.classList.contains('visto')).toBe(true);
    },
  );
});
