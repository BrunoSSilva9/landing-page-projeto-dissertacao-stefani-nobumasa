export type Grafico =
  | { tipo: 'contagem'; id: string; titulo: string }
  | { tipo: 'taxa'; id: string; titulo: string }
  | { tipo: 'afirmacoes'; titulo: string }
  | { tipo: 'indicadores' };

export type Aba = { id: string; rotulo: string; graficos: Grafico[] };

export const abas: Aba[] = [
  {
    id: 'geral',
    rotulo: 'Visão geral',
    graficos: [
      { tipo: 'indicadores' },
      { tipo: 'contagem', id: 'curso', titulo: 'Participantes por curso' },
      { tipo: 'taxa', id: 'abandono_por_curso', titulo: '% que já pensou em abandonar o curso' },
    ],
  },
  {
    id: 'perfil',
    rotulo: 'Perfil',
    graficos: [
      { tipo: 'contagem', id: 'curso', titulo: 'Participantes por curso' },
      { tipo: 'contagem', id: 'turno', titulo: 'Turno do curso' },
      { tipo: 'contagem', id: 'semestre', titulo: 'Semestre atual (ou concluiu)' },
      { tipo: 'contagem', id: 'moradia', titulo: 'Situação de moradia' },
      { tipo: 'contagem', id: 'origem', titulo: 'Origem escolar no ensino médio' },
      { tipo: 'contagem', id: 'deslocamento', titulo: 'Tempo de deslocamento até a UFRA' },
    ],
  },
  {
    id: 'socio',
    rotulo: 'Socioeconômico',
    graficos: [
      { tipo: 'contagem', id: 'cor', titulo: 'Cor/raça autodeclarada' },
      { tipo: 'contagem', id: 'renda', titulo: 'Renda familiar mensal' },
      { tipo: 'contagem', id: 'trabalho', titulo: 'Situação de trabalho' },
      { tipo: 'contagem', id: 'subsistencia', titulo: 'Principal meio de subsistência' },
      { tipo: 'contagem', id: 'ingresso_resumo', titulo: 'Forma de ingresso (resumo)' },
      { tipo: 'contagem', id: 'ingresso_modalidades', titulo: 'Forma de ingresso (todas as modalidades)' },
    ],
  },
  {
    id: 'pnaes',
    rotulo: 'PNAES',
    graficos: [
      { tipo: 'contagem', id: 'conhecimento', titulo: 'Conhecimento sobre o PNAES' },
      { tipo: 'taxa', id: 'pnaes_por_renda', titulo: '% que recebe/recebeu PNAES, por renda' },
      { tipo: 'taxa', id: 'pnaes_por_conhecimento', titulo: '% que recebe/recebeu PNAES, por conhecimento' },
      { tipo: 'contagem', id: 'modalidades', titulo: 'Modalidades do PNAES recebidas' },
      { tipo: 'contagem', id: 'como_conheceu', titulo: 'Como conheceu o PNAES' },
      { tipo: 'contagem', id: 'sustento', titulo: 'Como se sustenta durante o curso' },
    ],
  },
  {
    id: 'percepcoes',
    rotulo: 'Percepções',
    graficos: [
      { tipo: 'taxa', id: 'abandono_por_trabalho', titulo: '% que já pensou em abandonar, por situação de trabalho' },
      { tipo: 'taxa', id: 'abandono_por_renda', titulo: '% que já pensou em abandonar, por renda' },
      { tipo: 'taxa', id: 'abandono_por_pnaes', titulo: '% que já pensou em abandonar, por PNAES' },
      { tipo: 'afirmacoes', titulo: 'Afirmações por seção' },
    ],
  },
  { id: 'abertas', rotulo: 'Respostas abertas', graficos: [] },
];
