import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { indicesDoRecorte, selecaoVazia, tamanhoRecorte } from '../dados/agregacao';
import type { Dados } from '../dados/tipos';
import real from '../dados/painel.json';
import Painel from './Painel';

// o painel principal não traz as respostas abertas: elas são carregadas ao abrir a aba
const { abertas: _abertas, ...semAbertas } = real as unknown as Dados & { abertas: unknown };
const dados = semAbertas as unknown as Dados;

beforeEach(() => history.replaceState(null, '', '/'));

describe('filtros e recorte', () => {
  it('filtrar por Administração mostra n = 95', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    expect(screen.getByText(/Você está vendo 95 participantes/)).toBeInTheDocument();
  });

  it('recorte pequeno esconde os gráficos', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Não informado' })); // turno com 1 pessoa
    expect(screen.getByText(/Grupo pequeno demais/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Em que curso estão?' })).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('tabpanel')).getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByText('Você está vendo 417 participantes.')).toBeInTheDocument();
  });

  it('remover a etiqueta limpa o filtro', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Integral' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Integral' }));
    expect(screen.getByText('Você está vendo 417 participantes.')).toBeInTheDocument();
  });

  it('recorte vazio mostra mensagem própria, sem NaN', () => {
    const curso = dados.dimensoes.curso.find(
      (c) => tamanhoRecorte(dados, indicesDoRecorte(dados, { ...selecaoVazia, curso: [c], turno: ['Não informado'] })) === 0,
    )!;
    history.replaceState(null, '', `/?curso=${encodeURIComponent(curso)}&turno=${encodeURIComponent('Não informado')}`);
    render(<Painel dados={dados} />);
    expect(screen.getByText('Nenhum participante neste recorte.')).toBeInTheDocument();
    expect(within(screen.getByRole('tabpanel')).getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('NaN');
  });
});

describe('abas', () => {
  it('as abas ficam fora da faixa fixa, para poderem quebrar linha e aparecer todas', () => {
    render(<Painel dados={dados} />);
    expect(screen.getByRole('tablist').closest('.pn-topo')).toBeNull();
  });

  it('aba Percepções mostra o gráfico de afirmações', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Percepções' }));
    expect(screen.getByRole('heading', { name: 'Quanto concordam com cada afirmação?' })).toBeInTheDocument();
  });

  it('setas do teclado trocam de aba', async () => {
    render(<Painel dados={dados} />);
    screen.getByRole('tab', { name: 'Visão geral' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Perfil', selected: true })).toBeInTheDocument();
  });

  it('aba Respostas abertas esconde os filtros e mostra a busca', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Respostas abertas' }));
    expect(await screen.findByRole('searchbox', { name: 'Buscar nas respostas' })).toBeInTheDocument();
    expect(screen.queryByText(/Você está vendo/)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('a frase do recorte substitui a faixa de indicadores e traz os números do Looker', () => {
    render(<Painel dados={dados} />);
    expect(screen.getByText('Você está vendo 417 participantes.')).toBeInTheDocument();
    expect(screen.getByText(
      '51% têm renda familiar de até R$ 1.621, 32% recebem ou receberam PNAES, 49% já pensaram em abandonar o curso e 90% pretendem concluir.',
    )).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Indicadores do recorte' })).not.toBeInTheDocument();
  });

  it('gráfico de taxa traz a leitura calculada', () => {
    render(<Painel dados={dados} />);
    expect(screen.getByText('Média do recorte: 49% (traço). Mais alto: Ciências Biológicas, 63%.')).toBeInTheDocument();
  });
});

describe('porcentagem nas contagens', () => {
  it('resposta única mostra porcentagem sobre o recorte e a contagem', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Socioeconômico' }));
    expect(screen.getByText('61% (256)')).toBeInTheDocument(); // Parda: 256 de 417
  });

  it('várias respostas diz a base de quem respondeu', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'PNAES' }));
    expect(screen.getByText('Cada pessoa pôde marcar mais de uma opção; porcentagens sobre as 133 que responderam.')).toBeInTheDocument();
  });

  it('base pequena no recorte mostra só a contagem', () => {
    history.replaceState(null, '', '/?pnaes=N%C3%A3o&aba=pnaes');
    render(<Painel dados={dados} />);
    expect(screen.getByText('Menos de 10 pessoas responderam a esta pergunta neste recorte: só a contagem.')).toBeInTheDocument();
  });

  it('a nota do rodapé explica as duas bases', () => {
    render(<Painel dados={dados} />);
    expect(screen.getByText(/sobre quem respondeu quando cabe mais de uma opção/)).toBeInTheDocument();
  });
});

