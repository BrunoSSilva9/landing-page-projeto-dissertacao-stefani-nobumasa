import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';

/** A landing como documento, para conferir estrutura e textos sem abrir o navegador. */
export function lerLanding(): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('hero', () => {
  it('diz que a página é um painel de consulta', () => {
    const hero = lerLanding().querySelector('header.hero')!;
    const objetivo = hero.querySelector('p.objetivo')!;
    expect(objetivo.textContent).toBe(
      'Painel de consulta dos dados da dissertação: as respostas dos estudantes sobre permanência e PNAES, com filtros por curso, turno, renda e PNAES.',
    );
    expect(objetivo.previousElementSibling!.classList.contains('autora')).toBe(true);
    const semFoto = hero.cloneNode(true) as Element;
    semFoto.querySelector('figure')!.remove();
    expect(semFoto.textContent).not.toMatch(/\d/);
  });
});
