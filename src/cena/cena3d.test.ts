import { describe, expect, it, vi } from 'vitest';
import { InstancedMesh, Matrix4, type Scene } from 'three';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { criarCena } from './cena3d';
import { montarRoteiro } from './roteiro';

/** último quadro desenhado: as matrizes dos 417 pontos */
const desenhado = vi.hoisted(() => ({ cena: null as unknown }));

// o jsdom não tem WebGL: só o desenhista é trocado, o resto do Three é o de verdade
vi.mock('three', async (original) => ({
  ...(await original<typeof import('three')>()),
  WebGLRenderer: class {
    setPixelRatio() {}
    setSize() {}
    dispose() {}
    render(cena: unknown) {
      desenhado.cena = cena;
    }
  },
}));

const cenas = montarRoteiro(painel as unknown as Dados);

function posicoes(): number[] {
  let malha: InstancedMesh | undefined;
  (desenhado.cena as Scene).traverse((o) => {
    if (o instanceof InstancedMesh) malha = o;
  });
  const m = new Matrix4();
  return Array.from({ length: 417 }, (_, i) => {
    malha!.getMatrixAt(i, m);
    return m.elements.slice(12, 15).map((v) => Math.round(v * 100) / 100);
  }).flat();
}

const nova = () => criarCena(document.createElement('canvas'), cenas, () => {});

describe('cena 3D', () => {
  it('pausar no meio de uma transição leva os pontos à cena em que os nomes estão', () => {
    const referencia = nova();
    referencia.irPara(3); // parada: desenha direto na cena pedida
    const esperado = posicoes();

    const cena = nova();
    cena.irPara(0); // desenha a nuvem: daqui em diante o quadro lido é o desta cena
    cena.animar(true);
    cena.irPara(3); // animando: os pontos ainda não saíram do lugar
    cena.animar(false);
    expect(posicoes()).toEqual(esperado);
  });
});