describe('gráficos que o filtro já responde', () => {
  const porRenda = 'Quem recebe ou recebeu PNAES, por renda?';
  const porConhecimento = 'Quem recebe ou recebeu PNAES, por conhecimento do programa?';

  it('filtro de PNAES esconde as taxas de quem recebe PNAES e explica por quê', () => {
    history.replaceState(null, '', '/?pnaes=N%C3%A3o&aba=pnaes');
    render(<Painel dados={dados} />);
    expect(screen.queryByRole('heading', { name: porRenda })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: porConhecimento })).not.toBeInTheDocument();
    expect(screen.getByText(/o filtro de PNAES já responde/)).toBeInTheDocument();
  });

  it('sem filtro de PNAES, ou com Sim e Não juntos, as taxas aparecem', () => {
    history.replaceState(null, '', '/?pnaes=Sim&pnaes=N%C3%A3o&aba=pnaes');
    render(<Painel dados={dados} />);
    expect(screen.getByRole('heading', { name: porRenda })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: porConhecimento })).toBeInTheDocument();
    expect(screen.queryByText(/o filtro de PNAES já responde/)).not.toBeInTheDocument();
  });
});

describe('abrir uma aba de fora do painel', () => {
  const abrir = (aba: string) => act(() => { window.dispatchEvent(new CustomEvent('painel:aba', { detail: aba })); });

  it('o evento painel:aba troca de aba e mantém o recorte', async () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o');
    render(<Painel dados={dados} />);
    abrir('pnaes');
    expect(screen.getByRole('tab', { name: 'PNAES', selected: true })).toBeInTheDocument();
    expect(screen.getByText(/Você está vendo 95 participantes/)).toBeInTheDocument();
    expect(decodeURIComponent(window.location.search)).toContain('aba=pnaes');
  });

  it('aba desconhecida é ignorada', () => {
    render(<Painel dados={dados} />);
    abrir('nao-existe');
    expect(screen.getByRole('tab', { name: 'Visão geral', selected: true })).toBeInTheDocument();
  });

  it('para de ouvir quando o painel desmonta', () => {
    const { unmount } = render(<Painel dados={dados} />);
    unmount();
    expect(() => abrir('pnaes')).not.toThrow();
  });
});

describe('estado na URL', () => {
  it('lê filtro e aba da URL e ignora valores desconhecidos', () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&curso=Qualquer&aba=pnaes');
    render(<Painel dados={dados} />);
    expect(screen.getByText(/Você está vendo 95 participantes/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'PNAES', selected: true })).toBeInTheDocument();
  });

  it('escreve o recorte na URL ao filtrar', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    expect(decodeURIComponent(window.location.search)).toContain('curso=Administração');
  });
});

describe('no celular', () => {
  const original = window.matchMedia;
  afterEach(() => { window.matchMedia = original; });

  it('a gaveta abre, fecha com Esc e devolve o foco ao botão', async () => {
    window.matchMedia = ((q: string) => ({
      matches: q.includes('max-width'), media: q, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    render(<Painel dados={dados} />);
    const botao = screen.getByRole('button', { name: /^Filtros/ });
    await userEvent.click(botao);
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    expect(screen.getByRole('button', { name: 'Ver 95 resultados' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botao).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Filtros (1)' })).toBeInTheDocument();
  });
});

describe('malha de participantes', () => {
  const acesos = () => document.querySelectorAll('.pn-malha circle.aceso').length;

  it('marcar e desmarcar filtros em sequência deixa a malha igual ao último recorte', async () => {
    render(<Painel dados={dados} />);
    expect(acesos()).toBe(417);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Ciências Biológicas' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    expect(acesos()).toBe(88);
  });

  it('some na aba de respostas abertas', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Respostas abertas' }));
    expect(document.querySelector('.pn-malha')).toBeNull();
  });
});
