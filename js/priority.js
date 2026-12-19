(() => {
  const button = document.querySelector('#toggle-nav');
  const nav = document.querySelector('#mobile-nav');
  function showMenu(open) {
    nav.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }
  button.addEventListener('click', () => showMenu(nav.hidden));
  nav.addEventListener('click', () => showMenu(false));
  document.addEventListener('click', event => {
    if (!button.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !nav.hidden) {
      showMenu(false);
      button.focus();
    }
  });
  window.matchMedia('(min-width: 960px)').addEventListener('change', () => showMenu(false));
})();
