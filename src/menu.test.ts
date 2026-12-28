import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ligarMenu } from './menu';

let nav: HTMLElement;
let botao: HTMLButtonElement;

const clicar = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
// pointerdown, e não click: no Safari do iPhone, o clique em área sem ação não chega ao documento
const tocar = (el: Element) => el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
const aberto = () => botao.getAttribute('aria-expanded') === 'true' && nav.classList.contains('aberto');
const fechado = () => botao.getAttribute('aria-expanded') === 'false' && !nav.classList.contains('aberto');

beforeEach(() => {
  document.body.innerHTML = `
    <nav>
      <a class="marca" href="#topo">Marca</a>
      <button type="button" class="nav-menu" aria-expanded="false" aria-controls="nav-lista">Menu</button>
      <ul id="nav-lista"><li><a href="#painel">Painel</a></li><li><a href="#metodo">Método</a></li></ul>
    </nav>
    <p id="fora">texto</p>`;
  nav = document.querySelector('nav')!;
  botao = nav.querySelector('button')!;
  ligarMenu(nav);
});
afterEach(() => { document.body.innerHTML = ''; });

describe('menu do celular', () => {
  it('o botão abre e fecha', () => {
    clicar(botao);
    expect(aberto()).toBe(true);
    clicar(botao);
    expect(fechado()).toBe(true);
  });

  it('escolher um link fecha', () => {
    clicar(botao);
    clicar(nav.querySelector('#nav-lista a')!);
    expect(fechado()).toBe(true);
  });

  it('Esc fecha e devolve o foco ao botão', () => {
    clicar(botao);
    (nav.querySelector('#nav-lista a') as HTMLElement).focus();
    esc();
    expect(fechado()).toBe(true);
    expect(document.activeElement).toBe(botao);
  });

  it('Esc com o menu fechado não mexe no foco', () => {
    const marca = nav.querySelector<HTMLElement>('.marca')!;
    marca.focus();
    esc();
    expect(document.activeElement).toBe(marca);
  });

  it('toque fora fecha; toque dentro da lista, não', () => {
    clicar(botao);
    tocar(nav.querySelector('#nav-lista li')!);
    expect(aberto()).toBe(true);
    tocar(document.getElementById('fora')!);
    expect(fechado()).toBe(true);
  });

  it('nav sem botão não lança erro', () => {
    expect(() => ligarMenu(document.createElement('nav'))).not.toThrow();
  });
});
