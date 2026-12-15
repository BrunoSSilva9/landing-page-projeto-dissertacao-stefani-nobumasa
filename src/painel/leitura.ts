import type { Selecao } from '../dados/tipos';

/** "A", "A ou B", "A, B ou C". */
function juntar(xs: string[]): string {
  return xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ou ${xs[xs.length - 1]}`;
}

const RENDA: Record<string, string> = {
  'Até R$ 1.621': 'até R$ 1.621',
  'R$ 1.621 a R$ 3.300': 'entre R$ 1.621 e R$ 3.300',
  'Acima de R$ 3.300': 'acima de R$ 3.300',
};

/**
 * O recorte escrito como frase: quem está sendo visto. Os números ficam nos indicadores,
 * comparados com todos os participantes.
 */
export function descreverRecorte(s: Selecao, n: number): string {
  if (n === 0) return 'Nenhum participante neste recorte';

  const partes: string[] = [];
  if (s.curso.length) partes.push(`de ${juntar(s.curso)}`);
  if (s.turno.length) partes.push(`do turno ${juntar(s.turno.map((t) => t.toLowerCase()))}`);
  if (s.renda.length) partes.push(`com renda familiar ${juntar(s.renda.map((r) => RENDA[r] ?? r))}`);
  if (s.pnaes.length === 1) partes.push(s.pnaes[0] === 'Sim' ? 'que recebem ou receberam PNAES' : 'que não recebem nem receberam PNAES');

  const pessoas = `${n.toLocaleString('pt-BR')} ${n === 1 ? 'participante' : 'participantes'}`;
  return partes.length ? `${pessoas} ${partes.join(', ')}` : `Todos os ${pessoas}`;
}
