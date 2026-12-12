import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GraficoAfirmacoes from './GraficoAfirmacoes';
import GraficoBarras from './GraficoBarras';
import Indicadores from './Indicadores';
import TabelaAcessivel from './TabelaAcessivel';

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
    expect(tabela).toHaveTextContent('S6 · Vejo relação do curso com meus objetivos');
    expect(tabela).toHaveTextContent('34857120');
  });

  it('segmentos mostram porcentagem das respostas válidas e a lacuna vira texto', () => {
    render(
      <GraficoAfirmacoes
        itens={[{ id: 'a', rotulo: 'Afirmação A', valores: { Concorda: 300, Neutro: 60, Discorda: 40, 'Não informado': 17 } }]}
      />,
    );
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.getByText('10%')).toBeInTheDocument();
    expect(screen.getByText('17 sem resposta')).toBeInTheDocument();
    // a tabela acessível continua com as contagens das quatro categorias
    expect(screen.getByRole('table')).toHaveTextContent('300604017');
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

describe('Indicadores', () => {
  it('mostra os cinco valores e travessão quando a base é zero', () => {
    render(<Indicadores valores={{ participantes: 417, rendaAte1621: 51, pnaes: 32, abandonar: null, concluir: 90 }} />);
    expect(screen.getByText('417')).toBeInTheDocument();
    expect(screen.getByText('51%')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('já pensaram em abandonar o curso')).toBeInTheDocument();
  });
});
