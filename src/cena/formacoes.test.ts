import { describe, expect, it } from 'vitest';
import { interpolar, nuvem, posicionar, torres } from './formacoes';

const ys = (f: ReturnType<typeof torres>, g: number) =>
  [...f.grupos].flatMap((x, i) => (x === g ? [f.pontos[i * 3 + 1]] : []));

describe('torres', () => {
  it('um ponto por pessoa, no grupo certo', () => {
    const f = torres([95, 88, 85, 78, 71], 3, 1);
    expect(f.pontos.length).toBe(417 * 3);
    expect([0, 1, 2, 3, 4].map((g) => f.grupos.filter((x) => x === g).length)).toEqual([95, 88, 85, 78, 71]);
  });

  it('mesma base e altura proporcional', () => {
    const f = torres([18, 9], 3, 1); // 2 camadas e 1 camada
    expect(Math.min(...ys(f, 0))).toBeCloseTo(Math.min(...ys(f, 1)));
    expect(Math.min(...ys(f, 0))).toBeCloseTo(f.bases[0].y);
    expect(Math.max(...ys(f, 0)) - Math.min(...ys(f, 0))).toBeCloseTo(1);
    expect(Math.max(...ys(f, 1)) - Math.min(...ys(f, 1))).toBeCloseTo(0);
  });

  it('o conjunto fica centrado na horizontal', () => {
    const f = torres([95, 88, 85, 78, 71], 3, 1);
    const xs = [...f.pontos].filter((_, i) => i % 3 === 0);
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0);
    expect(f.bases).toHaveLength(5);
  });

  it('mesma semente repete; outra semente embaralha', () => {
    expect(torres([200, 217], 5, 1).grupos).toEqual(torres([200, 217], 5, 1).grupos);
    expect(torres([200, 217], 5, 1).grupos).not.toEqual(torres([200, 217], 5, 2).grupos);
  });

  it('nenhum ponto coincide com outro', () => {
    const f = torres([212, 139, 66], 4, 3);
    const chaves = new Set(Array.from({ length: 417 }, (_, i) => f.pontos.slice(i * 3, i * 3 + 3).join(',')));
    expect(chaves.size).toBe(417);
  });
});

describe('posicionar', () => {
  const centroX = (p: Float32Array, grupos: Uint8Array, g: number) => {
    const xs = [...grupos].flatMap((x, i) => (x === g ? [p[i * 3]] : []));
    return (Math.min(...xs) + Math.max(...xs)) / 2;
  };

  it('sem giro nem inclinação devolve os mesmos pontos', () => {
    const f = torres([18, 9], 3, 1);
    expect([...posicionar(f, 0, 0)]).toEqual([...f.pontos]);
  });

  it('cada torre gira no próprio lugar, e os nomes continuam embaixo dela', () => {
    const f = torres([95, 88, 85, 78, 71], 3, 1);
    const p = posicionar(f, 0.45, 0.12);
    f.bases.forEach((b, g) => expect(Math.abs(centroX(p, f.grupos, g) - b.x)).toBeLessThan(0.6));
  });

  it('a nuvem gira em torno do centro, sem mudar o raio dos pontos', () => {
    const f = nuvem(50, 2);
    const p = posicionar(f, 1, 0);
    for (let i = 0; i < 50; i++) {
      expect(Math.hypot(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])).toBeCloseTo(
        Math.hypot(f.pontos[i * 3], f.pontos[i * 3 + 1], f.pontos[i * 3 + 2]), 4);
    }
  });

  it('nas torres os pontos são maiores que na nuvem', () => {
    expect(torres([9], 3, 1).raio).toBeGreaterThan(nuvem(9, 1).raio);
  });
});

describe('nuvem', () => {
  it('todos os pontos dentro do raio 8, sem NaN', () => {
    const f = nuvem(417, 1);
    expect(f.pontos.length).toBe(417 * 3);
    for (let i = 0; i < 417; i++) {
      const raio = Math.hypot(f.pontos[i * 3], f.pontos[i * 3 + 1], f.pontos[i * 3 + 2]);
      expect(raio).toBeLessThanOrEqual(8.001);
    }
  });
});

describe('interpolar', () => {
  it('t=0 dá a, t=1 dá b, e t fora de 0..1 é limitado', () => {
    const a = new Float32Array([0, 2, 4]);
    const b = new Float32Array([10, 12, 14]);
    const s = new Float32Array(3);
    const em = (t: number) => (interpolar(a, b, t, s), [...s]);
    expect(em(0)).toEqual([0, 2, 4]);
    expect(em(0.5)).toEqual([5, 7, 9]);
    expect(em(1)).toEqual([10, 12, 14]);
    expect(em(-3)).toEqual([0, 2, 4]);
    expect(em(7)).toEqual([10, 12, 14]);
  });
});
