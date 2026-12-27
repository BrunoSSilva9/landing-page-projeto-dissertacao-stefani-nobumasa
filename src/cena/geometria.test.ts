import { describe, expect, it } from 'vitest';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { posicionar } from './formacoes';
import { calcularProgresso, enquadrar, GIRO_TORRES, INCLINACAO, projetar } from './geometria';
import { montarRoteiro } from './roteiro';

describe('calcularProgresso', () => {
  it('para nas cenas e anda entre elas', () => {
    const c = [500, 1500, 2500];
    expect(calcularProgresso(c, 0)).toBe(0);
    expect(calcularProgresso(c, 700)).toBe(0);
    expect(calcularProgresso(c, 1000)).toBeCloseTo(0.5);
    expect(calcularProgresso(c, 1300)).toBe(1);
    expect(calcularProgresso(c, 2000)).toBeCloseTo(1.5);
    expect(calcularProgresso(c, 9999)).toBe(2);
  });

  it('sem cenas, fica em zero', () => {
    expect(calcularProgresso([], 100)).toBe(0);
  });
});

describe('projetar', () => {
  it('a origem cai no centro deslocado', () => {
    const q = enquadrar(1440, 900);
    const p = projetar({ x: 0, y: 0, z: 0 }, q, 1440, 900, 0);
    expect(p.x).toBeCloseTo(720 + 0.22 * 1440);
    expect(p.y).toBeCloseTo(450);
  });

  it('no celular, o desenho sobe e fica centrado', () => {
    const p = projetar({ x: 0, y: 0, z: 0 }, enquadrar(360, 640), 360, 640, 0);
    expect(p.x).toBeCloseTo(180);
    expect(p.y).toBeCloseTo(320 - 0.24 * 640);
  });

  it('para cima no mundo é para cima na tela', () => {
    const q = enquadrar(800, 600);
    expect(projetar({ x: 0, y: 5, z: 0 }, q, 800, 600, 0).y).toBeLessThan(projetar({ x: 0, y: 0, z: 0 }, q, 800, 600, 0).y);
  });

  const cenas = montarRoteiro(painel as unknown as Dados).filter((c) => ['curso', 'renda', 'pnaes'].includes(c.id));
  it.each([[360, 640], [640, 360], [768, 1024], [1440, 900]])('todas as torres cabem em %i×%i', (l, a) => {
    const q = enquadrar(l, a);
    for (const { formacao: f } of cenas) {
      for (let i = 0; i < 417; i++) {
        const [x, y, z] = posicionar(f, GIRO_TORRES, INCLINACAO).slice(i * 3, i * 3 + 3);
        const p = projetar({ x, y, z }, q, l, a, 0);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(l);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(a);
      }
    }
  });
});
