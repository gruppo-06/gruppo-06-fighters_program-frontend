/** Scambi tra giocatori: proponi uno scambio, scambi ricevuti e inviati. */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FighterCard from '../../components/FighterCard.jsx';
import Icon from '../../components/Icon.jsx';
import ScrollArea from '../../components/ScrollArea.jsx';
import SearchField from '../../components/SearchField.jsx';
import Tag from '../../components/Tag.jsx';
import { ApiError, api } from '../../services/api.js';
import { toFighter } from '../../services/cards.js';
import {
  actionErrorMessage,
  filterCards,
  offerableCards,
  proposeError,
  requestableCards,
  setCardQuantity,
  tradeRequestBody,
  validateTrade,
} from './scambi/tradeCards.js';
import RecipientField from './scambi/RecipientField.jsx';
import './Scambi.css';

const INCOMING_POLL_MS = 10_000;

// Conferma mostrata sotto lo scambio dopo un'azione riuscita
const ACTION_DONE = {
  accept: (trade) =>
    `Scambio con @${trade.senderNickname} concluso: le carte sono già nella tua collezione.`,
  decline: (trade) => `Hai rifiutato lo scambio di @${trade.senderNickname}.`,
  cancel: (trade) => `Proposta a @${trade.recipientNickname} annullata.`,
};
const LOAD_ERROR = 'Impossibile caricare gli scambi. Riprova più tardi.';

const STATUS_TAGS = {
  PENDING: { label: 'In attesa', tone: 'outline' },
  ACCEPTED: { label: 'Accettato', tone: 'success' },
  DECLINED: { label: 'Rifiutato', tone: 'alert' },
  CANCELLED: { label: 'Annullato', tone: 'neutral' },
};

