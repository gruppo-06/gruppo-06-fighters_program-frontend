/**
 * Pannello "Nuova partita" della pagina Sfide: mazzo, modalità e avversario
 * in tre passi, con un solo pulsante che avvia la partita rapida o invia la sfida.
 * Il mazzo scelto vive in Sfide (serve anche per accettare le sfide ricevute).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../../components/Icon.jsx';
import { ApiError, api } from '../../../services/api.js';
import { NEW_DECK_ID } from '../mazzi/deckRules.js';
import ChoiceGroup from './ChoiceGroup.jsx';
import {
  NICKNAME_MAX,
  NICKNAME_MIN,
  OPPONENT,
  canSubmit,
  initialOpponent,
  submitLabel,
  summary,
} from './newMatch.js';
import './NewMatchPanel.css';

const ACTION_ERROR = 'Operazione non riuscita. Riprova più tardi.';
const ADVANCED_DISABLED_MESSAGE = 'The advanced mode is not enabled';

const MODE_OPTIONS = [
  { value: 'BASE', label: 'Base', hint: 'Solo attacco e difesa', icon: 'cards' },
  {
    value: 'ADVANCED',
    label: 'Avanzata',
    hint: 'Velocità, schivata, colpi critici e carte effetto',
    icon: 'star',
  },
];

const OPPONENT_OPTIONS = [
  {
    value: OPPONENT.RANDOM,
    label: 'Casuale',
    hint: 'Troviamo noi un avversario: la partita parte subito',
    icon: 'search',
  },
  {
    value: OPPONENT.FRIEND,
    label: 'Sfida un amico',
    hint: 'Invii la sfida e giocate quando la accetta',
    icon: 'arrow-right',
  },
];

function quickMatchErrorMessage(error) {
  if (!(error instanceof ApiError)) return ACTION_ERROR;
  if (error.status === 409) return 'Nessun avversario disponibile al momento, riprova tra poco';
  if (error.status === 400) return error.message;
  if (error.status === 422) return 'Il mazzo non è valido';
  return ACTION_ERROR;
}

function challengeErrorMessage(error) {
  if (!(error instanceof ApiError)) return ACTION_ERROR;
  if (error.status === 404) return 'Giocatore non trovato';
  if (error.status === 400 && error.message === ADVANCED_DISABLED_MESSAGE) {
    return 'La modalità avanzata non è attiva sul server';
  }
  if (error.status === 400) return 'Non puoi sfidare te stesso';
  if (error.status === 422) return error.message;
  return ACTION_ERROR;
}

export default function NewMatchPanel({
  decks,
  deckId,
  onDeckChange,
  initialNickname,
  onChallengeSent,
}) {
  const navigate = useNavigate();
  const titleId = useId();
  const deckName = useId();
  const modeName = useId();
  const opponentName = useId();
  const nicknameId = useId();
  const nicknameRef = useRef(null);
  // Il campo nickname prende il focus solo quando lo apre il giocatore, non al caricamento
  const focusNickname = useRef(false);
  const [mode, setMode] = useState('BASE');
  const [opponent, setOpponent] = useState(() => initialOpponent(initialNickname));
  const [nickname, setNickname] = useState(initialNickname);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (opponent === OPPONENT.FRIEND && focusNickname.current) {
      focusNickname.current = false;
      nicknameRef.current?.focus();
    }
  }, [opponent]);

  function chooseOpponent(value) {
    focusNickname.current = value === OPPONENT.FRIEND;
    setOpponent(value);
    setFeedback(null);
  }

  const deck = decks?.find((item) => String(item.id) === deckId);
  const modeLabel = MODE_OPTIONS.find((option) => option.value === mode).label;
  const ready = canSubmit({ deckId, opponent, nickname });

  async function submit(event) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setFeedback(null);
    if (opponent === OPPONENT.RANDOM) {
      try {
        const match = await api.post('/matches/quick', { deckId: deck.id, mode });
        navigate(`/partita?match=${match.id}`);
      } catch (error) {
        setFeedback({ tone: 'error', text: quickMatchErrorMessage(error) });
        setBusy(false);
      }
      return;
    }
    try {
      const match = await api.post('/matches', {
        opponentNickname: nickname.trim(),
        deckId: deck.id,
        mode,
      });
      setNickname('');
      setFeedback({
        tone: 'success',
        text: `Sfida inviata a @${match.opponentNickname}. La trovi tra le sfide inviate.`,
      });
      onChallengeSent();
    } catch (error) {
      setFeedback({ tone: 'error', text: challengeErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sfide-new" aria-labelledby={titleId}>
      <header className="sfide-new__header">
        <h2 id={titleId} className="sfide-new__title">
          Nuova partita
        </h2>
        <p className="sfide-new__lead">Tre scelte e sei in campo.</p>
      </header>

      {decks === null && <p className="sfide-status">Caricamento dei mazzi…</p>}

      {decks !== null && decks.length === 0 && (
        <div className="sfide-new__empty">
          <Icon name="deck" size={32} />
          <p>Per giocare ti serve un mazzo di carte.</p>
          <Link className="button" to={`/mazzi/${NEW_DECK_ID}`}>
            Crea il tuo primo mazzo
          </Link>
        </div>
      )}

      {decks !== null && decks.length > 0 && (
        <form className="sfide-new__form" onSubmit={submit}>
          <ChoiceGroup
            step={1}
            legend="Mazzo"
            name={deckName}
            options={decks.map((item) => ({
              value: String(item.id),
              label: item.name,
              hint: `${item.cardCount} carte`,
              icon: 'deck',
            }))}
            value={deckId}
            onChange={onDeckChange}
            disabled={busy}
          />
          <ChoiceGroup
            step={2}
            legend="Modalità"
            name={modeName}
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
            disabled={busy}
            columns={2}
          />
          <div className="sfide-new__opponent">
            <ChoiceGroup
              step={3}
              legend="Avversario"
              name={opponentName}
              options={OPPONENT_OPTIONS}
              value={opponent}
              onChange={chooseOpponent}
              disabled={busy}
              columns={2}
            />
            {opponent === OPPONENT.FRIEND && (
              <label className="sfide-new__nickname" htmlFor={nicknameId}>
                <span>Nickname dell&apos;amico</span>
                <span className="sfide-new__nickname-field">
                  <span aria-hidden="true">@</span>
                  <input
                    ref={nicknameRef}
                    id={nicknameId}
                    value={nickname}
                    onChange={(event) => setNickname(event.target.value)}
                    minLength={NICKNAME_MIN}
                    maxLength={NICKNAME_MAX}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={busy}
                    required
                  />
                </span>
              </label>
            )}
          </div>

          <div className="sfide-new__footer">
            <p className="sfide-new__summary">
              {summary({ deckName: deck?.name ?? '', modeLabel, opponent, nickname })}
            </p>
            <button
              className="button button--lg sfide-new__submit"
              type="submit"
              disabled={busy || !ready}
            >
              <Icon name="play" size={20} />
              {submitLabel(opponent, busy)}
            </button>
          </div>

          <div aria-live="polite">
            {feedback && (
              <p
                className={`sfide-feedback sfide-feedback--${feedback.tone}`}
                role={feedback.tone === 'error' ? 'alert' : 'status'}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
