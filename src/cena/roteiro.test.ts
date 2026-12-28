import { describe, expect, it } from 'vitest';
import { LIMITE_PEQUENO } from '../dados/agregacao';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { montarRoteiro } from './roteiro';

const cenas = montarRoteiro(painel as unknown as Dados);

describe('roteiro', () => {
  it('valores e destaques das cinco cenas', () => {
    expect(cenas.map((c) => [c.id, c.valores, c.destaque])).toEqual([
      ['abertura', [417], null],
      ['todos', [417], null],
      ['curso', [95, 88, 85, 78, 71], null],
      ['renda', [212, 139, 66], 0],
      ['pnaes', [132, 285], 0],
    ]);
  });

  it('cada cena tem 417 pontos, e os grupos batem com os valores', () => {
    for (const c of cenas) {
      expect(c.formacao.grupos).toHaveLength(417);
      expect(c.valores.map((_, g) => c.formacao.grupos.filter((x) => x === g).length)).toEqual(c.valores);
    }
  });

  it('nenhum grupo tem menos de 10 pessoas', () => {
    for (const c of cenas) for (const v of c.valores) expect(v).toBeGreaterThanOrEqual(LIMITE_PEQUENO);
  });

  it('nomes curtos dos cursos, para não se encavalarem no celular', () => {
    expect(cenas[2].rotulos).toEqual(['Adm.', 'Biol.', 'Contáb.', 'Letras', 'Agríc.']);
  });

  it('um rótulo por torre; a abertura não tem rótulo', () => {
    for (const c of cenas) expect(c.rotulos).toHaveLength(c.formacao.bases.length);
    expect(cenas[0].rotulos).toEqual([]);
  });
});
