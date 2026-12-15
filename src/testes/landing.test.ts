import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';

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
    const semFoto = hero.cloneNode(true) as Element;
    semFoto.querySelector('figure')!.remove();
    expect(semFoto.textContent).not.toMatch(/\d/);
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

  it('seção em faixa névoa, sem padding-top zerado', () => {
    expect(secao().hasAttribute('style')).toBe(false);
    expect(secao().classList.contains('faixa')).toBe(true);
    expect(lerLanding().querySelector('style')!.textContent).toContain('.faixa{background:var(--nevoa)}');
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

describe('seção do painel', () => {
  it('a introdução explica a barra de filtros e a comparação com todos', () => {
    expect(lerLanding().querySelector('#painel .intro')!.textContent).toBe(
      'Escolha o recorte na barra de filtros. Todos os números e gráficos do painel mudam juntos, e cada barra mostra também o valor de todos os participantes. As abas seguem as seções do questionário.',
    );
  });
});
