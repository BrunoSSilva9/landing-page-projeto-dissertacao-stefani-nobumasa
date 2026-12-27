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

/** Os indicadores como [rótulo, valor, nota?], lidos da lista de definições. */
function indicadores() {
  return [...document.querySelectorAll('.pn-indicador')].map((el) =>
    [...el.querySelectorAll('dt, dd')].map((x) => x.textContent));
}

/** Abre o controle do filtro (se fechado) e marca ou desmarca a opção. */
async function escolher(filtro: string, opcao: string) {
  const botao = screen.getByRole('button', { name: new RegExp(`^${filtro}`) });
  if (botao.getAttribute('aria-expanded') !== 'true') await userEvent.click(botao);
  await userEvent.click(screen.getByRole('checkbox', { name: opcao }));
}

describe('filtros e recorte', () => {
  it('filtrar por Administração mostra n = 95', async () => {
    render(<Painel dados={dados} />);
    await escolher('Curso', 'Administração');
    expect(screen.getByText(/^95 participantes de Administração/)).toBeInTheDocument();
  });

  it('recorte pequeno esconde os gráficos', async () => {
    render(<Painel dados={dados} />);
    await escolher('Turno', 'Não informado'); // turno com 1 pessoa
    expect(screen.getByText(/Grupo pequeno demais/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Em que curso estão?' })).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('tabpanel')).getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getByText('Todos os 417 participantes')).toBeInTheDocument();
  });

  it('recorte vazio mostra mensagem própria, sem NaN', () => {
    const curso = dados.dimensoes.curso.find(
      (c) => tamanhoRecorte(dados, indicesDoRecorte(dados, { ...selecaoVazia, curso: [c], turno: ['Não informado'] })) === 0,
    )!;
    history.replaceState(null, '', `/?curso=${encodeURIComponent(curso)}&turno=${encodeURIComponent('Não informado')}`);
    render(<Painel dados={dados} />);
    expect(screen.getByText('Nenhum participante neste recorte')).toBeInTheDocument();
    expect(within(screen.getByRole('tabpanel')).getByRole('button', { name: 'Limpar filtros' })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('NaN');
  });
});

describe('controles de filtro', () => {
  const botao = (nome: RegExp) => screen.getByRole('button', { name: nome });

  it('o botão diz o filtro e a seleção: Todos, a opção ou quantas', async () => {
    render(<Painel dados={dados} />);
    expect(botao(/^Curso/)).toHaveTextContent('CursoTodos');
    await escolher('Curso', 'Administração');
    expect(botao(/^Curso/)).toHaveTextContent('CursoAdministração');
    await escolher('Curso', 'Ciências Contábeis');
    expect(botao(/^Curso/)).toHaveTextContent('Curso2 cursos');
  });

  it('cada opção diz quantas pessoas traria, e abaixo de 10 não diz o número', async () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&renda=At%C3%A9+R%24+1.621');
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^Curso/));
    expect(screen.getByRole('checkbox', { name: 'Ciências Biológicas' })).toHaveAccessibleDescription('59 pessoas');
    await userEvent.click(botao(/^Turno/));
    expect(screen.getByRole('checkbox', { name: 'Integral' })).toHaveAccessibleDescription('0 pessoas');
    history.replaceState(null, '', '/');
  });

  it('opção de grupo pequeno aparece como "menos de 10"', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^Turno/));
    expect(screen.getByRole('checkbox', { name: 'Não informado' })).toHaveAccessibleDescription('menos de 10 pessoas');
  });

  it('abrir um controle fecha o outro; Esc fecha e devolve o foco; clique fora fecha', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^Curso/));
    expect(botao(/^Curso/)).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(botao(/^Turno/));
    expect(botao(/^Curso/)).toHaveAttribute('aria-expanded', 'false');
    expect(botao(/^Turno/)).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(botao(/^Turno/)).toHaveAttribute('aria-expanded', 'false');
    expect(botao(/^Turno/)).toHaveFocus();
    await userEvent.click(botao(/^Renda/));
    await userEvent.click(document.body);
    expect(botao(/^Renda/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('Tab percorre as opções e, ao sair do controle, fecha o painel', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^PNAES|^Recebe/));
    await userEvent.tab();
    expect(screen.getByRole('checkbox', { name: 'Sim' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab(); // "Sim e não" está desativado sem filtro: sai do controle
    expect(botao(/^Recebe/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('o botão aponta para o grupo de opções que controla', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^Curso/));
    const grupo = document.getElementById(botao(/^Curso/).getAttribute('aria-controls')!)!;
    expect(within(grupo).getByRole('group', { name: 'Curso' })).toBeInTheDocument();
  });

  it('"Todos os cursos" limpa só o curso', async () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&turno=Noturno');
    render(<Painel dados={dados} />);
    await userEvent.click(botao(/^Curso/));
    await userEvent.click(screen.getByRole('button', { name: 'Todos os cursos' }));
    expect(botao(/^Curso/)).toHaveTextContent('CursoTodos');
    expect(botao(/^Turno/)).toHaveTextContent('TurnoNoturno');
  });

  it('Redefinir só aparece com filtro e limpa tudo', async () => {
    render(<Painel dados={dados} />);
    expect(screen.queryByRole('button', { name: 'Redefinir' })).not.toBeInTheDocument();
    await escolher('Curso', 'Administração');
    await escolher('Turno', 'Noturno');
    await userEvent.click(botao(/^Redefinir/));
    expect(screen.getByText('Todos os 417 participantes')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Redefinir' })).not.toBeInTheDocument();
  });

  it('no computador não há etiquetas de remover filtro', async () => {
    render(<Painel dados={dados} />);
    await escolher('Curso', 'Administração');
    expect(screen.queryByRole('button', { name: 'Remover filtro Administração' })).not.toBeInTheDocument();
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
    expect(screen.queryByText(/participantes/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Curso/ })).not.toBeInTheDocument();
  });

  it('sem filtro, a frase fala de todos e os indicadores trazem os números do Looker, sem comparação', () => {
    render(<Painel dados={dados} />);
    expect(screen.getByText('Todos os 417 participantes')).toBeInTheDocument();
    expect(indicadores()).toEqual([
      ['Participantes no recorte', '417', 'todos os participantes'],
      ['Recebem ou receberam PNAES', '32%'],
      ['Já pensaram em abandonar o curso', '49%'],
      ['Pretendem concluir o curso', '90%'],
    ]);
  });

  it('com filtro, cada indicador compara o recorte com todos', () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&renda=At%C3%A9+R%24+1.621');
    render(<Painel dados={dados} />);
    expect(screen.getByText('38 participantes de Administração, com renda familiar até R$ 1.621')).toBeInTheDocument();
    expect(indicadores()).toEqual([
      ['Participantes no recorte', '38', 'de 417 no total'],
      ['Recebem ou receberam PNAES', '26%', 'todos: 32%'],
      ['Já pensaram em abandonar o curso', '50%', 'todos: 49%'],
      ['Pretendem concluir o curso', '97%', 'todos: 90%'],
    ]);
  });

  it('o indicador que o filtro define não vira 100%', () => {
    history.replaceState(null, '', '/?pnaes=Sim');
    render(<Painel dados={dados} />);
    expect(indicadores()[1]).toEqual(['Recebem ou receberam PNAES', 'definido pelo filtro']);
  });

  it('grupo pequeno só mostra o tamanho', () => {
    history.replaceState(null, '', '/?turno=N%C3%A3o+informado');
    render(<Painel dados={dados} />);
    expect(indicadores()[0]).toEqual(['Participantes no recorte', '1', 'de 417 no total']);
    expect(indicadores()[2]).toEqual(['Já pensaram em abandonar o curso', '—', 'grupo pequeno demais']);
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
    const parda = screen.getAllByText('Parda')[0].closest('li')!;
    expect(parda.querySelector('.pn-valor')).toHaveTextContent('61% (256)'); // Parda: 256 de 417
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

describe('comparação com todos e maior resultado', () => {
  it('sem filtro, não há traço de todos; o maior resultado de cada contagem fica em açaí', async () => {
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Perfil' }));
    expect(document.querySelector('.pn-ref')).toBeNull();
    const moradia = screen.getByRole('heading', { name: 'Com quem moram durante o curso?' }).closest('figure')!;
    const destaques = [...moradia.querySelectorAll('li')].filter((li) => li.querySelector('.pn-barra.destaque'));
    expect(destaques.map((li) => li.querySelector('.pn-rotulo')!.textContent)).toEqual(['Com os pais']);
  });

  it('com filtro, cada barra de contagem traz o valor de todos', async () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&renda=At%C3%A9+R%24+1.621&aba=perfil');
    render(<Painel dados={dados} />);
    const moradia = screen.getByRole('heading', { name: 'Com quem moram durante o curso?' }).closest('figure')!;
    expect(within(moradia).getByText('todos: 53%')).toBeInTheDocument();
    expect(within(moradia).getAllByText(/^todos:/)).toHaveLength(6);
  });

  it('com filtro, a leitura das taxas diz a média de todos', () => {
    history.replaceState(null, '', '/?turno=Noturno');
    render(<Painel dados={dados} />);
    expect(screen.getByText(/^Média do recorte: \d+% \(traço\)\..* Todos: 49%\.$/)).toBeInTheDocument();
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

describe('contagens que o filtro já responde', () => {
  const curso = 'Em que curso estão?';

  it('com um só curso, o gráfico de curso some e o aviso diz por quê', () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&aba=perfil');
    render(<Painel dados={dados} />);
    expect(screen.queryByRole('heading', { name: curso })).not.toBeInTheDocument();
    expect(screen.getByText('O gráfico de curso está oculto: o filtro já escolhe um só curso.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Em que turno estudam?' })).toBeInTheDocument();
  });

  it('com dois cursos, o gráfico volta', () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o&curso=Ci%C3%AAncias+Cont%C3%A1beis&aba=perfil');
    render(<Painel dados={dados} />);
    expect(screen.getByRole('heading', { name: curso })).toBeInTheDocument();
    expect(screen.queryByText(/está oculto/)).not.toBeInTheDocument();
  });

  it('turno e renda seguem a mesma regra', () => {
    history.replaceState(null, '', '/?turno=Noturno&renda=At%C3%A9+R%24+1.621&aba=socio');
    render(<Painel dados={dados} />);
    expect(screen.queryByRole('heading', { name: 'Qual é a renda familiar mensal?' })).not.toBeInTheDocument();
    expect(screen.getByText('O gráfico de renda está oculto: o filtro já escolhe uma só faixa de renda.')).toBeInTheDocument();
  });
});

describe('grade de cartões', () => {
  it('gráficos com muitas categorias ocupam duas colunas', () => {
    history.replaceState(null, '', '/?aba=perfil');
    render(<Painel dados={dados} />);
    const celula = (t: string) => screen.getByRole('heading', { name: t }).closest('.pn-celula');
    expect(celula('Com quem moram durante o curso?')).toHaveClass('pn-larga');
    expect(celula('Em que turno estudam?')).not.toHaveClass('pn-larga');
  });

  it('a visão geral tem duas colunas; as outras abas, três', async () => {
    render(<Painel dados={dados} />);
    expect(document.querySelector('.pn-grade')).toHaveClass('pn-grade-2');
    await userEvent.click(screen.getByRole('tab', { name: 'Perfil' }));
    expect(document.querySelector('.pn-grade')).toHaveClass('pn-grade-3');
  });

  it('com filtro, as afirmações dizem quantos de todos concordam', () => {
    history.replaceState(null, '', '/?turno=Noturno&aba=percepcoes');
    render(<Painel dados={dados} />);
    expect(screen.getAllByText(/^todos: \d+% concordam$/)).toHaveLength(8);
  });
});

describe('abrir uma aba de fora do painel', () => {
  const abrir = (aba: string) => act(() => { window.dispatchEvent(new CustomEvent('painel:aba', { detail: aba })); });

  it('o evento painel:aba troca de aba e mantém o recorte', async () => {
    history.replaceState(null, '', '/?curso=Administra%C3%A7%C3%A3o');
    render(<Painel dados={dados} />);
    abrir('pnaes');
    expect(screen.getByRole('tab', { name: 'PNAES', selected: true })).toBeInTheDocument();
    expect(screen.getByText(/^95 participantes de Administração/)).toBeInTheDocument();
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
    expect(screen.getByText(/^95 participantes de Administração/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'PNAES', selected: true })).toBeInTheDocument();
  });

  it('escreve o recorte na URL ao filtrar', async () => {
    render(<Painel dados={dados} />);
    await escolher('Curso', 'Administração');
    expect(decodeURIComponent(window.location.search)).toContain('curso=Administração');
  });
});

describe('no celular', () => {
  const original = window.matchMedia;
  afterEach(() => { window.matchMedia = original; });

  const simular = () => {
    window.matchMedia = ((q: string) => ({
      matches: q.includes('max-width'), media: q, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  };

  it('a gaveta abre, fecha com Esc e devolve o foco ao botão', async () => {
    simular();
    render(<Painel dados={dados} />);
    const botao = screen.getByRole('button', { name: /^Filtros/ });
    await userEvent.click(botao);
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Administração' }));
    expect(screen.getByRole('button', { name: 'Ver 95 participantes' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(botao).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Filtros · 1' })).toBeInTheDocument();
  });

  it('a gaveta mostra um filtro por vez, em acordeão, com a contagem de cada opção', async () => {
    simular();
    render(<Painel dados={dados} />);
    await userEvent.click(screen.getByRole('button', { name: /^Filtros/ }));
    const turno = screen.getByRole('button', { name: /^Turno/ });
    expect(turno).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('checkbox', { name: 'Noturno' })).not.toBeInTheDocument();
    await userEvent.click(turno);
    expect(turno).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('checkbox', { name: 'Noturno' })).toHaveAccessibleDescription('255 pessoas');
    expect(screen.getByRole('button', { name: /^Curso/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('a faixa fixa diz o tamanho do recorte, e a etiqueta tira o filtro', async () => {
    simular();
    history.replaceState(null, '', '/?turno=Integral');
    render(<Painel dados={dados} />);
    expect(document.querySelector('.pn-n')).toHaveTextContent('161 de 417 participantes');
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro Integral' }));
    expect(document.querySelector('.pn-n')).toHaveTextContent('417 de 417 participantes');
  });
});
