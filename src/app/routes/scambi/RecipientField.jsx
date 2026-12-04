/**
 * Campo "Scambia con @nickname" con l'elenco dei propri amici (combobox ARIA):
 * si apre al clic sul campo o quando si scrive (da tastiera con freccia giù), filtra mentre si scrive,
 * si usa anche da tastiera (frecce, Invio, Esc). Si può sempre scrivere un nickname non amico.
 */
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import { filterFriends } from './tradeCards.js';
import './RecipientField.css';

/**
 * @param {Array<{ nickname: string }>|null} friends  null finché non arrivano
 * @param {boolean} friendsError  true se l'elenco non si è potuto caricare
 * @param {string|null} error  messaggio di errore del campo
 */
export default function RecipientField({
  ref,
  value,
  onChange,
  friends,
  friendsError,
  error,
  disabled,
}) {
  const inputId = useId();
  const listId = useId();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = friends ? filterFriends(friends, value) : [];
  const activeFriend = matches[active] ?? null;

  function show() {
    setOpen(true);
    setActive(-1);
  }

  function choose(friend) {
    onChange(friend.nickname);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        show();
        return;
      }
      if (matches.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current + step + matches.length) % matches.length);
    } else if (event.key === 'Enter' && open && activeFriend) {
      // Invio sceglie l'amico evidenziato invece di inviare il form
      event.preventDefault();
      choose(activeFriend);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  let panel = null;
  if (friendsError) {
    panel = (
      <p className="recipient__note">
        Non è stato possibile caricare i tuoi amici: scrivi il nickname a mano.
      </p>
    );
  } else if (friends === null) {
    panel = <p className="recipient__note">Caricamento degli amici…</p>;
  } else if (friends.length === 0) {
    panel = (
      <p className="recipient__note">
        Non hai ancora amici. Scrivi il nickname di un giocatore oppure aggiungili nella pagina{' '}
        <Link to="/amici">Amici</Link>.
      </p>
    );
  } else if (matches.length === 0) {
    panel = (
      <p className="recipient__note">
        Nessun amico si chiama così: puoi comunque proporre lo scambio a @{value.trim()}.
      </p>
    );
  }

  return (
    <div className={`recipient ${error ? 'has-error' : ''}`.trim()}>
      <div className="recipient__row">
        <label className="recipient__label" htmlFor={inputId}>
          Scambia con
        </label>
        <div className="recipient__combo">
          <div className="recipient__field">
            <span className="recipient__at" aria-hidden="true">
              @
            </span>
            <input
              ref={ref}
              id={inputId}
              value={value}
              onChange={(event) => {
                onChange(event.target.value);
                setOpen(true);
                setActive(-1);
              }}
              onClick={() => !open && show()}
              onBlur={() => setOpen(false)}
              onKeyDown={handleKeyDown}
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeFriend ? `${listId}-${active}` : undefined}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              placeholder="scegli un amico"
              maxLength={20}
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
            />
          </div>

          {/* Il mousedown non toglie il focus all'input: il clic sceglie prima della chiusura */}
          <div
            className="recipient__popup"
            hidden={!open}
            onMouseDown={(event) => event.preventDefault()}
          >
            {matches.length > 0 && (
              <>
                <p className="recipient__heading" aria-hidden="true">
                  I tuoi amici
                </p>
                <ul
                  id={listId}
                  className="recipient__list"
                  role="listbox"
                  aria-label="I tuoi amici"
                >
                  {matches.map((friend, i) => (
                    <li
                      key={friend.nickname}
                      id={`${listId}-${i}`}
                      className={`recipient__option ${i === active ? 'is-active' : ''}`.trim()}
                      role="option"
                      aria-selected={i === active}
                      onClick={() => choose(friend)}
                      onMouseEnter={() => setActive(i)}
                    >
                      <Avatar size={24} />
                      <span>@{friend.nickname}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {matches.length === 0 && <ul id={listId} role="listbox" hidden />}
            {panel}
          </div>
        </div>
      </div>

      {error && (
        <p id={errorId} className="scambi-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
