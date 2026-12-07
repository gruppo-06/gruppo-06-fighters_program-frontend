/**
 * Gruppo di card selezionabili (radio nascosti dentro le label) con legenda
 * numerata: è un passo del pannello "Nuova partita" della pagina Sfide.
 */
import Icon from '../../../components/Icon.jsx';
import './ChoiceGroup.css';

/**
 * @param {number} step  numero del passo mostrato accanto alla legenda
 * @param {string} legend
 * @param {string} name  nome del gruppo di radio (useId)
 * @param {{ value: string, label: string, hint?: string, icon?: string }[]} options
 * @param {'auto'|2} [columns='auto']  'auto' riempie la riga, 2 = due colonne da 30rem
 */
export default function ChoiceGroup({
  step,
  legend,
  name,
  options,
  value,
  onChange,
  disabled = false,
  columns = 'auto',
}) {
  return (
    <fieldset className="choice-group" disabled={disabled}>
      <legend className="choice-group__legend">
        <span className="choice-group__step" aria-hidden="true">
          {step}
        </span>
        {legend}
      </legend>
      <div className={`choice-group__options choice-group__options--${columns}`}>
        {options.map((option) => (
          <label key={option.value} className="choice-card">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.icon && (
              <span className="choice-card__icon">
                <Icon name={option.icon} size={22} />
              </span>
            )}
            <span className="choice-card__text">
              <span className="choice-card__label">{option.label}</span>
              {option.hint && <span className="choice-card__hint">{option.hint}</span>}
            </span>
            <span className="choice-card__check" aria-hidden="true">
              <Icon name="check" size={14} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
