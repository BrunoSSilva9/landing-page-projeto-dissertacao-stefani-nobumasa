import { LIMITE_PEQUENO } from '../dados/agregacao';
import type { Selecao } from '../dados/tipos';

type Indicadores = {
  participantes: number;
  rendaAte1621: number | null;
  pnaes: number | null;
  abandonar: number | null;
  concluir: number | null;
};

/** "A", "A ou B", "A, B ou C" (ou com "e"). */
function juntar(xs: string[], conectivo: 'ou' | 'e'): string {
  return xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ${conectivo} ${xs[xs.length - 1]}`;
}

const RENDA: Record<string, string> = {
  'Até R$ 1.621': 'até R$ 1.621',
  'R$ 1.621 a R$ 3.300': 'entre R$ 1.621 e R$ 3.300',
  'Acima de R$ 3.300': 'acima de R$ 3.300',
};

/** O recorte escrito como frase: quem está sendo visto e os números que o resumem. */
export function descreverRecorte(s: Selecao, ind: Indicadores): { quem: string; numeros: string } {
  const n = ind.participantes;
  if (n === 0) return { quem: 'Nenhum participante neste recorte.', numeros: '' };

  const partes: string[] = [];
  if (s.curso.length) partes.push(`de ${juntar(s.curso, 'ou')}`);
  if (s.turno.length) partes.push(`do turno ${juntar(s.turno.map((t) => t.toLowerCase()), 'ou')}`);
  if (s.renda.length) partes.push(`com renda familiar ${juntar(s.renda.map((r) => RENDA[r] ?? r), 'ou')}`);
  if (s.pnaes.length === 1) partes.push(s.pnaes[0] === 'Sim' ? 'que recebem ou receberam PNAES' : 'que não recebem nem receberam PNAES');

  const pessoas = `${n.toLocaleString('pt-BR')} ${n === 1 ? 'participante' : 'participantes'}`;
  const quem = `Você está vendo ${pessoas}${partes.length ? ' ' + partes.join(', ') : ''}.`;
  if (n < LIMITE_PEQUENO) return { quem, numeros: '' };

  // o que já é filtro não vira número (100% "com renda até..." não diz nada)
  const clausulas = [
    !s.renda.length && ind.rendaAte1621 !== null && `${ind.rendaAte1621}% têm renda familiar de até R$ 1.621`,
    s.pnaes.length !== 1 && ind.pnaes !== null && `${ind.pnaes}% recebem ou receberam PNAES`,
    ind.abandonar !== null && `${ind.abandonar}% já pensaram em abandonar o curso`,
    ind.concluir !== null && `${ind.concluir}% pretendem concluir`,
  ].filter(Boolean) as string[];
  return { quem, numeros: clausulas.length ? `${juntar(clausulas, 'e')}.` : '' };
}
