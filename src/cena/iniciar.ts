import type { Dados } from '../dados/tipos';
import { calcularProgresso, enquadrar, projetar } from './geometria';
import { desenharParado } from './parado';
import { montarRoteiro, type Cena } from './roteiro';

export type Modo = 'parado' | '3d';

export function escolherModo(a: { menosMovimento: boolean; economia: boolean; webgl: boolean }): Modo {
  return !a.menosMovimento && !a.economia && a.webgl ? '3d' : 'parado';
}

/** Nome e total sob cada torre, posicionados pela mesma conta que desenha os pontos. */
function rotular(alvo: HTMLElement, cena: Cena, largura: number, altura: number): void {
  const q = enquadrar(largura, altura);
  const { bases } = cena.formacao;
  const posicoes = bases.map((b) => projetar({ ...b, z: 0 }, q, largura, altura, 0));
  const vao = posicoes.length > 1 ? posicoes[1].x - posicoes[0].x : 200;
  alvo.replaceChildren(
    ...posicoes.map((p, i) => {
      const span = document.createElement('span');
      span.style.left = `${p.x}px`;
      span.style.top = `${p.y + p.tamanho}px`;
      span.style.width = `${vao}px`;
      span.textContent = cena.rotulos[i];
      if (cena.valores.length > 1) {
        const total = document.createElement('b');
        total.textContent = String(cena.valores[i]);
        span.append(total);
      }
      return span;
    }),
  );
}

export async function iniciarCena(raiz: HTMLElement, dados: Dados): Promise<void> {
  const palco = raiz.querySelector<HTMLElement>('.cena-palco');
  const canvas = palco?.querySelector<HTMLCanvasElement>('canvas.cena-2d');
  const rotulos = palco?.querySelector<HTMLElement>('.cena-rotulos');
  const passos = [...raiz.querySelectorAll<HTMLElement>('[data-cena]')];
  if (!palco || !canvas || !rotulos || passos.length === 0) return;

  const cenas = montarRoteiro(dados);
  const ctx = canvas.getContext('2d');
  let desenhada = '';
  let agendado = false;

  const progresso = () =>
    calcularProgresso(
      passos.map((p) => {
        const r = p.getBoundingClientRect();
        return r.top + window.scrollY + r.height / 2;
      }),
      window.scrollY + window.innerHeight / 2,
    );

  const desenhar = () => {
    agendado = false;
    const i = Math.round(progresso());
    const largura = palco.clientWidth;
    const altura = palco.clientHeight;
    const chave = `${i} ${largura} ${altura}`;
    if (chave === desenhada) return;
    desenhada = chave;
    if (ctx) {
      const densidade = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = largura * densidade;
      canvas.height = altura * densidade;
      ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
      desenharParado(ctx, cenas[i], largura, altura);
    }
    rotular(rotulos, cenas[i], largura, altura);
  };

  const agendar = () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(desenhar);
  };

  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  desenhar();
}
