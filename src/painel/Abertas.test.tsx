import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Abertas, { normalizarBusca } from './Abertas';

const abertas = (respostas: { texto: string; n: number }[]) => [{ id: 'Q21', pergunta: 'Q21 · P', respostas }];

describe('normalizarBusca', () => {
  it('tira acentos, maiúsculas e espaços nas pontas', () => {
    expect(normalizarBusca('  NÃO Há Ração ')).toBe('nao ha racao');
  });
});

describe('Abertas', () => {
  it('busca ignora acento e maiúsculas', async () => {
    render(<Abertas abertas={abertas([{ texto: 'Não', n: 92 }, { texto: 'Sim', n: 3 }])} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar nas respostas' }), 'nao');
    expect(screen.getByText('Não')).toBeInTheDocument();
    expect(screen.queryByText('Sim')).not.toBeInTheDocument();
  });

  it('mostra 30 e carrega mais', async () => {
    const respostas = Array.from({ length: 45 }, (_, i) => ({ texto: `r${i}`, n: 1 }));
    render(<Abertas abertas={abertas(respostas)} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(30);
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(45);
    expect(screen.queryByRole('button', { name: 'Mostrar mais' })).not.toBeInTheDocument();
  });

  it('texto repetido mostra ×N', () => {
    render(<Abertas abertas={abertas([{ texto: 'Não', n: 92 }, { texto: 'Bom', n: 1 }])} />);
    expect(screen.getByText('×92')).toBeInTheDocument();
    expect(screen.queryByText('×1')).not.toBeInTheDocument();
  });

  it('sem resultado explica o que foi buscado', async () => {
    render(<Abertas abertas={abertas([{ texto: 'Não', n: 1 }])} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar nas respostas' }), 'xyz');
    expect(screen.getByText('Nenhuma resposta contém “xyz”.')).toBeInTheDocument();
  });

  it('trocar a pergunta troca a lista e volta para as 30 primeiras', async () => {
    const muitas = Array.from({ length: 45 }, (_, i) => ({ texto: `a${i}`, n: 1 }));
    render(
      <Abertas
        abertas={[
          { id: 'Q18', pergunta: 'Q18 · Primeira', respostas: muitas },
          { id: 'Q21', pergunta: 'Q21 · Segunda', respostas: [{ texto: 'unica', n: 1 }] },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Pergunta' }), 'Q21');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('unica')).toBeInTheDocument();
  });

  it('explica que os textos não têm vínculo com o perfil', () => {
    render(<Abertas abertas={abertas([{ texto: 'x', n: 1 }])} />);
    expect(screen.getByText(/sem vínculo com o perfil de quem respondeu/)).toBeInTheDocument();
  });
});
