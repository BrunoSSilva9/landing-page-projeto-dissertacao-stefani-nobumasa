import { posicionar } from './formacoes';
import { CAMERA, enquadrar, estaLadoALado, GIRO_TORRES, INCLINACAO, projetar } from './geometria';
import type { Cena } from './roteiro';

export const CORES = { ponto: '#8FE0C2', destaque: '#D58BC4', noite: '#06231B' };

/** Os mesmos pontos do 3D, desenhados em 2D e sem movimento. */
export function desenharParado(ctx: CanvasRenderingContext2D, cena: Cena, largura: number, altura: number): void {
  ctx.clearRect(0, 0, largura, altura);
  const q = enquadrar(largura, altura, estaLadoALado());
  const { grupos, raio: raioPonto, bases } = cena.formacao;
  const pontos = posicionar(cena.formacao, bases.length ? GIRO_TORRES : 0, INCLINACAO);
  const projetados = Array.from(grupos, (grupo, i) => {
    const [x, y, z] = pontos.slice(i * 3, i * 3 + 3);
    return { ...projetar({ x, y, z }, q, largura, altura, 0), z, grupo };
  }).sort((a, b) => a.z - b.z); // os de trás primeiro
  for (const p of projetados) {
    const raio = Math.max(1, p.tamanho * raioPonto);
    // luz no alto à esquerda e borda escura, como no 3D: separa os pontos que se sobrepõem
    const volume = ctx.createRadialGradient(p.x - raio * 0.35, p.y - raio * 0.4, raio * 0.05, p.x, p.y, raio);
    volume.addColorStop(0, '#ffffff');
    volume.addColorStop(0.3, p.grupo === cena.destaque ? CORES.destaque : CORES.ponto);
    volume.addColorStop(1, CORES.noite);
    ctx.fillStyle = volume;
    ctx.globalAlpha = Math.min(1, Math.max(0.55, 1 + p.z / (CAMERA.distancia / 3)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, raio, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
