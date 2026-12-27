import { posicionar } from './formacoes';
import { CAMERA, enquadrar, GIRO_TORRES, INCLINACAO, projetar } from './geometria';
import type { Cena } from './roteiro';

export const CORES = { ponto: '#8FE0C2', destaque: '#D58BC4', noite: '#06231B' };

/** Os mesmos pontos do 3D, desenhados em 2D e sem movimento. */
export function desenharParado(ctx: CanvasRenderingContext2D, cena: Cena, largura: number, altura: number): void {
  ctx.clearRect(0, 0, largura, altura);
  const q = enquadrar(largura, altura);
  const { grupos, raio: raioPonto, bases } = cena.formacao;
  const pontos = posicionar(cena.formacao, bases.length ? GIRO_TORRES : 0, INCLINACAO);
  const projetados = Array.from(grupos, (grupo, i) => {
    const [x, y, z] = pontos.slice(i * 3, i * 3 + 3);
    return { ...projetar({ x, y, z }, q, largura, altura, 0), z, grupo };
  }).sort((a, b) => a.z - b.z); // os de trás primeiro
  ctx.strokeStyle = CORES.noite; // separa os pontos que ficam um na frente do outro
  for (const p of projetados) {
    ctx.beginPath();
    ctx.fillStyle = p.grupo === cena.destaque ? CORES.destaque : CORES.ponto;
    ctx.globalAlpha = Math.min(1, Math.max(0.35, 1 + p.z / (CAMERA.distancia / 3)));
    const raio = Math.max(1, p.tamanho * raioPonto);
    ctx.arc(p.x, p.y, raio, 0, 2 * Math.PI);
    ctx.lineWidth = raio * 0.3;
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
