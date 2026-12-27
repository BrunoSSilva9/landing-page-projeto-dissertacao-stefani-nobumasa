/** Percentual inteiro ou número em pt-BR; null vira travessão. */
export function formatar(valor: number | null, formato: 'numero' | 'percentual'): string {
  if (valor === null) return '—';
  return formato === 'percentual' ? `${valor}%` : valor.toLocaleString('pt-BR');
}

/** Frase curta sob a pergunta de um gráfico de taxa. */
export function textoLeitura(
  { media, maior }: { media: number | null; maior: { rotulo: string; pct: number } | null },
  /** média de todos os participantes, só quando há filtro */
  todos: number | null = null,
): string {
  if (media === null) return '';
  const base = `Média do recorte: ${media}% (traço).`;
  const comMaior = maior ? `${base} Mais alto: ${maior.rotulo}, ${maior.pct}%.` : base;
  return todos === null ? comMaior : `${comMaior} Todos: ${todos}%.`;
}

/** Frase sob a pergunta de um gráfico de contagem: de quem é a porcentagem. */
export function textoBase({ base, multipla }: { base: number; multipla: boolean }): string {
  if (base === 0) return 'Ninguém respondeu a esta pergunta neste recorte.';
  if (base < 10) return 'Menos de 10 pessoas responderam a esta pergunta neste recorte: só a contagem.';
  if (multipla) return `Cada pessoa pôde marcar mais de uma opção; porcentagens sobre as ${base.toLocaleString('pt-BR')} que responderam.`;
  return '';
}
