/** Illustrazione di sfondo in cima a ogni pagina, come l'hero del sito pubblico. */
const BACKDROPS = {
  '': 'hero',
  negozio: 'apri-pacchetti',
  skin: 'apri-pacchetti',
  collezione: 'hero',
  mazzi: 'componi-il-tuo-mazzo',
  sfide: 'sfida-i-giocatori',
  amici: 'sfida-i-giocatori',
  scambi: 'scambia-carte',
  trofei: 'sblocca-trofei',
  pass: 'sblocca-trofei',
};

export function backdropFor(pathname) {
  const section = pathname.split('/')[1] ?? '';
  const image = BACKDROPS[section];
  return image ? `/images/home/${image}.webp` : null;
}
