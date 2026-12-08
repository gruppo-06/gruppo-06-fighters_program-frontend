/** Illustrazione di sfondo in cima a ogni pagina, come l'hero del sito pubblico. */
const BACKDROPS = {
  '': 'backgrounds/home',
  negozio: 'backgrounds/negozio',
  skin: 'backgrounds/negozio',
  collezione: 'backgrounds/collezione',
  mazzi: 'home/componi-il-tuo-mazzo',
  sfide: 'backgrounds/sfide',
  amici: 'backgrounds/amici',
  scambi: 'backgrounds/scambi',
  trofei: 'backgrounds/trofei',
  pass: 'backgrounds/trofei',
};

export function backdropFor(pathname) {
  const section = pathname.split('/')[1] ?? '';
  const image = BACKDROPS[section];
  return image ? `/images/${image}.webp` : null;
}
