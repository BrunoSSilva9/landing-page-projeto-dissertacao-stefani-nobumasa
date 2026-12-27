/** Rolagem, enquadramento e perspectiva. A mesma conta vale para o desenho parado e para o 3D. */
export const CAMERA = { distancia: 40, fov: 35 };

/** ângulos fixos das torres, para mostrar o volume (os mesmos no desenho parado e no 3D) */
export const GIRO_TORRES = 0.45;
export const INCLINACAO = 0.12;

export type Quadro = {
  /** deslocamento do centro do desenho, em px */
  dx: number;
  dy: number;
  /** redução ou ampliação da cena para caber na região */
  escala: number;
  pxPorUnidade: number;
};

/** tamanho do mundo que precisa caber na região */
const CENA = { largura: 24, altura: 16 };

/** 0 a centros.length - 1: a cena para, muda no meio do caminho e para de novo. */
export function calcularProgresso(centros: number[], meio: number): number {
  const ultimo = centros.length - 1;
  if (ultimo < 0 || meio <= centros[0]) return 0;
  if (meio >= centros[ultimo]) return Math.max(0, ultimo);
  const i = centros.findIndex((c, k) => meio >= c && meio < centros[k + 1]);
  const fracao = (meio - centros[i]) / (centros[i + 1] - centros[i]);
  return i + Math.min(1, Math.max(0, (fracao - 0.25) / 0.5));
}

/**
 * larguraDaJanela inclui a barra de rolagem, como nas media queries do CSS: é ela que decide se o desenho vai ao lado
 * do texto ou acima dele.
 */
export function enquadrar(largura: number, altura: number, larguraDaJanela = largura): Quadro {
  const pxPorUnidade = altura / (2 * CAMERA.distancia * Math.tan((CAMERA.fov * Math.PI) / 360));
  // Larga: o desenho fica à direita do texto. Estreita: acima dele.
  const larga = larguraDaJanela >= 900;
  const regiao = larga ? { l: 0.5 * largura, a: 0.75 * altura } : { l: 0.92 * largura, a: 0.36 * altura };
  return {
    dx: larga ? 0.22 * largura : 0,
    dy: larga ? 0 : -0.24 * altura,
    escala: Math.min(regiao.l / (CENA.largura * pxPorUnidade), regiao.a / (CENA.altura * pxPorUnidade)),
    pxPorUnidade,
  };
}

export function projetar(
  p: { x: number; y: number; z: number },
  q: Quadro,
  largura: number,
  altura: number,
  giro: number,
): { x: number; y: number; tamanho: number } {
  const x = p.x * q.escala;
  const y = p.y * q.escala;
  const z = p.z * q.escala;
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);
  const perspectiva = CAMERA.distancia / (CAMERA.distancia - (z * cos - x * sen));
  const k = q.pxPorUnidade * perspectiva;
  return {
    x: largura / 2 + q.dx + (x * cos + z * sen) * k,
    y: altura / 2 + q.dy - y * k,
    /** px de uma unidade do mundo naquela profundidade */
    tamanho: q.escala * k,
  };
}
