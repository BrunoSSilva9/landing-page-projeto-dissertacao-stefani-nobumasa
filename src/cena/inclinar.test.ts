import { afterEach, describe, expect, it, vi } from 'vitest';
import { calcularInclinacao, ligarInclinacao } from './inclinar';

afterEach(() => vi.restoreAllMocks());

const preferencias = (mouse: boolean, calmo: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q) => ({ matches: q.includes('reduced-motion') ? calmo : mouse }) as MediaQueryList,
  );

const cartao = () => {
  const a = document.createElement('a');
  a.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect;
  return a;
};
const mover = (a: HTMLElement, x: number, y: number) =>
  a.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));

describe('calcularInclinacao', () => {
  it('centro não inclina; cantos inclinam 8 graus; fora é limitado', () => {
    expect(calcularInclinacao(100, 50, 200, 100)).toEqual({ rx: 0, ry: 0 });
    expect(calcularInclinacao(200, 0, 200, 100)).toEqual({ rx: 8, ry: 8 });
    expect(calcularInclinacao(900, -900, 200, 100)).toEqual({ rx: 8, ry: 8 });
  });

  it('cartão sem medida não gera NaN', () => {
    expect(calcularInclinacao(0, 0, 0, 0)).toEqual({ rx: 0, ry: 0 });
  });
});

describe('ligarInclinacao', () => {
  it('com mouse, segue o ponteiro e volta ao sair', () => {
    preferencias(true, false);
    const a = cartao();
    ligarInclinacao([a]);
    mover(a, 200, 0);
    expect(a.style.getPropertyValue('--rx')).toBe('8deg');
    expect(a.style.getPropertyValue('--ry')).toBe('8deg');
    a.dispatchEvent(new MouseEvent('pointerleave'));
    expect(a.style.getPropertyValue('--rx')).toBe('');
  });

  it.each([['no toque', false, false], ['com movimento reduzido', true, true]])('%s não inclina', (_, mouse, calmo) => {
    preferencias(mouse, calmo);
    const a = cartao();
    ligarInclinacao([a]);
    mover(a, 200, 0);
    expect(a.style.getPropertyValue('--rx')).toBe('');
  });
});
