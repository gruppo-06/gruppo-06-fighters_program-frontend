/**
 * Area scorrevole in verticale senza la barra del browser: in alto e in basso
 * una sfumatura e una freccia compaiono solo se c'è altro contenuto da quella parte.
 * Rotellina, tastiera e scorrimento col dito continuano a funzionare.
 *
 * L'altezza massima si dà da CSS al viewport, es.:
 *   .mia-lista .scroll-area__viewport { max-height: 20rem; }
 * Il colore delle sfumature segue lo sfondo: impostalo con --scroll-area-bg.
 *
 * @param {string} label  cosa scorre, per le frecce (es. "la cronaca" → "Scorri la cronaca verso il basso")
 * @param {{ current: HTMLElement|null }} [viewportRef]  ref all'elemento che scorre (es. per scrollTop)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import './ScrollArea.css';

// Quanto scorre un clic sulla freccia, in proporzione all'altezza visibile
const STEP = 0.8;

export default function ScrollArea({ label, className = '', viewportRef, children }) {
  const ownRef = useRef(null);
  const [edges, setEdges] = useState({ up: false, down: false });

  const setViewport = useCallback(
    (node) => {
      ownRef.current = node;
      if (viewportRef) viewportRef.current = node;
    },
    [viewportRef],
  );

  const update = useCallback(() => {
    const viewport = ownRef.current;
    if (!viewport) return;
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const up = scrollTop > 1;
    const down = scrollTop + clientHeight < scrollHeight - 1;
    setEdges((prev) => (prev.up === up && prev.down === down ? prev : { up, down }));
  }, []);

  // Ricalcola quando cambia la misura dell'area o del contenuto (filtri, immagini caricate)
  useEffect(() => {
    const viewport = ownRef.current;
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    for (const child of viewport.children) observer.observe(child);
    update();
    return () => observer.disconnect();
  }, [update, children]);

  function scrollBy(direction) {
    const viewport = ownRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollBy({
      top: direction * viewport.clientHeight * STEP,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  const classes = ['scroll-area', edges.up && 'can-up', edges.down && 'can-down', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <div ref={setViewport} className="scroll-area__viewport" onScroll={update}>
        {children}
      </div>
      <button
        type="button"
        className="scroll-area__arrow scroll-area__arrow--up"
        onClick={() => scrollBy(-1)}
        aria-label={`Scorri ${label} verso l'alto`}
        tabIndex={edges.up ? 0 : -1}
        aria-hidden={!edges.up}
      >
        <Icon name="chevron-down" size={20} />
      </button>
      <button
        type="button"
        className="scroll-area__arrow scroll-area__arrow--down"
        onClick={() => scrollBy(1)}
        aria-label={`Scorri ${label} verso il basso`}
        tabIndex={edges.down ? 0 : -1}
        aria-hidden={!edges.down}
      >
        <Icon name="chevron-down" size={20} />
      </button>
    </div>
  );
}