const dateFormatter = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' });
const formatDate = (value) => dateFormatter.format(new Date(value));

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export default function Scambi() {
  const [searchParams] = useSearchParams();
  // Carta già scelta da Collezione → "Proponi scambio": da offrire o da chiedere
  const prefill = { offer: searchParams.get('offri'), request: searchParams.get('chiedi') };
  const prefillNickname = searchParams.get('destinatario') ?? '';

  // null finché non arrivano le risposte del backend
  const [catalog, setCatalog] = useState(null);
  const [collection, setCollection] = useState(null);
  const [friends, setFriends] = useState(null);
  const [friendsError, setFriendsError] = useState(false);
  const [incoming, setIncoming] = useState(null);
  const [outgoing, setOutgoing] = useState(null);
  const [loadError, setLoadError] = useState(false);
  // Esito dell'ultima azione su uno scambio, mostrato sotto la sua riga: { tradeId, tone, text }
  const [actionResult, setActionResult] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // In caso di errore la lista resta vuota e compare l'avviso generale
  const loadInto = useCallback(
    (path, setter, pick = (data) => data) =>
      api.get(path).then(
        (data) => setter(pick(data)),
        () => {
          setter([]);
          setLoadError(true);
        },
      ),
    [],
  );

  const loadCollection = useCallback(
    () => loadInto('/me/collection?size=100', setCollection, (page) => page.content),
    [loadInto],
  );

  const loadTrades = useCallback(
    () =>
      Promise.all([
        loadInto('/trades/incoming', setIncoming),
        loadInto('/trades/outgoing', setOutgoing),
      ]),
    [loadInto],
  );

  useEffect(() => {
    loadInto('/cards?size=100', setCatalog, (page) => page.content);
    loadCollection();
    loadTrades();
    // Gli amici servono solo come suggerimenti: se non arrivano il nickname si scrive a mano
    api.get('/me/friends').then(setFriends, () => setFriendsError(true));
  }, [loadInto, loadCollection, loadTrades]);

  useEffect(() => {
    const id = setInterval(() => loadInto('/trades/incoming', setIncoming), INCOMING_POLL_MS);
    return () => clearInterval(id);
  }, [loadInto]);

  // Carte del catalogo per codice: le righe degli scambi hanno solo codice e nome
  const cardByCode = useMemo(
    () => new Map((catalog ?? []).map((card) => [card.code, card])),
    [catalog],
  );

  async function runAction(trade, action) {
    const where = { tradeId: trade.id, section: action === 'cancel' ? 'outgoing' : 'incoming' };
    setBusyId(trade.id);
    setActionResult(null);
    try {
      await api.post(`/trades/${trade.id}/${action}`);
      setActionResult({ ...where, tone: 'success', text: ACTION_DONE[action](trade) });
    } catch (error) {
      const status = error instanceof ApiError ? error.status : null;
      setActionResult({ ...where, tone: 'error', text: actionErrorMessage(status, action) });
    } finally {
      setBusyId(null);
      // Accettare uno scambio cambia la collezione; annullarlo libera copie impegnate
      loadTrades();
      loadCollection();
    }
  }

  const accept = (trade) => runAction(trade, 'accept');
  const decline = (trade) => runAction(trade, 'decline');
  const cancel = (trade) => runAction(trade, 'cancel');

  const resultMessage = () => (
    <p
      className={actionResult.tone === 'error' ? 'scambi-error' : 'scambi-success'}
      role={actionResult.tone === 'error' ? 'alert' : 'status'}
    >
      {actionResult.text}
    </p>
  );

  // Esito sotto la riga dello scambio a cui si riferisce...
  const resultFor = (trade) => actionResult?.tradeId === trade.id && resultMessage();

  // ...oppure in cima alla lista, se la riga non c'è più (accettato o rifiutato esce dai ricevuti)
  const resultAbove = (section, trades) =>
    actionResult?.section === section &&
    trades !== null &&
    !trades.some((trade) => trade.id === actionResult.tradeId) &&
    resultMessage();

  const formReady = catalog !== null && collection !== null;

  return (
    <div className="container scambi">
      <h1 className="scambi-title">Scambi</h1>

      {loadError && (
        <p className="scambi-alert" role="alert">
          {LOAD_ERROR}
        </p>
      )}

      {/* ---------- Proponi uno scambio ---------- */}
      <section className="scambi-section" aria-labelledby="propose-title">
        <h2 id="propose-title" className="scambi-section__title">
          Proponi uno scambio
        </h2>
        <p className="scambi-hint">
          Offri alcune tue carte in cambio di carte di un altro giocatore, anche in quantità
          diverse. Lo scambio si conclude solo se il destinatario lo accetta.
        </p>
        {!formReady ? (
          <p className="scambi-status">Caricamento delle carte…</p>
        ) : (
          <TradeForm
            catalog={catalog}
            collection={collection}
            friends={friends}
            friendsError={friendsError}
            initialNickname={prefillNickname}
            prefill={prefill}
            onSent={loadTrades}
          />
        )}
      </section>

      {/* ---------- Scambi ricevuti ---------- */}
      <section className="scambi-section" aria-labelledby="incoming-title">
        <h2 id="incoming-title" className="scambi-section__title">
          Scambi ricevuti
        </h2>
        {resultAbove('incoming', incoming)}
        <TradeList
          trades={incoming}
          emptyText="Nessuno scambio ricevuto in attesa."
          renderItem={(trade) => (
            <li key={trade.id} className="scambi-row">
              <TradeSummary
                title={`@${trade.senderNickname} ti propone uno scambio`}
                trade={trade}
                youGive={trade.requested}
                youGet={trade.offered}
                cardByCode={cardByCode}
              />
              <div className="scambi-row__actions">
                <button
                  className="button"
                  type="button"
                  disabled={busyId === trade.id}
                  onClick={() => accept(trade)}
                >
                  Accetta
                </button>
                <button
                  className="button button--secondary"
                  type="button"
                  disabled={busyId === trade.id}
                  onClick={() => decline(trade)}
                >
                  Rifiuta
                </button>
              </div>
              {resultFor(trade)}
            </li>
          )}
        />
      </section>

      {/* ---------- Scambi inviati ---------- */}
      <section className="scambi-section" aria-labelledby="outgoing-title">
        <h2 id="outgoing-title" className="scambi-section__title">
          Scambi inviati
        </h2>
        {resultAbove('outgoing', outgoing)}
        <TradeList
          trades={outgoing}
          emptyText="Nessuno scambio inviato."
          renderItem={(trade) => (
            <li key={trade.id} className="scambi-row">
              <TradeSummary
                title={`Proposta a @${trade.recipientNickname}`}
                trade={trade}
                youGive={trade.offered}
                youGet={trade.requested}
                cardByCode={cardByCode}
              />
              {trade.status === 'PENDING' && (
                <div className="scambi-row__actions">
                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={busyId === trade.id}
                    onClick={() => cancel(trade)}
                  >
                    Annulla
                  </button>
                </div>
              )}
              {resultFor(trade)}
            </li>
          )}
        />
      </section>
    </div>
  );
}

