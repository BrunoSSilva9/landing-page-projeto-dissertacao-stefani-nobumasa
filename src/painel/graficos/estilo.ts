/** Percentual inteiro ou número em pt-BR; null vira travessão. */
export function formatar(valor: number | null, formato: 'numero' | 'percentual'): string {
  if (valor === null) return '—';
  return formato === 'percentual' ? `${valor}%` : valor.toLocaleString('pt-BR');
}

/** Frase curta sob a pergunta de um gráfico de taxa. */
export function textoLeitura({ media, maior }: { media: number | null; maior: { rotulo: string; pct: number } | null }): string {
  if (media === null) return '';
  const base = `Média do recorte: ${media}% (traço).`;
  return maior ? `${base} Mais alto: ${maior.rotulo}, ${maior.pct}%.` : base;
}
