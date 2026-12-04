/**
 * Menu hamburger dell'header nelle pagine statiche (sotto i 75rem).
 * Apre/chiude la nav aggiungendo .site-header--nav-open all'header;
 * i link restano sempre nell'HTML, quindi sono indicizzabili.
 * Nella SPA lo stesso comportamento è in src/app/layout/AppLayout.jsx.
 */
const header = document.querySelector('.site-header');
const toggle = header?.querySelector('.site-nav-toggle');

if (toggle) {
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    header.classList.toggle('site-header--nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  // Un clic su un link dell'header (anche Gioca) chiude il menu
  header.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });

  // Clic fuori dall'header
  document.addEventListener('click', (event) => {
    if (isOpen() && !header.contains(event.target)) setOpen(false);
  });

  // Esc chiude e riporta il focus sul pulsante
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Passando a desktop il pulsante sparisce: il menu non deve restare "aperto"
  window.matchMedia('(min-width: 75rem)').addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}