function TradeForm({
  catalog,
  collection,
  friends,
  friendsError,
  initialNickname,
  prefill,
  onSent,
}) {
  const nicknameRef = useRef(null);
  const offeredRef = useRef(null);
  const requestedRef = useRef(null);
  const offerable = useMemo(() => offerableCards(collection), [collection]);
  const requestable = useMemo(() => requestableCards(catalog, collection), [catalog, collection]);

  const [nickname, setNickname] = useState(initialNickname);
  const [offered, setOffered] = useState(() => prefilledItems(offerable, prefill.offer));
  const [requested, setRequested] = useState(() =>
    prefilledItems(requestable.available, prefill.request),
  );
  const [busy, setBusy] = useState(false);
  // Errori per campo: nickname, offered, requested, form (riguarda tutto lo scambio)
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(null);

  // Correggendo un campo il suo errore sparisce
  function edit(field, setter) {
    return (value) => {
      setter(value);
      setSuccess(null);
      setErrors((current) =>
        current[field] || current.form
          ? Object.fromEntries(
              Object.entries(current).filter(([key]) => key !== field && key !== 'form'),
            )
          : current,
      );
    };
  }

  // Porta l'attenzione sul primo punto da correggere
  function focusFirst(found) {
    // In alto, con lo spazio per la navbar fissa (scroll-margin-top in Scambi.css)
    const reveal = (element) => element?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (found.nickname) {
      nicknameRef.current?.focus({ preventScroll: true });
      reveal(nicknameRef.current);
    } else if (found.offered) reveal(offeredRef.current);
    else if (found.requested) reveal(requestedRef.current);
  }

  async function submit(event) {
    event.preventDefault();
    setSuccess(null);
    const found = validateTrade(nickname, offered, requested);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirst(found);
      return;
    }

    setBusy(true);
    try {
      const trade = await api.post('/trades', tradeRequestBody(nickname, offered, requested));
      setNickname('');
      setOffered([]);
      setRequested([]);
      setSuccess(
        `Scambio proposto a @${trade.recipientNickname}: lo trovi in "Scambi inviati" finché non risponde.`,
      );
      onSent();
    } catch (error) {
      const { field, text } =
        error instanceof ApiError
          ? proposeError(error.status, error.message, nickname)
          : proposeError(null, '', nickname);
      const serverErrors = { [field]: text };
      setErrors(serverErrors);
      focusFirst(serverErrors);
    } finally {
      setBusy(false);
    }
  }

  const errorCount = ['nickname', 'offered', 'requested'].filter((field) => errors[field]).length;

  return (
    <form className="scambi-form" onSubmit={submit} noValidate>
      <RecipientField
        ref={nicknameRef}
        value={nickname}
        onChange={edit('nickname', setNickname)}
        friends={friends}
        friendsError={friendsError}
        error={errors.nickname ?? null}
        disabled={busy}
      />

      <div className="scambi-sides">
        <CardPicker
          ref={offeredRef}
          title="Offri"
          hint="Le tue carte"
          options={offerable}
          items={offered}
          onChange={edit('offered', setOffered)}
          error={errors.offered ?? null}
          disabled={busy}
          emptyOptions={
            <>
              Non possiedi ancora carte da offrire. Trovane nel <Link to="/negozio">Negozio</Link>.
            </>
          }
        />
        <CardPicker
          ref={requestedRef}
          title="Chiedi"
          hint="Carte del catalogo"
          options={requestable.available}
          items={requested}
          onChange={edit('requested', setRequested)}
          error={errors.requested ?? null}
          disabled={busy}
          note={
            requestable.unavailable > 0
              ? `${requestable.unavailable} carte del catalogo non si possono ancora chiedere: il server non ne fornisce l'identificativo.`
              : null
          }
        />
      </div>

      <div className="scambi-submit">
        <button className="button button--lg" type="submit" disabled={busy}>
          {busy ? 'Invio in corso…' : 'Proponi lo scambio'}
        </button>
        {errorCount > 0 && (
          <p className="scambi-error">
            {errorCount === 1
              ? 'Correggi il punto evidenziato per proporre lo scambio.'
              : `Correggi i ${errorCount} punti evidenziati per proporre lo scambio.`}
          </p>
        )}
        {errors.form && (
          <p className="scambi-error" role="alert">
            {errors.form}
          </p>
        )}
        {success && (
          <p className="scambi-success" role="status">
            {success}
          </p>
        )}
      </div>
    </form>
  );
}

