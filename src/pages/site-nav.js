/**
 * Menu hamburger dell'header nelle pagine statiche (sotto i 75rem).
 * Apre/chiude la nav aggiungendo .site-header--nav-open all'header;
 * i link restano sempre nell'HTML, quindi sono indicizzabili.
 * Nella SPA lo stesso comportamento è in src/app/layout/AppLayout.jsx.
 *
 * Gestisce anche la parte destra dell'header. Nell'HTML ci sono "Accedi" e
 * "Registrati"; chi ha già fatto l'accesso vede invece la stessa parte destra
 * dell'area giocatore (AppLayout.jsx + UserMenu.jsx): Gioca, crediti, nickname,
 * avatar ed Esci.
 */
import { currentPlayer, isLoggedIn, logout } from '../services/auth.js';
import '../components/Avatar.css';
import '../components/CreditsPill.css';
import '../components/UserMenu.css';

const credits = new Intl.NumberFormat('it-IT');

/** Crea un elemento con classe e testo (il testo non viene interpretato come HTML). */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function playButton() {
  const link = el('a', 'button');
  link.href = '/app/partita';
  const icon = el('span', 'icon icon--play');
  icon.setAttribute('aria-hidden', 'true');
  link.append(icon, 'Gioca');
  return link;
}

function userMenu(player) {
  const pill = el('span', 'credits-pill');
  const icon = el('span', 'icon icon--credits credits-pill__icon');
  icon.setAttribute('aria-hidden', 'true');
  pill.append(icon, el('span', '', credits.format(player.balance)));
  pill.append(el('span', 'visually-hidden', ' crediti'));

  // Crediti e nickname portano all'area giocatore: dal sito pubblico è l'unico
  // collegamento alle sezioni del gioco (Gioca apre direttamente la partita)
  const account = el('a', 'user-menu__account');
  account.href = '/app';
  account.title = "Vai all'area giocatore";
  account.setAttribute(
    'aria-label',
    `Area giocatore di ${player.nickname}, ${credits.format(player.balance)} crediti`,
  );
  account.append(pill, el('span', 'user-menu__nickname', player.nickname));

  const avatar = el('span', 'avatar');
  avatar.style.setProperty('--avatar-size', '40px');

  const menu = el('div', 'user-menu');
  menu.append(account, avatar, logoutButton('button button--secondary user-menu__logout'));
  return menu;
}

function logoutButton(className) {
  const button = el('button', className, 'Esci');
  button.type = 'button';
  button.addEventListener('click', () => {
    logout();
    window.location.reload();
  });
  return button;
}

/** Su mobile Esci non sta nell'header: va in fondo al menu (nascosto da 48rem, base.css). */
function addLogoutToNav() {
  const list = document.querySelector('#site-nav ul');
  if (!list) return;
  const item = el('li', 'site-nav__logout-item');
  item.append(logoutButton('site-nav__logout'));
  list.append(item);
}

const actions = document.querySelector('.site-header__actions');

if (actions && isLoggedIn()) {
  // Nascosta finché non arrivano nickname e crediti: niente "Accedi" che lampeggia
  actions.style.visibility = 'hidden';
  currentPlayer()
    .then((player) => {
      actions.replaceChildren(playButton(), userMenu(player));
      addLogoutToNav();
    })
    .catch(() => {
      // Token rifiutato (sessione scaduta): restano Accedi e Registrati.
      // Backend non raggiungibile ma sessione valida: almeno Gioca.
      if (isLoggedIn()) actions.replaceChildren(playButton());
    })
    .finally(() => actions.style.removeProperty('visibility'));
}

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
