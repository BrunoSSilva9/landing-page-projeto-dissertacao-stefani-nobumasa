const MAXIMO = 8;
const limitar = (v: number) => Math.min(MAXIMO, Math.max(-MAXIMO, v));

/** Graus de inclinação a partir da posição do ponteiro dentro do cartão. */
export function calcularInclinacao(x: number, y: number, largura: number, altura: number): { rx: number; ry: number } {
  if (!largura || !altura) return { rx: 0, ry: 0 };
  return { rx: limitar((0.5 - y / altura) * 2 * MAXIMO), ry: limitar((x / largura - 0.5) * 2 * MAXIMO) };
}

/** Só com mouse e para quem não pediu menos movimento; no toque os cartões ficam parados. */
export function ligarInclinacao(cartoes: Iterable<HTMLElement>): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const cartao of cartoes) {
    cartao.addEventListener('pointermove', (ev) => {
      const r = cartao.getBoundingClientRect();
      const { rx, ry } = calcularInclinacao(ev.clientX - r.left, ev.clientY - r.top, r.width, r.height);
      cartao.style.setProperty('--rx', `${rx}deg`);
      cartao.style.setProperty('--ry', `${ry}deg`);
    });
    cartao.addEventListener('pointerleave', () => {
      cartao.style.removeProperty('--rx');
      cartao.style.removeProperty('--ry');
    });
  }
}
