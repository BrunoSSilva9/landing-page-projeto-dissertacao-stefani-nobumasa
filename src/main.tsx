import { ligarInclinacao } from './cena/inclinar';
import type { Dados } from './dados/tipos';
import { ligarMenu } from './menu';

ligarInclinacao(document.querySelectorAll<HTMLElement>('.secoes a'));

const nav = document.querySelector('nav');
if (nav) ligarMenu(nav);

const LINK_LOOKER = 'https://lookerstudio.google.com/reporting/72a9f9d2-124d-4750-a26b-23561b958013';

async function montar(alvo: HTMLElement) {
  alvo.textContent = 'Carregando o painel…';
  try {
    const [{ createRoot }, { createElement }, { default: Painel }, { default: dados }] = await Promise.all([
      import('react-dom/client'),
      import('react'),
      import('./painel/Painel'),
      import('./dados/painel.json'),
    ]);
    alvo.textContent = '';
    createRoot(alvo).render(createElement(Painel, { dados: dados as unknown as Dados }));
  } catch {
    alvo.innerHTML =
      `Não foi possível carregar o painel. Use o <a href="${LINK_LOOKER}" target="_blank" rel="noopener">link do Looker Studio</a> abaixo.`;
  }
}

// O painel só é baixado quando a pessoa se aproxima da seção.
const alvo = document.getElementById('painel-app');
if (alvo) {
  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          observador.disconnect();
          void montar(alvo);
        }
      },
      { rootMargin: '800px' },
    );
    observador.observe(alvo);
  } else {
    void montar(alvo);
  }
}

// A abertura em pontos: os textos já estão no HTML; o desenho chega depois.
const cena = document.querySelector<HTMLElement>('.cena');
if (cena) {
  void Promise.all([import('./cena/iniciar'), import('./dados/painel.json')])
    .then(([{ iniciarCena }, { default: dados }]) => iniciarCena(cena, dados as unknown as Dados))
    .catch(() => {}); // sem o desenho, a página continua completa
}
