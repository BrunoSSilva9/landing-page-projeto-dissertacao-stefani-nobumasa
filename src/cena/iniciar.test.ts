import { describe, expect, it, vi } from 'vitest';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { escolherModo, iniciarCena } from './iniciar';

const dados = painel as unknown as Dados;

export function montarMarcacao(): HTMLElement {
  document.body.innerHTML = `<div class="cena">
    <div class="cena-palco"><canvas class="cena-2d"></canvas><div class="cena-rotulos"></div></div>
    <header data-cena="abertura"></header>
    ${['todos', 'curso', 'renda', 'pnaes'].map((c) => `<section data-cena="${c}"></section>`).join('')}
  </div>`;
  return document.querySelector<HTMLElement>('.cena')!;
}

describe('escolherModo', () => {
  it('só usa 3D quando nada impede', () => {
    const ok = { menosMovimento: false, economia: false, webgl: true };
    expect(escolherModo(ok)).toBe('3d');
    expect(escolherModo({ ...ok, menosMovimento: true })).toBe('parado');
    expect(escolherModo({ ...ok, economia: true })).toBe('parado');
    expect(escolherModo({ ...ok, webgl: false })).toBe('parado');
  });
});

describe('iniciarCena', () => {
  it('canvas sem contexto 2D não lança erro', async () => {
    const espia = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(iniciarCena(montarMarcacao(), dados)).resolves.not.toThrow();
    espia.mockRestore();
  });

  it('marcação incompleta não lança erro', async () => {
    const vazia = document.createElement('div');
    await expect(iniciarCena(vazia, dados)).resolves.toBeUndefined();
  });
});
