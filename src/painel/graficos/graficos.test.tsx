import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GraficoAfirmacoes from './GraficoAfirmacoes';
import GraficoBarras from './GraficoBarras';
import TabelaAcessivel from './TabelaAcessivel';
import { textoBase, textoLeitura } from './estilo';

describe('GraficoBarras', () => {
  it('tabela acessível tem os mesmos números', () => {
    render(<GraficoBarras titulo="Turno" formato="numero" itens={[{ rotulo: 'Noturno', valor: 255 }]} />);
    expect(screen.getByRole('table', { name: 'Turno' })).toHaveTextContent('Noturno255');
  });

  it('rótulo longo aparece inteiro, sem reticências', () => {
    const longo = 'S6 · Práticas pedagógicas contribuem para a aprendizagem';
    render(<GraficoBarras titulo="t" formato="numero" itens={[{ rotulo: longo, valor: 1 }]} />);
    expect(screen.getAllByText(longo).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('…');
  });

  it('valor nulo vira travessão e grupo pequeno é marcado', () => {
    render(
      <GraficoBarras
        titulo="t"
        formato="percentual"
        itens={[{ rotulo: 'A', valor: null }, { rotulo: 'B', valor: 40, pequeno: true }]}
      />,
    );
    expect(screen.getByRole('table')).toHaveTextContent('A—');
    expect(screen.getByRole('table')).toHaveTextContent('n < 10');
  });

  it('título é um cabeçalho', () => {
    render(<GraficoBarras titulo="Participantes por curso" formato="numero" itens={[{ rotulo: 'X', valor: 1 }]} />);
    expect(screen.getByRole('heading', { name: 'Participantes por curso' })).toBeInTheDocument();
  });
});

function simularCelular(ativo: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((q: string) => ({
    matches: ativo && q.includes('max-width'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
}

describe('GraficoBarras: escala', () => {
  let restaurar = () => {};
  afterEach(() => restaurar());

  it('porcentagem é desenhada de 0 a 100, não até o maior valor', () => {
    restaurar = simularCelular(true);
    const { container } = render(
      <GraficoBarras titulo="t" formato="percentual" itens={[{ rotulo: 'A', valor: 60 }, { rotulo: 'B', valor: 30 }]} />,
    );
    const barras = container.querySelectorAll<HTMLElement>('.pn-barra');
    expect(barras[0].style.getPropertyValue('--p')).toBe('0.6');
    expect(barras[1].style.getPropertyValue('--p')).toBe('0.3');
  });

  it('contagem continua proporcional ao maior valor', () => {
    restaurar = simularCelular(true);
    const { container } = render(
      <GraficoBarras titulo="t" formato="numero" itens={[{ rotulo: 'A', valor: 200 }, { rotulo: 'B', valor: 100 }]} />,
    );
    const barras = container.querySelectorAll<HTMLElement>('.pn-barra');
    expect(barras[0].style.getPropertyValue('--p')).toBe('1');
    expect(barras[1].style.getPropertyValue('--p')).toBe('0.5');
  });
});

describe('GraficoBarras: contagem com porcentagem', () => {
  it('mostra a porcentagem e a contagem entre parênteses', () => {
    render(<GraficoBarras titulo="Cor" formato="numero" itens={[{ rotulo: 'Parda', valor: 256, pct: 61 }]} />);
    expect(screen.getByText('61% (256)')).toBeInTheDocument();
  });

  it('tabela acessível ganha a coluna de porcentagem', () => {
    render(<GraficoBarras titulo="Cor" formato="numero" itens={[{ rotulo: 'Parda', valor: 256, pct: 61 }]} />);
    const tabela = screen.getByRole('table', { name: 'Cor' });
    expect(tabela).toHaveTextContent('Pessoas');
    expect(tabela).toHaveTextContent('Parda25661%');
  });

  it('sem porcentagem (base pequena) mostra só a contagem', () => {
    render(<GraficoBarras titulo="t" formato="numero" itens={[{ rotulo: 'X', valor: 7, pct: null }]} />);
    expect(screen.getAllByText('7').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain('%');
  });
});

describe('GraficoBarras: média e destaque', () => {
  const itens = [{ rotulo: 'A', valor: 63 }, { rotulo: 'B', valor: 41 }];

  it('no computador também desenha barras em HTML (uma por item)', () => {
    const { container } = render(<GraficoBarras titulo="t" formato="percentual" itens={itens} />);
    expect(container.querySelectorAll('.pn-barra')).toHaveLength(2);
  });

  it('traço da média fica na posição da média do recorte', () => {
    const { container } = render(<GraficoBarras titulo="t" formato="percentual" itens={itens} media={49} />);
    const traco = container.querySelector<HTMLElement>('.pn-media')!;
    expect(traco.style.getPropertyValue('--m')).toBe('0.49');
  });

  it('grupo sem dado (—) não ganha barra nem traço', () => {
    const { container } = render(
      <GraficoBarras titulo="t" formato="percentual" itens={[{ rotulo: 'A', valor: 44 }, { rotulo: 'B', valor: null }]} media={44} />,
    );
    expect(container.querySelectorAll('.pn-barra')).toHaveLength(1);
    expect(container.querySelectorAll('.pn-media')).toHaveLength(1);
  });

  it('só a barra apontada fica em destaque', () => {
    const { container } = render(<GraficoBarras titulo="t" formato="percentual" itens={itens} destaque="A" />);
    const barras = container.querySelectorAll('.pn-barra');
    expect(barras[0]).toHaveClass('destaque');
    expect(barras[1]).not.toHaveClass('destaque');
  });

  it('a leitura aparece logo abaixo da pergunta', () => {
    render(<GraficoBarras titulo="Quem já pensou em abandonar?" formato="percentual" itens={itens} leitura="Média do recorte: 49%." />);
    expect(screen.getByText('Média do recorte: 49%.')).toBeInTheDocument();
  });
});

describe('textoBase', () => {
  it('várias respostas: diz a base e que a soma passa de 100', () => {
    expect(textoBase({ base: 396, multipla: true })).toBe(
      'Cada pessoa pôde marcar mais de uma opção; porcentagens sobre as 396 que responderam.',
    );
  });
  it('base pequena: avisa que mostra só a contagem', () => {
    expect(textoBase({ base: 5, multipla: true })).toBe(
      'Menos de 10 pessoas responderam a esta pergunta neste recorte: só a contagem.',
    );
  });
  it('ninguém respondeu', () => {
    expect(textoBase({ base: 0, multipla: true })).toBe('Ninguém respondeu a esta pergunta neste recorte.');
  });
  it('resposta única com base normal não precisa de frase', () => {
    expect(textoBase({ base: 417, multipla: false })).toBe('');
  });
});

describe('textoLeitura', () => {
  it('diz a média e o mais alto', () => {
    expect(textoLeitura({ media: 49, maior: { rotulo: 'Ciências Biológicas', pct: 63 } }))
      .toBe('Média do recorte: 49% (traço). Mais alto: Ciências Biológicas, 63%.');
  });
  it('sem mais alto diz só a média', () => {
    expect(textoLeitura({ media: 49, maior: null })).toBe('Média do recorte: 49% (traço).');
  });
  it('sem média não diz nada', () => {
    expect(textoLeitura({ media: null, maior: null })).toBe('');
  });
});

describe('TabelaAcessivel', () => {
  it('o recorte de "visualmente oculto" fica num envoltório, não na própria tabela', () => {
    // Num <table> o clip/overflow não contém o conteúdo: os rótulos longos alargam a página
    // e criam rolagem horizontal no celular. O envoltório (div) é quem recorta.
    render(<TabelaAcessivel titulo="t" colunas={['a', 'b']} linhas={[['x', 1]]} />);
    expect(screen.getByRole('table').parentElement).toHaveClass('pn-sr');
    expect(screen.getByRole('table')).not.toHaveClass('pn-sr');
  });
});

describe('GraficoAfirmacoes', () => {
  const itens = [
    { id: 's6_objetivos', rotulo: 'S6 · Vejo relação do curso com meus objetivos',
      valores: { Concorda: 348, Neutro: 57, Discorda: 12, 'Não informado': 0 } },
  ];

  it('tabela acessível lista as quatro categorias', () => {
    render(<GraficoAfirmacoes itens={itens} />);
    const tabela = screen.getByRole('table');
    expect(tabela).toHaveTextContent('Vejo relação do curso com meus objetivos');
    expect(tabela).toHaveTextContent('34857120');
  });

  it('porcentagens das respostas válidas: discorda à esquerda, concorda à direita; lacuna vira texto', () => {
    const { container } = render(
      <GraficoAfirmacoes
        itens={[{ id: 's5_a', rotulo: 'S5 · Afirmação A', valores: { Concorda: 300, Neutro: 60, Discorda: 40, 'Não informado': 17 } }]}
      />,
    );
    expect(container.querySelector('.pn-lado-discorda')).toHaveTextContent('10%');
    expect(container.querySelector('.pn-lado-concorda')).toHaveTextContent('75%');
    expect(screen.getByText('17 sem resposta')).toBeInTheDocument();
    // a tabela acessível continua com as contagens das quatro categorias
    expect(screen.getByRole('table')).toHaveTextContent('300604017');
  });

  it('a escala diverge do eixo: neutro fica dividido ao meio sobre o centro', () => {
    const { container } = render(
      <GraficoAfirmacoes
        itens={[{ id: 's5_a', rotulo: 'A', valores: { Concorda: 300, Neutro: 60, Discorda: 40, 'Não informado': 0 } }]}
      />,
    );
    // 50 - (10 + 15/2) / 2 = 41.25: cada lado do eixo vale 100% das respostas
    expect(container.querySelector<HTMLElement>('.pn-recuo')!.style.getPropertyValue('--w')).toBe('41.25');
    const w = [...container.querySelectorAll<HTMLElement>('.pn-segmento')].map((e) => e.style.getPropertyValue('--w'));
    expect(w).toEqual(['5', '7.5', '37.5']);
  });

  it('agrupa pelas dimensões da pesquisa e esconde o código da seção', () => {
    const v = { Concorda: 1, Neutro: 1, Discorda: 1, 'Não informado': 0 };
    const { container } = render(
      <GraficoAfirmacoes
        itens={[
          { id: 's4_confio', rotulo: 'S4 · Confio no meu desempenho acadêmico', valores: v },
          { id: 's5_acolhido', rotulo: 'S5 · Sinto-me acolhido(a) na UFRA', valores: v },
          { id: 's6_praticas', rotulo: 'S6 · Práticas pedagógicas', valores: v },
          { id: 's7_concluir', rotulo: 'S7 · Pretendo concluir o curso', valores: v },
        ]}
      />,
    );
    const nomes = ['Autoeficácia acadêmica', 'Senso de pertencimento', 'Relevância curricular', 'Intenção de persistência'];
    expect([...container.querySelectorAll('.pn-secao-afirmacoes h4')].map((h) => h.textContent)).toEqual(nomes);
    // quem usa leitor de tela recebe a dimensão na tabela
    for (const nome of nomes) expect(screen.getByRole('table')).toHaveTextContent(nome);
    expect(document.body.textContent).not.toMatch(/S\d ·/);
    expect(screen.getAllByText('Confio no meu desempenho acadêmico').length).toBeGreaterThan(0);
  });

  it('só "Não informado" equivale a sem respostas', () => {
    render(
      <GraficoAfirmacoes
        itens={[{ id: 'b', rotulo: 'B', valores: { Concorda: 0, Neutro: 0, Discorda: 0, 'Não informado': 9 } }]}
      />,
    );
    expect(screen.getByText('Sem respostas neste recorte')).toBeInTheDocument();
  });

  it('afirmação sem ninguém não gera NaN', () => {
    render(<GraficoAfirmacoes itens={[{ id: 'x', rotulo: 'Vazia', valores: { Concorda: 0, Neutro: 0, Discorda: 0, 'Não informado': 0 } }]} />);
    expect(document.body.textContent).not.toContain('NaN');
  });
});

