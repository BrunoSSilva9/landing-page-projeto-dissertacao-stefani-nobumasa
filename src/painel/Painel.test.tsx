import { render, screen, within } from '@testing-library/react';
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
    await userEvent.click(screen.getByRole('button', { name: 'Administração' }));
    expect(screen.getByText(/n = 95 participantes/)).toBeInTheDocument();
  });

  it('recorte pequeno esconde os gráficos', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('button', { name: 'Não informado' })); // turno com 1 pessoa
    expect(screen.getByText(/Grupo pequeno demais/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Participantes por curso' })).not.toBeInTheDocument();
  });

  it('remover a etiqueta limpa o filtro', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('button', { name: 'Integral' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Integral' }));
    expect(screen.getByText(/n = 417 participantes/)).toBeInTheDocument();
  });

  it('recorte vazio mostra mensagem própria, sem NaN', () => {
    const curso = dados.dimensoes.curso.find(
      (c) => tamanhoRecorte(dados, indicesDoRecorte(dados, { ...selecaoVazia, curso: [c], turno: ['Não informado'] })) === 0,
    )!;
    history.replaceState(null, '', `/?curso=${encodeURIComponent(curso)}&turno=${encodeURIComponent('Não informado')}`);
    render(<Painel dados={dados} />);
    expect(screen.getByText(/Nenhum participante neste recorte/)).toBeInTheDocument();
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
    expect(screen.getByRole('heading', { name: 'Afirmações por seção' })).toBeInTheDocument();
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
    expect(screen.queryByText(/n = /)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('visão geral mostra os indicadores do Looker', () => {
    render(<Painel dados={dados} />);
    const ind = within(screen.getByRole('group', { name: 'Indicadores do recorte' }));
    for (const valor of ['417', '51%', '32%', '49%', '90%']) expect(ind.getByText(valor)).toBeInTheDocument();
  });
});

describe('estado na URL', () => {
  it('lê filtro e aba da URL e ignora valores desconhecidos', () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&curso=Qualquer&aba=pnaes');
    render(<Painel dados={dados} />);
    expect(screen.getByText(/n = 95 participantes/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'PNAES', selected: true })).toBeInTheDocument();
  });

  it('escreve o recorte na URL ao filtrar', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('button', { name: 'Administração' }));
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
    await userEvent.click(screen.getByRole('button', { name: 'Administração' }));
    expect(screen.getByRole('button', { name: 'Ver 95 resultados' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botao).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Filtros (1)' })).toBeInTheDocument();
  });
});
