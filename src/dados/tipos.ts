export type Dimensao = 'curso' | 'turno' | 'renda' | 'pnaes';

/** Respostas abertas: ficam em abertas.json, carregado só quando a aba é aberta. */
export type PerguntaAberta = { id: string; pergunta: string; respostas: { texto: string; n: number }[] };

export type Dados = {
  /** rótulos das opções de cada filtro, em ordem */
  dimensoes: Record<Dimensao, string[]>;
  /** índices em `dimensoes`: curso, turno, renda, pnaes */
  combinacoes: [number, number, number, number][];
  /** pessoas por combinação */
  populacao: number[];
  contagens: Record<
    string,
    {
      /** ordem fixa de exibição */
      categorias: string[];
      /** true quando uma pessoa conta em várias categorias */
      multipla: boolean;
      /** valores[combinação][categoria] */
      valores: number[][];
      /** só nas de várias respostas: pessoas que marcaram ao menos uma opção, por combinação */
      base?: number[];
    }
  >;
  taxas: Record<
    string,
    {
      grupos: string[];
      /** num[combinação][grupo] */
      num: number[][];
      /** den[combinação][grupo] */
      den: number[][];
    }
  >;
  /** ordem do gráfico de afirmações; contagens[id] tem as 4 categorias */
  afirmacoes: { id: string; rotulo: string }[];
};

/** vazio = todas as opções */
export type Selecao = Record<Dimensao, string[]>;
