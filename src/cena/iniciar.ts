import type { Dados } from '../dados/tipos';
import type { Cena3d } from './cena3d';
import { calcularProgresso, centroDaCena, enquadrar, estaLadoALado, projetar } from './geometria';
import { desenharParado } from './parado';
import { montarRoteiro, type Cena } from './roteiro';

export type Modo = 'parado' | '3d';

export function escolherModo(a: { menosMovimento: boolean; economia: boolean; webgl: boolean }): Modo {
  return !a.menosMovimento && !a.economia && a.webgl ? '3d' : 'parado';
}

/** Nome e total sob cada torre, posicionados pela mesma conta que desenha os pontos. */
function rotular(alvo: HTMLElement, cena: Cena, largura: number, altura: number): void {
  const q = enquadrar(largura, altura, estaLadoALado());
  const { bases } = cena.formacao;
  const posicoes = bases.map((b) => projetar({ ...b, z: 0 }, q, largura, altura, 0));
  const vao = posicoes.length > 1 ? posicoes[1].x - posicoes[0].x : 200;
  alvo.replaceChildren(
    ...posicoes.map((p, i) => {
      const span = document.createElement('span');
      span.style.left = `${p.x}px`;
      span.style.top = `${p.y + p.tamanho * 1.4}px`; // abaixo do canto da frente da torre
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

function temWebgl(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

function modoDoAparelho(): Modo {
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return escolherModo({
    menosMovimento: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    economia: !!rede?.saveData,
    webgl: temWebgl(),
  });
}

/** O 3D é pesado: só é baixado depois que o resto da página carregou. */
const paginaCarregada = () =>
  document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise<void>((pronto) => window.addEventListener('load', () => pronto(), { once: true }));

export async function iniciarCena(raiz: HTMLElement, dados: Dados): Promise<void> {
  const palco = raiz.querySelector<HTMLElement>('.cena-palco');
  const canvas = palco?.querySelector<HTMLCanvasElement>('canvas.cena-2d');
  const rotulos = palco?.querySelector<HTMLElement>('.cena-rotulos');
  const passos = [...raiz.querySelectorAll<HTMLElement>('[data-cena]')];
  if (!palco || !canvas || !rotulos || passos.length === 0) return;

  const cenas = montarRoteiro(dados);
  const ctx = canvas.getContext('2d');
  let tresD: Cena3d | null = null;
  let medida = '';
  let rotulada = '';
  let agendado = false;

  const progresso = () =>
    calcularProgresso(
      passos.map((p) => {
        const r = p.getBoundingClientRect();
        return centroDaCena(r.top + window.scrollY, r.height, palco.clientHeight);
      }),
      window.scrollY + window.innerHeight / 2,
    );

  const desenhar = () => {
    agendado = false;
    const p = progresso();
    const i = Math.round(p);
    const largura = palco.clientWidth;
    const altura = palco.clientHeight;
    if (!largura || !altura) return; // sem medida não há o que desenhar
    if (tresD) {
      if (`${largura} ${altura}` !== medida) tresD.redimensionar(largura, altura);
      tresD.irPara(p);
    }
    medida = `${largura} ${altura}`;
    // no meio de uma transição os nomes somem: os pontos ainda não chegaram
    rotulos.style.opacity = tresD ? String(Math.max(0, 1 - 3 * Math.abs(p - i))) : '1';

    const chave = `${i} ${medida} ${tresD ? '3d' : 'parado'}`;
    if (chave === rotulada) return;
    rotulada = chave;
    if (!tresD && ctx) {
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

  if (modoDoAparelho() === 'parado') return;
  await paginaCarregada();

  const tela = document.createElement('canvas');
  tela.className = 'cena-3d';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'cena-pausa';
  // no celular o texto fica só para o leitor de tela, e o CSS desenha o ícone a partir de data-pausado
  const nome = document.createElement('span');
  nome.textContent = 'Pausar animação';
  botao.append(nome);
  botao.dataset.pausado = 'false';
  let pausado = false;
  let naTela = true;

  const voltarAoParado = () => {
    tresD?.destruir();
    tresD = null;
    tela.remove();
    botao.remove();
    raiz.classList.remove('com-3d');
    medida = rotulada = '';
    desenhar();
  };
  const animar = () => tresD?.animar(!pausado && naTela && !document.hidden);

  try {
    const { criarCena } = await import('./cena3d');
    canvas.after(tela);
    tresD = criarCena(tela, cenas, () => {
      if (tresD) voltarAoParado();
    });
    medida = '';
    desenhar(); // primeiro quadro antes de mostrar
  } catch {
    voltarAoParado();
    return;
  }

  raiz.classList.add('com-3d');
  raiz.prepend(botao); // no começo da cena: quem usa teclado o alcança antes dos textos
  botao.addEventListener('click', () => {
    pausado = !pausado;
    nome.textContent = pausado ? 'Retomar animação' : 'Pausar animação';
    botao.dataset.pausado = String(pausado);
    animar();
  });
  document.addEventListener('visibilitychange', animar);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entradas) => {
      naTela = entradas.some((e) => e.isIntersecting);
      botao.hidden = !naTela;
      animar();
    }).observe(raiz);
  }
  window.addEventListener(
    'pointermove',
    (ev) => tresD?.apontar((2 * ev.clientX) / window.innerWidth - 1, (2 * ev.clientY) / window.innerHeight - 1),
    { passive: true },
  );
  animar();
}
