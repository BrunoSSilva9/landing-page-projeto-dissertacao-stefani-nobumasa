/** Menu do topo nas telas em que os links não cabem. Sem JavaScript o botão nem aparece. */
export function ligarMenu(nav: HTMLElement): void {
  const botao = nav.querySelector<HTMLButtonElement>('button.nav-menu');
  if (!botao) return;

  const aberto = () => botao.getAttribute('aria-expanded') === 'true';
  const definir = (abrir: boolean) => {
    botao.setAttribute('aria-expanded', String(abrir));
    nav.classList.toggle('aberto', abrir);
  };

  botao.addEventListener('click', () => definir(!aberto()));
  nav.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('a')) definir(false);
  });
  // pointerdown, e não click: no Safari do iPhone, o clique em área sem ação não chega ao documento
  document.addEventListener('pointerdown', (ev) => {
    if (aberto() && !nav.contains(ev.target as Node)) definir(false);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || !aberto()) return;
    definir(false);
    botao.focus();
  });
}
