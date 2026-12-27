import { describe, expect, it } from 'vitest';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { posicionar } from './formacoes';
import { calcularProgresso, centroDaCena, enquadrar, GIRO_TORRES, INCLINACAO, projetar } from './geometria';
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
    const q = enquadrar(1440, 900, true);
    const p = projetar({ x: 0, y: 0, z: 0 }, q, 1440, 900, 0);
    expect(p.x).toBeCloseTo(720 + 0.22 * 1440);
    expect(p.y).toBeCloseTo(450);
  });

  it('no celular, o desenho sobe e fica centrado', () => {
    const p = projetar({ x: 0, y: 0, z: 0 }, enquadrar(360, 640, false), 360, 640, 0);
    expect(p.x).toBeCloseTo(180);
    expect(p.y).toBeCloseTo(320 - 0.24 * 640);
  });

  it('para cima no mundo é para cima na tela', () => {
    const q = enquadrar(800, 600, false);
    expect(projetar({ x: 0, y: 5, z: 0 }, q, 800, 600, 0).y).toBeLessThan(projetar({ x: 0, y: 0, z: 0 }, q, 800, 600, 0).y);
  });

  const cenas = montarRoteiro(painel as unknown as Dados).filter((c) => ['curso', 'renda', 'pnaes'].includes(c.id));
  it.each([[360, 640, false], [640, 360, true], [768, 1024, false], [1440, 900, true]])('todas as torres cabem em %i×%i', (l, a, lado) => {
    const q = enquadrar(l, a, lado);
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

/** distância do topo do palco até o fim do nome e do total sob uma torre */
const fimDoNome = (p: { y: number; tamanho: number }) => p.y + p.tamanho * 1.4 + 39;
const comTorres = montarRoteiro(painel as unknown as Dados).filter((c) => c.formacao.bases.length);

describe('lado a lado: computador, celular deitado e zoom de 200%', () => {
  it.each([[640, 296], [720, 386], [844, 326], [900, 636], [1440, 836]])(
    'em %i×%i as torres ficam fora do texto e os nomes dentro do palco',
    (l, a) => {
      const fimDoTexto = Math.max(24, (l - 1180) / 2 + 24) + Math.min(480, 0.42 * l); // a mesma regra do CSS
      const q = enquadrar(l, a, true);
      for (const { formacao: f } of comTorres) {
        const pontos = posicionar(f, GIRO_TORRES, INCLINACAO);
        for (let i = 0; i < 417; i++) {
          const [x, y, z] = pontos.slice(i * 3, i * 3 + 3);
          const p = projetar({ x, y, z }, q, l, a, 0);
          expect(p.x - p.tamanho * f.raio).toBeGreaterThan(fimDoTexto);
        }
        for (const base of f.bases) expect(fimDoNome(projetar({ ...base, z: 0 }, q, l, a, 0))).toBeLessThanOrEqual(a);
      }
    },
  );
});

describe('empilhado: celular em pé', () => {
  it.each([[320, 396], [360, 426], [390, 600], [320, 504], [360, 576], [390, 780], [430, 868], [768, 960]])(
    'em %i×%i os nomes terminam antes do texto',
    (l, a) => {
      // o texto começa em 50svh; a sombra dele sobe 14 px
      const inicioDoTexto = 0.5 * (a + 64) - 14;
      const q = enquadrar(l, a, false);
      for (const { formacao: f } of comTorres) {
        for (const base of f.bases) {
          expect(fimDoNome(projetar({ ...base, z: 0 }, q, l, a, 0))).toBeLessThanOrEqual(inicioDoTexto);
        }
      }
    },
  );
});

describe('nomes das faixas de renda', () => {
  it('em 320 px há largura entre as torres para "1.621–3.300" sem encostar no vizinho', () => {
    const { bases } = comTorres.find((c) => c.id === 'renda')!.formacao;
    const q = enquadrar(320, 504, false);
    const [a, b] = bases.map((base) => projetar({ ...base, z: 0 }, q, 320, 504, 0).x);
    expect(b - a).toBeGreaterThanOrEqual(74); // o nome mede 68 px em 12 px
  });
});

describe('centroDaCena', () => {
  it('cena mais alta que o palco se forma quando o começo dela encosta no topo', () => {
    expect(centroDaCena(1000, 600, 500)).toBe(1250);
    expect(centroDaCena(1000, 400, 500)).toBe(1200);
  });
});
