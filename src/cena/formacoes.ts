/** Posições dos 417 pontos. Geometria pura: não sabe nada de tela nem de Three.js. */
export type Formacao = {
  /** x, y, z de cada ponto */
  pontos: Float32Array;
  /** grupo (torre) de cada ponto */
  grupos: Uint8Array;
  /** centro da base de cada torre; a nuvem não tem */
  bases: { x: number; y: number }[];
  /** raio de cada ponto: nas torres eles quase se tocam, para o bloco se ler como um só */
  raio: number;
};

export const RAIO_NUVEM = 8;
/** vão entre duas torres */
const VAO = 2.5;

/** Sorteio com semente (mulberry32): a mesma semente dá sempre a mesma página. */
export function sorteio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function nuvem(total: number, semente: number): Formacao {
  const r = sorteio(semente);
  const pontos = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) {
    const raio = RAIO_NUVEM * Math.cbrt(r()); // raiz cúbica: densidade uniforme no volume
    const cos = 2 * r() - 1;
    const sen = Math.sqrt(1 - cos * cos);
    const ang = 2 * Math.PI * r();
    pontos.set([raio * sen * Math.cos(ang), raio * cos, raio * sen * Math.sin(ang)], i * 3);
  }
  return { pontos, grupos: new Uint8Array(total), bases: [], raio: 0.34 };
}

export function torres(contagens: number[], lado: number, semente: number, vao = VAO): Formacao {
  const total = contagens.reduce((a, b) => a + b, 0);
  const porCamada = lado * lado;
  const largura = contagens.length * (lado - 1) + (contagens.length - 1) * vao;
  const altura = Math.ceil(Math.max(...contagens) / porCamada) - 1;

  // Quem ocupa cada vaga é sorteado (Fisher-Yates): um ponto não "leva" a pessoa de uma cena para outra.
  const r = sorteio(semente);
  const ordem = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }

  const pontos = new Float32Array(total * 3);
  const grupos = new Uint8Array(total);
  const bases: Formacao['bases'] = [];
  let vaga = 0;
  contagens.forEach((quantos, g) => {
    const x0 = g * (lado - 1 + vao) - largura / 2;
    bases.push({ x: x0 + (lado - 1) / 2, y: -altura / 2 });
    for (let k = 0; k < quantos; k++) {
      const i = ordem[vaga++];
      pontos.set(
        [
          x0 + (k % lado),
          Math.floor(k / porCamada) - altura / 2,
          (Math.floor(k / lado) % lado) - (lado - 1) / 2,
        ],
        i * 3,
      );
      grupos[i] = g;
    }
  });
  return { pontos, grupos, bases, raio: 0.46 };
}

/**
 * Pontos como são vistos: a nuvem gira em torno do centro; cada torre gira e se inclina em torno da própria base,
 * o que mostra o volume sem tirar a torre de cima do seu nome.
 */
export function posicionar(f: Formacao, giro: number, inclinacao: number, saida: Float32Array = new Float32Array(f.pontos.length)): Float32Array {
  const [cg, sg, ci, si] = [Math.cos(giro), Math.sin(giro), Math.cos(inclinacao), Math.sin(inclinacao)];
  const nuvemSolta = f.bases.length === 0;
  for (let k = 0; k < f.grupos.length; k++) {
    const j = k * 3;
    const base = nuvemSolta ? { x: 0, y: 0 } : f.bases[f.grupos[k]];
    const x = f.pontos[j] - base.x;
    const y = f.pontos[j + 1] - base.y;
    const z = f.pontos[j + 2];
    const zGirado = z * cg - x * sg;
    saida[j] = base.x + x * cg + z * sg;
    saida[j + 1] = base.y + (nuvemSolta ? y : y * ci - zGirado * si);
    saida[j + 2] = nuvemSolta ? zGirado : y * si + zGirado * ci;
  }
  return saida;
}

export function interpolar(a: Float32Array, b: Float32Array, t: number, saida: Float32Array): void {
  const f = Math.min(1, Math.max(0, t));
  for (let i = 0; i < saida.length; i++) saida[i] = a[i] + (b[i] - a[i]) * f;
}
