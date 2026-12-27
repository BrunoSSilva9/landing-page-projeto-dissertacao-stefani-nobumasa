import type { Dimensao } from '../dados/tipos';

/**
 * respondidaPor: com uma só opção marcada nesse filtro, o próprio filtro responde o gráfico (100% numa barra, ou 0%).
 * largura 2: o cartão ocupa duas colunas da grade; colunas 2: as barras se dividem em duas colunas dentro dele.
 */
export type Grafico =
  | { tipo: 'contagem'; id: string; titulo: string; respondidaPor?: Dimensao; largura?: 2; colunas?: 2 }
  | { tipo: 'taxa'; id: string; titulo: string; respondidaPor?: Dimensao; largura?: 2 }
  | { tipo: 'afirmacoes'; titulo: string };

/** colunas: quantas colunas a grade tem no computador (padrão 3) */
export type Aba = { id: string; rotulo: string; graficos: Grafico[]; colunas?: 2 | 3 };

export const abas: Aba[] = [
  {
    id: 'geral',
    rotulo: 'Visão geral',
    colunas: 2,
    graficos: [
      { tipo: 'contagem', id: 'curso', titulo: 'Em que curso estão?', respondidaPor: 'curso' },
      { tipo: 'taxa', id: 'abandono_por_curso', titulo: 'Quem já pensou em abandonar o curso?' },
    ],
  },
  {
    id: 'perfil',
    rotulo: 'Perfil',
    graficos: [
      { tipo: 'contagem', id: 'curso', titulo: 'Em que curso estão?', respondidaPor: 'curso' },
      { tipo: 'contagem', id: 'turno', titulo: 'Em que turno estudam?', respondidaPor: 'turno' },
      { tipo: 'contagem', id: 'semestre', titulo: 'Em que semestre estão (ou concluíram)?' },
      { tipo: 'contagem', id: 'moradia', titulo: 'Com quem moram durante o curso?', largura: 2, colunas: 2 },
      { tipo: 'contagem', id: 'origem', titulo: 'Onde cursaram o ensino médio?' },
      { tipo: 'contagem', id: 'deslocamento', titulo: 'Quanto tempo levam até a UFRA?' },
    ],
  },
  {
    id: 'socio',
    rotulo: 'Socioeconômico',
    graficos: [
      { tipo: 'contagem', id: 'cor', titulo: 'Como se autodeclaram (cor/raça)?' },
      { tipo: 'contagem', id: 'renda', titulo: 'Qual é a renda familiar mensal?', respondidaPor: 'renda' },
      { tipo: 'contagem', id: 'trabalho', titulo: 'Trabalham durante o curso?' },
      { tipo: 'contagem', id: 'subsistencia', titulo: 'De onde vem o sustento principal?', largura: 2, colunas: 2 },
      { tipo: 'contagem', id: 'ingresso_resumo', titulo: 'Como entraram na UFRA?' },
      { tipo: 'contagem', id: 'ingresso_modalidades', titulo: 'Por qual modalidade entraram?', largura: 2, colunas: 2 },
    ],
  },
  {
    id: 'pnaes',
    rotulo: 'PNAES',
    graficos: [
      { tipo: 'contagem', id: 'conhecimento', titulo: 'Conhecem o PNAES?' },
      { tipo: 'taxa', id: 'pnaes_por_renda', titulo: 'Quem recebe ou recebeu PNAES, por renda?', respondidaPor: 'pnaes' },
      { tipo: 'taxa', id: 'pnaes_por_conhecimento', titulo: 'Quem recebe ou recebeu PNAES, por conhecimento do programa?', respondidaPor: 'pnaes' },
      { tipo: 'contagem', id: 'modalidades', titulo: 'Quais auxílios do PNAES receberam?' },
      { tipo: 'contagem', id: 'como_conheceu', titulo: 'Como conheceram o PNAES?' },
      { tipo: 'contagem', id: 'sustento', titulo: 'Como se sustentam durante o curso?' },
    ],
  },
  {
    id: 'percepcoes',
    rotulo: 'Percepções',
    graficos: [
      { tipo: 'taxa', id: 'abandono_por_trabalho', titulo: 'Quem já pensou em abandonar, por situação de trabalho?' },
      { tipo: 'taxa', id: 'abandono_por_renda', titulo: 'Quem já pensou em abandonar, por renda?' },
      { tipo: 'taxa', id: 'abandono_por_pnaes', titulo: 'Quem já pensou em abandonar, por PNAES?' },
      { tipo: 'afirmacoes', titulo: 'Quanto concordam com cada afirmação?' },
    ],
  },
  { id: 'abertas', rotulo: 'Respostas abertas', graficos: [] },
];
