export const COR_BARRA = '#1D9E75';
export const COR_TEXTO = '#1f2a26';
export const COR_SUAVE = '#5b6b65';

/** Percentual inteiro ou número em pt-BR; null vira travessão. */
export function formatar(valor: number | null, formato: 'numero' | 'percentual'): string {
  if (valor === null) return '—';
  return formato === 'percentual' ? `${valor}%` : valor.toLocaleString('pt-BR');
}

/** Quebra o texto em linhas de até `max` caracteres, sem cortar palavras e sem reticências. */
export function quebrar(texto: string, max: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    if (atual && (atual + ' ' + palavra).length > max) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = atual ? atual + ' ' + palavra : palavra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}
