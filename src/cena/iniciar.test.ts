import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { escolherModo, iniciarCena } from './iniciar';

const dados = painel as unknown as Dados;

const falso = vi.hoisted(() => ({
  criar: vi.fn(),
  cena: () => ({ irPara: vi.fn(), apontar: vi.fn(), redimensionar: vi.fn(), animar: vi.fn(), destruir: vi.fn() }),
}));
vi.mock('./cena3d', () => ({ criarCena: falso.criar }));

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

describe('cena em 3D', () => {
  let tresD: ReturnType<typeof falso.cena>;
  let naTela: (visivel: boolean) => void;
  let menosMovimento = false;

  const quadro = () => new Promise((r) => requestAnimationFrame(() => r(null)));
  const pausa = () => document.querySelector<HTMLButtonElement>('button.cena-pausa');
  const esconderAba = (oculta: boolean) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: oculta });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    menosMovimento = false;
    tresD = falso.cena();
    falso.criar.mockReset().mockReturnValue(tresD);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((tipo: string) =>
      tipo === 'webgl2' ? {} : null) as typeof HTMLCanvasElement.prototype.getContext);
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (consulta) => ({ matches: menosMovimento && consulta.includes('reduced-motion') }) as MediaQueryList,
    );
    vi.stubGlobal('IntersectionObserver', class {
      constructor(aviso: (e: { isIntersecting: boolean }[]) => void) {
        naTela = (visivel) => aviso([{ isIntersecting: visivel }]);
      }
      observe() {}
      disconnect() {}
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    esconderAba(false);
  });

  it('monta o 3D e começa a animar', async () => {
    await iniciarCena(montarMarcacao(), dados);
    expect(falso.criar).toHaveBeenCalledTimes(1);
    expect(tresD.irPara).toHaveBeenCalled();
    expect(tresD.animar).toHaveBeenLastCalledWith(true);
    expect(document.querySelector('.cena')!.classList.contains('com-3d')).toBe(true);
  });

  it('falha ao montar o 3D: a versão parada continua e nenhum erro escapa', async () => {
    falso.criar.mockImplementation(() => { throw new Error('sem GPU'); });
    await expect(iniciarCena(montarMarcacao(), dados)).resolves.toBeUndefined();
    expect(document.querySelector('.cena')!.classList.contains('com-3d')).toBe(false);
    expect(document.querySelector('canvas.cena-3d')).toBeNull();
    expect(pausa()).toBeNull();
  });

  it('aoFalhar: destrói uma vez e volta ao desenho parado', async () => {
    await iniciarCena(montarMarcacao(), dados);
    const aoFalhar = falso.criar.mock.calls[0][2] as () => void;
    aoFalhar();
    aoFalhar();
    expect(tresD.destruir).toHaveBeenCalledTimes(1);
    expect(document.querySelector('canvas.cena-3d')).toBeNull();
    expect(document.querySelector('.cena')!.classList.contains('com-3d')).toBe(false);
    expect(pausa()).toBeNull();
  });

  it('movimento reduzido: o 3D nunca é criado', async () => {
    menosMovimento = true;
    await iniciarCena(montarMarcacao(), dados);
    expect(falso.criar).not.toHaveBeenCalled();
    expect(pausa()).toBeNull();
  });

  it('o botão pausa e retoma a animação', async () => {
    await iniciarCena(montarMarcacao(), dados);
    expect(pausa()!.textContent).toBe('Pausar animação');
    pausa()!.click();
    expect(tresD.animar).toHaveBeenLastCalledWith(false);
    expect(pausa()!.textContent).toBe('Retomar animação');
    pausa()!.click();
    expect(tresD.animar).toHaveBeenLastCalledWith(true);
  });

  it('para fora da tela e em aba oculta, sem desfazer a pausa da pessoa', async () => {
    await iniciarCena(montarMarcacao(), dados);
    naTela(false);
    expect(tresD.animar).toHaveBeenLastCalledWith(false);
    naTela(true);
    expect(tresD.animar).toHaveBeenLastCalledWith(true);
    esconderAba(true);
    expect(tresD.animar).toHaveBeenLastCalledWith(false);
    esconderAba(false);
    expect(tresD.animar).toHaveBeenLastCalledWith(true);
    pausa()!.click();
    naTela(false);
    naTela(true);
    expect(tresD.animar).toHaveBeenLastCalledWith(false);
  });

  it('redimensionar repassa a nova medida e reposiciona os rótulos', async () => {
    const raiz = montarMarcacao();
    const palco = raiz.querySelector<HTMLElement>('.cena-palco')!;
    const medir = (l: number, a: number) => {
      Object.defineProperty(palco, 'clientWidth', { configurable: true, value: l });
      Object.defineProperty(palco, 'clientHeight', { configurable: true, value: a });
    };
    // com o jsdom todas as cenas ficam em 0: a última é a escolhida, e ela tem rótulos
    medir(1000, 700);
    await iniciarCena(raiz, dados);
    const antes = raiz.querySelector<HTMLElement>('.cena-rotulos span')!.style.left;
    medir(360, 640);
    window.dispatchEvent(new Event('resize'));
    await quadro();
    expect(tresD.redimensionar).toHaveBeenLastCalledWith(360, 640);
    expect(raiz.querySelector<HTMLElement>('.cena-rotulos span')!.style.left).not.toBe(antes);
  });
});
