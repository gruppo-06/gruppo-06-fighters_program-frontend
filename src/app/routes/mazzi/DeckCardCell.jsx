import FighterCard from '../../../components/FighterCard.jsx';
import Icon from '../../../components/Icon.jsx';

/**
 * Collection card in the deck editor (Figma: MAZZI – card cell).
 * A fighter can be in the deck at most once: when it already is, the cell
 * shows a remove button and a disabled add button; otherwise it shows an
 * "Aggiungi" button or the reason why the card cannot be added.
 *
 * TODO: when the card is composed in layers (illustration, faction frame, …)
 * only <FighterCard> needs to be replaced here; the rest of the cell stays the same.
 *
 * @param {object} card
 * @param {number} inDeck          copies already in the deck (0 or 1)
 * @param {string|null} blockReason  reason why the card cannot be added (null = it can)
 */
export default function DeckCardCell({ card, inDeck, blockReason, onAdd, onRemove }) {
  const canAdd = blockReason === null;

  const classes = ['deck-cell', inDeck > 0 && 'is-in-deck', !card.owned && 'is-missing']
    .filter(Boolean)
    .join(' ');

  let action;
  if (inDeck > 0) {
    action = (
      <div className="deck-stepper deck-stepper--cell">
        <button
          type="button"
          className="deck-stepper__button"
          onClick={onRemove}
          aria-label={`Togli ${card.name} dal mazzo`}
        >
          <Icon name="minus" size={16} />
        </button>
        <button
          type="button"
          className="deck-stepper__button"
          onClick={onAdd}
          disabled={!canAdd}
          aria-label={`Aggiungi ${card.name} al mazzo`}
          title={blockReason ?? undefined}
        >
          <Icon name="plus" size={16} />
        </button>
      </div>
    );
  } else if (canAdd) {
    action = (
      <button
        type="button"
        className="button deck-cell__add"
        onClick={onAdd}
        aria-label={`Aggiungi ${card.name} al mazzo`}
      >
        <Icon name="plus" size={14} />
        Aggiungi
      </button>
    );
  } else {
    action = <p className="deck-cell__reason">{blockReason}</p>;
  }

  return (
    <li className={classes}>
      <FighterCard fighter={card} owned={card.owned} className="deck-cell__card" />
      {action}
    </li>
  );
}
