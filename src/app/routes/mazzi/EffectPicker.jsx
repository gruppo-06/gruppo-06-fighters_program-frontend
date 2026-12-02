import FighterCard from '../../../components/FighterCard.jsx';
import Tag from '../../../components/Tag.jsx';
import { toEffectCard } from '../../../services/cards.js';
import { EFFECTS_PER_DECK } from './deckRules.js';

/**
 * Sezione del mazzo con le carte effetto: si scelgono esattamente EFFECTS_PER_DECK
 * carte tra quelle possedute. In partita vengono mescolate tra i fighter.
 *
 * @param {object[]} owned      carte effetto possedute (GET /me/effect-cards)
 * @param {string[]} selected   codici delle carte effetto nel mazzo
 * @param {(code: string) => void} onToggle
 */
export default function EffectPicker({ owned, selected, onToggle }) {
  const isFull = selected.length >= EFFECTS_PER_DECK;

  return (
    <section className="deck-effects" aria-labelledby="deck-effects-title">
      <header className="deck-collection__header">
        <div>
          <p className="eyebrow">Passo 2 · Scegli le carte effetto</p>
          <h2 id="deck-effects-title" className="deck-collection__title">
            Carte effetto
          </h2>
        </div>
        <Tag tone={selected.length === EFFECTS_PER_DECK ? 'success' : 'alert'}>
          {selected.length}/{EFFECTS_PER_DECK} scelte
        </Tag>
      </header>
      <p className="deck-effects__hint">
        Nelle partite avanzate le carte effetto vengono mescolate tra i fighter: quando escono si
        attivano sul fighter che entra subito dopo.
      </p>

      {owned.length === 0 ? (
        <p className="deck-empty">Non possiedi ancora carte effetto.</p>
      ) : (
        <ul className="deck-grid deck-effects__grid" role="list">
          {owned.map((effect) => {
            const isSelected = selected.includes(effect.code);
            const isBlocked = !isSelected && isFull;
            return (
              <li
                key={effect.code}
                className={`deck-cell ${isSelected ? 'is-in-deck' : ''} ${isBlocked ? 'is-maxed' : ''}`.trim()}
              >
                <FighterCard fighter={toEffectCard(effect)} />
                <button
                  type="button"
                  className={`button ${isSelected ? 'button--secondary' : ''}`.trim()}
                  aria-pressed={isSelected}
                  disabled={isBlocked}
                  onClick={() => onToggle(effect.code)}
                >
                  {isSelected ? 'Togli dal mazzo' : isBlocked ? 'Già 2 scelte' : 'Metti nel mazzo'}
                  <span className="visually-hidden"> {effect.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
