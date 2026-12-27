import {
  Color, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedMesh, Matrix4,
  MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry, WebGLRenderer,
} from 'three';
import { posicionar, sorteio } from './formacoes';
import { CAMERA, enquadrar, estaLadoALado, GIRO_TORRES, INCLINACAO } from './geometria';
import { CORES } from './parado';
import type { Cena } from './roteiro';

export type Cena3d = {
  irPara(progresso: number): void;
  /** posição do mouse, de -1 a 1 */
  apontar(x: number, y: number): void;
  redimensionar(largura: number, altura: number): void;
  animar(ligado: boolean): void;
  destruir(): void;
};

/** fração do caminho em que o último ponto ainda está esperando para partir */
const ATRASO = 0.35;
/** média, em ms por quadro, acima da qual o aparelho é considerado lento demais */
const LIMITE_QUADRO = 40;
const AMOSTRA = 60;

const limitar = (v: number) => Math.min(1, Math.max(0, v));
const suave = (t: number) => t * t * (3 - 2 * t);

export function criarCena(canvas: HTMLCanvasElement, cenas: Cena[], aoFalhar: () => void): Cena3d {
  const total = cenas[0].formacao.grupos.length;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const cena = new Scene();
  cena.fog = new Fog(CORES.noite, CAMERA.distancia - 4, CAMERA.distancia + 22);
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 1, 200);
  camera.position.z = CAMERA.distancia;

  const geometria = new SphereGeometry(1, 20, 14);
  const material = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.15, emissive: '#0c2a20' });
  const malha = new InstancedMesh(geometria, material, total);
  malha.instanceMatrix.setUsage(DynamicDrawUsage);
  malha.frustumCulled = false;

  const grupo = new Group();
  grupo.add(malha);
  const sol = new DirectionalLight('#ffffff', 2.2);
  sol.position.set(-14, 20, 22);
  cena.add(grupo, sol, new HemisphereLight('#dffff2', '#06231b', 1.3));

  const r = sorteio(97);
  const atrasos = Float32Array.from({ length: total }, () => r() * ATRASO);
  const cores = cenas.map((c) =>
    Array.from(c.formacao.grupos, (g) => new Color(g === c.destaque ? CORES.destaque : CORES.ponto)),
  );
  const matriz = new Matrix4();
  const cor = new Color();
  const vistaDe = new Float32Array(total * 3);
  const vistaPara = new Float32Array(total * 3);
  // a nuvem (sem bases) gira sozinha; as torres só respondem ao mouse
  const ver = (c: Cena, saida: Float32Array) =>
    c.formacao.bases.length
      ? posicionar(c.formacao, GIRO_TORRES + mouseX * 0.18, INCLINACAO - mouseY * 0.06, saida)
      : posicionar(c.formacao, giroNuvem + mouseX * 0.12, 0, saida);

  let alvo = 0;
  let atual = 0;
  let mouseX = 0;
  let mouseY = 0;
  let giroNuvem = 0;
  let animando = false;
  let pedido = 0;
  let anterior = 0;
  let somaQuadros = 0;
  let quadros = 0;

  const desenhar = () => {
    const i = Math.min(Math.floor(atual), cenas.length - 2);
    const fracao = atual - i;
    const de = ver(cenas[i], vistaDe);
    const para = ver(cenas[i + 1], vistaPara);
    const raioDe = cenas[i].formacao.raio;
    const raioPara = cenas[i + 1].formacao.raio;
    for (let k = 0; k < total; k++) {
      const t = suave(limitar(fracao * (1 + ATRASO) - atrasos[k]));
      const j = k * 3;
      const raio = raioDe + (raioPara - raioDe) * t;
      matriz.makeScale(raio, raio, raio).setPosition(
        de[j] + (para[j] - de[j]) * t,
        de[j + 1] + (para[j + 1] - de[j + 1]) * t,
        de[j + 2] + (para[j + 2] - de[j + 2]) * t,
      );
      malha.setMatrixAt(k, matriz);
      malha.setColorAt(k, cor.copy(cores[i][k]).lerp(cores[i + 1][k], t));
    }
    malha.instanceMatrix.needsUpdate = true;
    if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
    renderer.render(cena, camera);
  };

  const quadro = (agora: number) => {
    pedido = requestAnimationFrame(quadro);
    const passou = anterior ? agora - anterior : 0;
    anterior = agora;
    const dt = Math.min(passou, 100) / 1000;
    atual += (alvo - atual) * Math.min(1, dt * 6);
    giroNuvem = ((giroNuvem + dt * 0.12 + Math.PI) % (2 * Math.PI)) - Math.PI;
    desenhar();
    // intervalos enormes são troca de aba, não lentidão
    if (passou > 0 && passou < 500) {
      somaQuadros += passou;
      if (++quadros === AMOSTRA) {
        const media = somaQuadros / AMOSTRA;
        somaQuadros = quadros = 0;
        if (media > LIMITE_QUADRO) aoFalhar();
      }
    }
  };

  const perdeu = (ev: Event) => {
    ev.preventDefault();
    aoFalhar();
  };
  canvas.addEventListener('webglcontextlost', perdeu);

  return {
    irPara(progresso) {
      alvo = Math.min(cenas.length - 1, Math.max(0, progresso));
      // parado, o desenho acompanha a rolagem sem transição no tempo
      if (!animando) {
        atual = alvo;
        desenhar();
      }
    },
    apontar(x, y) {
      mouseX = x;
      mouseY = y;
    },
    redimensionar(largura, altura) {
      if (!largura || !altura) return;
      const q = enquadrar(largura, altura, estaLadoALado());
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, largura < 900 ? 1.5 : 2));
      renderer.setSize(largura, altura, false);
      camera.aspect = largura / altura;
      camera.setViewOffset(largura, altura, -q.dx, -q.dy, largura, altura);
      camera.updateProjectionMatrix();
      grupo.scale.setScalar(q.escala);
      desenhar();
    },
    animar(ligado) {
      if (ligado === animando) return;
      animando = ligado;
      if (ligado) {
        anterior = 0;
        pedido = requestAnimationFrame(quadro);
      } else {
        cancelAnimationFrame(pedido);
        // pausar no meio do caminho deixaria os pontos embaralhados sob os nomes
        atual = alvo;
        desenhar();
      }
    },
    destruir() {
      cancelAnimationFrame(pedido);
      canvas.removeEventListener('webglcontextlost', perdeu);
      geometria.dispose();
      material.dispose();
      malha.dispose();
      renderer.dispose();
    },
  };
}