/** Riga iniziale di un lato dello scambio, se il codice passato nell'URL è tra le opzioni. */
function prefilledItems(options, code) {
  const card = code && options.find((option) => option.code === code);
  return card ? [{ ...card, quantity: 1 }] : [];
}

/**
 * Scelta delle carte di un lato dello scambio, tutta visiva:
 * in alto le carte scelte in grande, con le copie da scambiare;
 * sotto la griglia delle carte disponibili: un tocco aggiunge una copia.
 */
function CardPicker({
  ref,
  title,
  hint,
  options,
  items,
  onChange,
  error,
  disabled,
  emptyOptions,
  note,
}) {
  const errorId = useId();
  const [query, setQuery] = useState('');
  const fighters = useMemo(
    () => new Map(options.map((option) => [option.cardId, toFighter(option.card)])),
    [options],
  );

  const chosen = new Map(items.map((item) => [item.cardId, item.quantity]));
  const visible = filterCards(options, query);
  const totalCopies = items.reduce((sum, item) => sum + item.quantity, 0);
  const change = (option, quantity) => onChange(setCardQuantity(items, option, quantity));
  const isFull = (option, count) => option.max != null && count >= option.max;

  return (
    <fieldset
      ref={ref}
      className={`scambi-picker ${error ? 'has-error' : ''}`.trim()}
      disabled={disabled}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="scambi-picker__title">
        {title} <span className="scambi-picker__hint">· {hint}</span>
      </legend>
      {error && (
        <p id={errorId} className="scambi-error" role="alert">
          {' '}
          {error}{' '}
        </p>
      )}

      {/* ---------- Carte scelte---------- */}
      <div className="scambi-chosen">
        <p className="scambi-chosen__label" aria-live="polite">
          Carte scelte · {plural(totalCopies, 'copia', 'copie')}
        </p>
        {items.length === 0 ? (
          // Segnaposto grande quanto una carta scelta col suo stepper: l'altezza non cambia
          <div className="scambi-chosen__item scambi-chosen__empty">
            <div className="scambi-chosen__placeholder" aria-hidden="true">
              <Icon name="plus" size={32} />
            </div>
            <p className="scambi-chosen__empty-text">Scegli una carta qui sotto per aggiungerla.</p>
          </div>
        ) : (
          <ul className="scambi-chosen__list" role="list">
            {items.map((item) => (
              <li key={item.cardId} className="scambi-chosen__item">
                <div className="scambi-chosen__card">
                  <FighterCard fighter={fighters.get(item.cardId) ?? toFighter(item.card)} />
                  <span className="scambi-count-badge" aria-hidden="true">
                    × {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="scambi-chosen__remove"
                    onClick={() => change(item, 0)}
                    aria-label={`Togli ${item.name} dallo scambio`}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
                <div className="scambi-stepper">
                  <button
                    type="button"
                    className="scambi-stepper__button"
                    onClick={() => change(item, item.quantity - 1)}
                    aria-label={`Togli una copia di ${item.name}`}
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <span className="scambi-stepper__count">
                    <span aria-hidden="true">{item.quantity}</span>
                    <span className="visually-hidden">
                      {plural(item.quantity, 'copia', 'copie')} di {item.name}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="scambi-stepper__button"
                    onClick={() => change(item, item.quantity + 1)}
                    disabled={isFull(item, item.quantity)}
                    aria-label={`Aggiungi una copia di ${item.name}`}
                    title={isFull(item, item.quantity) ? 'Non hai altre copie' : undefined}
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ---------- Carte disponibili ---------- */}
      {options.length === 0 ? (
        <p className="scambi-empty">{emptyOptions ?? 'Nessuna carta disponibile.'}</p>
      ) : (
        <div className="scambi-pool">
          <SearchField
            label={`Cerca tra le carte (${title})`}
            placeholder="Cerca per nome o codice…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {visible.length === 0 ? (
            <p className="scambi-status">Nessuna carta trovata.</p>
          ) : (
            <ScrollArea label={`le carte (${title})`} className="scambi-pool__scroll">
              <ul className="scambi-pool__grid" role="list">
                {visible.map((option) => {
                  const count = chosen.get(option.cardId) ?? 0;
                  const full = isFull(option, count);
                  const classes = ['scambi-pool__item', count > 0 && 'is-chosen', full && 'is-full']
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <li key={option.cardId} className={classes}>
                      <div className="scambi-pool__card">
                        <FighterCard fighter={fighters.get(option.cardId)} />
                        {count > 0 && (
                          <span className="scambi-count-badge" aria-hidden="true">
                            × {count}
                          </span>
                        )}
                        <button
                          type="button"
                          className="scambi-pool__add"
                          onClick={() => change(option, count + 1)}
                          disabled={full}
                          aria-label={
                            full
                              ? `${option.name}: tutte le copie sono già nello scambio`
                              : `Aggiungi una copia di ${option.name}`
                          }
                        >
                          {!full && <Icon name="plus" size={28} className="scambi-pool__plus" />}
                        </button>
                      </div>
                      {option.max != null && (
                        <p className="scambi-pool__caption">
                          {count > 0 ? `${count} di ${option.max}` : `Ne hai ${option.max}`}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </ScrollArea>
          )}
        </div>
      )}

      {note && <p className="scambi-picker__note">{note}</p>}
    </fieldset>
  );
}

/** Intestazione di una riga: chi, quando, stato, e le carte dei due lati dal punto di vista del giocatore. */
function TradeSummary({ title, trade, youGive, youGet, cardByCode }) {
  const status = STATUS_TAGS[trade.status] ?? { label: trade.status, tone: 'neutral' };
  return (
    <div className="scambi-row__info">
      <p className="scambi-row__title">
        {title} <Tag tone={status.tone}>{status.label}</Tag>
      </p>
      <p className="scambi-row__meta">{formatDate(trade.createdAt)}</p>
      <div className="scambi-row__sides">
        <TradeCards label="Dai" cards={youGive} cardByCode={cardByCode} />
        <span className="scambi-row__arrow" aria-hidden="true">
          ⇄
        </span>
        <TradeCards label="Ricevi" cards={youGet} cardByCode={cardByCode} />
      </div>
    </div>
  );
}

/** Le carte di un lato di uno scambio, in miniatura; testo se la carta non è nel catalogo. */
function TradeCards({ label, cards, cardByCode }) {
  return (
    <div className="scambi-cards">
      <p className="scambi-cards__label">{label}</p>
      <ul className="scambi-cards__list" role="list">
        {cards.map((card) => {
          const catalogCard = cardByCode.get(card.code);
          return (
            <li key={card.cardId} className="scambi-card">
              {catalogCard ? (
                <div className="scambi-card__thumb">
                  <FighterCard fighter={toFighter(catalogCard)} />
                  <span className="scambi-count-badge" aria-hidden="true">
                    × {card.quantity}
                  </span>
                  <span className="visually-hidden">
                    {plural(card.quantity, 'copia', 'copie')} di {card.name}
                  </span>
                </div>
              ) : (
                <p className="scambi-card__text">
                  × {card.quantity} {card.name}{' '}
                  <span className="scambi-card__code">{card.code}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TradeList({ trades, emptyText, renderItem }) {
  if (trades === null) {
    return <p className="scambi-status">Caricamento…</p>;
  }
  if (trades.length === 0) {
    return <p className="scambi-empty">{emptyText}</p>;
  }
  return (
    <ul className="scambi-list" role="list">
      {trades.map(renderItem)}
    </ul>
  );
}
