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

  it('texto repetido diz quantas pessoas escreveram aquilo', () => {
    render(<Abertas abertas={abertas([{ texto: 'Não', n: 92 }, { texto: 'Bom', n: 1 }])} />);
    expect(screen.getByText('92 pessoas escreveram isso')).toBeInTheDocument();
    expect(screen.queryByText(/1 pessoa/)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('×');
  });

  it('cada resposta é uma citação', () => {
    render(<Abertas abertas={abertas([{ texto: 'Bom', n: 1 }])} />);
    expect(screen.getByText('Bom').closest('blockquote')).not.toBeNull();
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

  it('"sem resposta" e "prefiro não responder" saem da lista e viram uma contagem', () => {
    render(
      <Abertas
        abertas={abertas([
          { texto: 'Sem resposta.', n: 36 },
          { texto: 'Prefiro não responder.', n: 3 },
          { texto: 'Bom', n: 1 },
        ])}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('39 não responderam ou preferiram não responder.')).toBeInTheDocument();
  });

  it('mostra primeiro as mais repetidas e depois as mais longas', () => {
    render(
      <Abertas
        abertas={abertas([
          { texto: 'curta', n: 1 },
          { texto: 'uma resposta bem mais longa e detalhada', n: 1 },
          { texto: 'Não', n: 5 },
        ])}
      />,
    );
    const textos = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(textos[0]).toContain('Não');
    expect(textos[1]).toContain('uma resposta bem mais longa');
    expect(textos[2]).toContain('curta');
  });

  it('não expõe o código interno da pergunta e mostra a pergunta inteira', () => {
    render(<Abertas abertas={[{ id: 'Q21', pergunta: 'Q21 · Você já se sentiu excluído(a)?', respostas: [{ texto: 'x', n: 1 }] }]} />);
    expect(screen.getByRole('option', { name: 'Você já se sentiu excluído(a)?' })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('Q21');
  });
});
