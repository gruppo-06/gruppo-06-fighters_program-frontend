/**
 * Sezione di una funzione non ancora disponibile ("In arrivo").
 * In alto: etichetta "In arrivo" con lucchetto, titolo e descrizione, sempre leggibili.
 * Sotto (se ci sono children): un'anteprima con dati di esempio, oscurata e non
 * cliccabile, con al centro la scritta "In arrivo".
 *
 * @param {1|2} [headingLevel=2]  1 quando la sezione occupa tutta la pagina (es. Pass, Skin)
 */
import { useId } from 'react';
import Icon from './Icon.jsx';
import './Placeholder.css';

export default function Placeholder({ eyebrow, title, description, headingLevel = 2, children }) {
  const titleId = useId();
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <section className="placeholder" aria-labelledby={titleId}>
      <header className="placeholder__header">
        <p className="placeholder__badge">
          <Icon name="lock" size={14} />
          In arrivo
        </p>
        <p className="eyebrow">{eyebrow}</p>
        <Heading id={titleId} className="placeholder__title">
          {title}
        </Heading>
        <p className="placeholder__description">{description}</p>
      </header>

      {children && (
        <div className="placeholder__preview">
          {/* inert: l'anteprima non si può usare e i lettori di schermo la saltano */}
          <div className="placeholder__content" inert>
            {children}
          </div>
          <div className="placeholder__overlay">
            <div className="placeholder__notice">
              <p className="placeholder__notice-label">
                <Icon name="lock" size={22} />
                In arrivo
              </p>
              <p className="placeholder__notice-text">
                Non ancora disponibile · anteprima con dati di esempio
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
