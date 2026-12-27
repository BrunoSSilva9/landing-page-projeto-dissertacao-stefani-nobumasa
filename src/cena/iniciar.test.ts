import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import painel from '../dados/painel.json';
import type { Dados } from '../dados/tipos';
import { EMPILHADO, LADO_A_LADO } from './geometria';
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
  const raiz = document.querySelector<HTMLElement>('.cena')!;
  medir(raiz, 1000, 700);
  return raiz;
}

/** o jsdom não calcula layout: o tamanho do palco é dado à mão */
function medir(raiz: HTMLElement, largura: number, altura: number) {
  const palco = raiz.querySelector('.cena-palco')!;
  Object.defineProperty(palco, 'clientWidth', { configurable: true, value: largura });
  Object.defineProperty(palco, 'clientHeight', { configurable: true, value: altura });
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
  let ladoALado = true;

  const quadro = () => new Promise((r) => requestAnimationFrame(() => r(null)));
  const pausa = () => document.querySelector<HTMLButtonElement>('button.cena-pausa');
  const esconderAba = (oculta: boolean) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: oculta });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    menosMovimento = false;
    ladoALado = true;
    tresD = falso.cena();
    falso.criar.mockReset().mockReturnValue(tresD);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((tipo: string) =>
      tipo === 'webgl2' ? {} : null) as typeof HTMLCanvasElement.prototype.getContext);
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (consulta) =>
        ({
          matches: consulta === LADO_A_LADO ? ladoALado : consulta === EMPILHADO ? !ladoALado : menosMovimento && consulta.includes('reduced-motion'),
        }) as MediaQueryList,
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

  it('girar o aparelho troca o layout e reposiciona os nomes', async () => {
    // com o jsdom todas as cenas ficam em 0: a última é a escolhida, e ela tem rótulos
    const raiz = montarMarcacao();
    const esquerda = () => raiz.querySelector<HTMLElement>('.cena-rotulos span')!.style.left;
    ladoALado = false;
    medir(raiz, 360, 576);
    await iniciarCena(raiz, dados);
    const emPe = parseFloat(esquerda());
    ladoALado = true;
    medir(raiz, 640, 296);
    window.dispatchEvent(new Event('resize'));
    await quadro();
    expect(tresD.redimensionar).toHaveBeenLastCalledWith(640, 296);
    // deitado, as torres vão para a metade direita
    expect(emPe).toBeLessThan(180);
    expect(parseFloat(esquerda())).toBeGreaterThan(320);
  });

  it('sem medida não desenha nem lança erro; ao ganhar tamanho, desenha os 417 pontos', async () => {
    menosMovimento = true;
    const volume = vi.fn(() => ({ addColorStop: vi.fn() }));
    const contexto = { createRadialGradient: volume, clearRect: vi.fn(), setTransform: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn() };
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation((() => contexto) as never);
    const raiz = montarMarcacao();
    medir(raiz, 0, 0);
    await iniciarCena(raiz, dados);
    expect(volume).not.toHaveBeenCalled();
    medir(raiz, 360, 576);
    window.dispatchEvent(new Event('resize'));
    await quadro();
    expect(volume).toHaveBeenCalledTimes(417);
  });

  it('o botão de pausa informa o estado para o ícone', async () => {
    await iniciarCena(montarMarcacao(), dados);
    expect(pausa()!.getAttribute('data-pausado')).toBe('false');
    expect(pausa()!.querySelector('span')!.textContent).toBe('Pausar animação');
    pausa()!.click();
    expect(pausa()!.getAttribute('data-pausado')).toBe('true');
    expect(pausa()!.querySelector('span')!.textContent).toBe('Retomar animação');
  });
});
