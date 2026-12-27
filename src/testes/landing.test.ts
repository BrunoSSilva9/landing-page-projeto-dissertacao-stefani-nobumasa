import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import { somarContagem } from '../dados/agregacao';
import painel from '../dados/painel.json';
import { EMPILHADO, LADO_A_LADO } from '../cena/geometria';
import type { Dados, Dimensao } from '../dados/tipos';

/** A landing como documento, para conferir estrutura e textos sem abrir o navegador. */
export function lerLanding(): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('hero', () => {
  it('diz que a página é um painel de consulta', () => {
    const hero = lerLanding().querySelector('header.hero')!;
    const objetivo = hero.querySelector('p.objetivo')!;
    expect(objetivo.textContent).toBe(
      'Painel de consulta dos dados da dissertação: as respostas dos estudantes sobre permanência e PNAES, com filtros por curso, turno, renda e PNAES.',
    );
    expect(objetivo.previousElementSibling!.classList.contains('autora')).toBe(true);
    expect(hero.textContent).not.toMatch(/\d/);
  });
});

describe('dimensões', () => {
  const secao = () => lerLanding().querySelector('#secoes')!;

  it('dois grupos com os nomes das abas', () => {
    expect([...secao().querySelectorAll('.grupo-dimensoes h3')].map((h) => h.textContent)).toEqual([
      'Perfil e PNAES',
      'Percepções',
    ]);
  });

  it('ordem de 1 a 7 e mesmas abas de hoje', () => {
    const links = [...secao().querySelectorAll('.grupo-dimensoes a')];
    expect(links.map((a) => a.querySelector('.n')!.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(links.map((a) => a.getAttribute('data-aba'))).toEqual([
      'perfil', 'socio', 'pnaes', 'percepcoes', 'percepcoes', 'percepcoes', 'percepcoes',
    ]);
  });

  it('títulos dos itens em h4', () => {
    expect([...secao().querySelectorAll('h4')].map((h) => h.textContent)).toEqual([
      'Perfil sociodemográfico e acadêmico',
      'Perfil socioeconômico',
      'Conhecimento e acesso ao PNAES',
      'Autoeficácia acadêmica',
      'Senso de pertencimento',
      'Relevância curricular',
      'Intenção de persistência',
    ]);
    expect(secao().querySelector('a h3')).toBeNull();
  });

  it('seção em fundo noite, sem padding-top zerado', () => {
    expect(secao().hasAttribute('style')).toBe(false);
    expect(secao().classList.contains('faixa')).toBe(true);
    expect(lerLanding().querySelector('style')!.textContent).toContain('.faixa{background:var(--noite)');
  });
});

describe('créditos', () => {
  const bloco = (nome: string) =>
    [...lerLanding().querySelectorAll('.creditos > div')].find((d) => d.querySelector('.nome')!.textContent === nome)!;
  const textos = (d: Element) => [...d.querySelectorAll('p')].map((p) => p.textContent);

  it('o mestrado fica no bloco do PROFIAP', () => {
    expect(textos(bloco('Prof.ª Dr.ª Jamille Carla Oliveira Araújo'))).toEqual([
      'Prof.ª Dr.ª Jamille Carla Oliveira Araújo',
      'Orientadora',
    ]);
    expect(textos(bloco('PROFIAP'))).toEqual([
      'PROFIAP',
      'Programa',
      'Mestrado Profissional em Administração Pública',
      'Unidade de análise: UFRA, campus Tomé-Açu',
    ]);
  });
});

describe('história em cenas', () => {
  const dados = painel as unknown as Dados;
  const total = dados.populacao.reduce((a, b) => a + b, 0);
  const todas = dados.populacao.map((_, i) => i);
  const contagem = (dim: Dimensao) => {
    const k = ['curso', 'turno', 'renda', 'pnaes'].indexOf(dim);
    return dados.dimensoes[dim].map((nome, o) => ({
      nome,
      valor: dados.combinacoes.reduce((s, c, i) => s + (c[k] === o ? dados.populacao[i] : 0), 0),
    }));
  };
  const pct = (v: number) => Math.round((100 * v) / total);
  const passo = (id: string) => lerLanding().querySelector(`section.passo[data-cena="${id}"]`)!;

  it('cenas na ordem, com os títulos aprovados', () => {
    const cenas = [...lerLanding().querySelectorAll('section.passo')];
    expect(cenas.map((c) => c.getAttribute('data-cena'))).toEqual(['todos', 'curso', 'renda', 'pnaes']);
    expect(cenas.map((c) => c.querySelector('h2')!.textContent)).toEqual([
      'Cada ponto é uma pessoa',
      'Os cinco cursos estão representados',
      'Cerca de metade tem renda familiar de até R$ 1.621',
      'Quase um em cada três recebe ou recebeu PNAES',
    ]);
  });

  it.each(['curso', 'renda', 'pnaes'] as Dimensao[])('a lista de %s tem os números do painel.json', (dim) => {
    const itens = [...passo(dim).querySelectorAll('.lista-cena li')].map((li) => [
      li.querySelector('.nome')!.textContent,
      li.querySelector('.valor')!.textContent,
      li.querySelector('.pct')!.textContent,
    ]);
    expect(itens).toEqual(contagem(dim).map((c) => [c.nome, String(c.valor), `${pct(c.valor)}%`]));
  });

  it('a lista de renda confere com a contagem do painel', () => {
    expect(contagem('renda').map((c) => c.valor)).toEqual(somarContagem(dados, 'renda', todas).map((c) => c.valor));
  });

  it('as frases citam os totais dos dados', () => {
    const frase = (id: string) => passo(id).querySelector('.frase')!.textContent;
    const cursos = contagem('curso').map((c) => c.valor);
    const ate = contagem('renda')[0].valor;
    const sim = contagem('pnaes')[0].valor;
    expect(frase('todos')).toBe(`${total} participantes responderam ao questionário.`);
    expect(frase('curso')).toBe(`Cada curso tem entre ${Math.min(...cursos)} e ${Math.max(...cursos)} participantes.`);
    expect(frase('renda')).toBe(`São ${ate} dos ${total} participantes, ou ${pct(ate)}%.`);
    expect(frase('pnaes')).toBe(`São ${sim} dos ${total} participantes, ou ${pct(sim)}%.`);
    expect(passo('todos').textContent).toContain('Os pontos mostram totais. Um ponto não acompanha a mesma pessoa de uma cena para outra.');
  });

  it('a última cena leva ao painel', () => {
    const a = passo('pnaes').querySelector('a[href="#painel"]')!;
    expect(a.textContent).toBe('Explorar os dados no painel');
  });

  it('a foto fica em A pesquisa, com o crédito', () => {
    const figura = lerLanding().querySelector('#pesquisa figure')!;
    expect(figura.querySelector('img')!.getAttribute('src')).toBe('/campus.jpg');
    expect(figura.querySelector('img')!.getAttribute('loading')).toBe('lazy');
    expect(figura.querySelector('figcaption')!.textContent).toBe('Foto: capa do perfil da UFRA no Facebook');
  });

  it('o topo não tem botão destacado e leva ao painel pela lista', () => {
    const nav = lerLanding().querySelector('nav')!;
    expect(nav.querySelector('.nav-painel')).toBeNull();
    expect(nav.textContent).not.toContain('Ver o painel');
    expect([...nav.querySelectorAll('#nav-lista a')].map((a) => a.getAttribute('href'))).toEqual([
      '#pesquisa',
      '#secoes',
      '#painel',
      '#metodo',
    ]);
    expect(nav.querySelector('button.nav-menu')!.getAttribute('aria-controls')).toBe('nav-lista');
  });
});

describe('telas com as barras do navegador', () => {
  const css = () => lerLanding().querySelector('style')!.textContent!.replace(/\s+/g, ' ');

  it('a regra de tela baixa só vale lado a lado: empilhado, o texto não sobe sobre o desenho', () => {
    expect(css()).not.toContain('@media (max-height:500px){');
    expect(css()).toContain('@media (min-width:560px) and (max-height:500px){');
  });

  it('empilhado, a abertura desce o quanto a tela permite, sem esconder a nuvem à toa', () => {
    expect(css()).toContain('padding-top:clamp(20svh,calc(100svh - 450px),46svh)');
  });

  it('o botão de pausa tem 44 px também com texto', () => {
    expect(css()).toMatch(/\.cena-pausa\{[^}]*min-height:44px/);
  });
});

describe('áreas de toque', () => {
  // o jsdom não calcula layout: aqui se confere a regra; a altura real é medida no navegador
  it('os links que ficam sozinhos têm pelo menos 44 px de altura', () => {
    const css = lerLanding().querySelector('style')!.textContent!.replace(/\s+/g, ' ');
    expect(css).toContain('.marca,.link-claro,footer a[href="#topo"],.creditos a{display:inline-flex;align-items:center;min-height:44px}');
  });
});

describe('cenas no celular', () => {
  const css = () => lerLanding().querySelector('style')!.textContent!.replace(/\s+/g, ' ');

  it('o CSS usa as mesmas regras de layout do desenho', () => {
    expect(css()).toContain(`@media ${LADO_A_LADO}{`);
    expect(css()).toContain(`@media ${EMPILHADO}{`);
    expect(css()).not.toMatch(/@media \((min-width:900px|max-width:899px)\)\{/);
  });

  it('lado a lado, a largura do texto acompanha a tela', () => {
    expect(css()).toContain(`@media ${LADO_A_LADO}{ .hero-texto{max-width:min(40rem,50vw)} .passo-texto{max-width:min(30rem,42vw)} }`);
  });

  it('nome de torre não quebra em duas linhas e sobra igual dos dois lados', () => {
    expect(css()).toMatch(/\.cena-rotulos span\{[^}]*display:flex;flex-direction:column;align-items:center;[^}]*white-space:nowrap/);
  });

  it('nenhum nome de torre abaixo de 12 px', () => {
    const tamanhos = [...css().matchAll(/\.cena-rotulos (?:span|b)\{[^}]*?font-size:([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(tamanhos.length).toBeGreaterThan(0);
    expect(Math.min(...tamanhos)).toBeGreaterThanOrEqual(12);
  });
});

describe('seção do painel', () => {
  it('a introdução explica a barra de filtros e a comparação com todos', () => {
    expect(lerLanding().querySelector('#painel .intro')!.textContent).toBe(
      'Escolha o recorte na barra de filtros. Todos os números e gráficos do painel mudam juntos, e cada barra mostra também o valor de todos os participantes. As abas seguem as seções do questionário.',
    );
  });
});
