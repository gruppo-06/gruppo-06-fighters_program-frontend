/**
 * Sfide (Figma: SFIDE): il pannello "Nuova partita" in cima, poi le sfide
 * ricevute, le inviate, lo storico e l'anteprima delle sfide giornaliere.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Placeholder from '../../components/Placeholder.jsx';
import Price from '../../components/Price.jsx';
import ProgressBar from '../../components/ProgressBar.jsx';
import Tag from '../../components/Tag.jsx';
import { previewDailyChallenges } from '../../data/previewDailyChallenges.js';
import { ApiError, api } from '../../services/api.js';
import NewMatchPanel from './sfide/NewMatchPanel.jsx';
import { resolveDeckId } from './sfide/newMatch.js';
import './Sfide.css';

const INCOMING_POLL_MS = 10_000;
const LOAD_ERROR = 'Impossibile caricare le sfide. Riprova più tardi.';
const ACTION_ERROR = 'Operazione non riuscita. Riprova più tardi.';

const STATUS_LABELS = {
  PENDING: 'In attesa',
  FINISHED: 'Conclusa',
};

const RESULTS = {
  WIN: { label: 'Vittoria', className: 'sfide-result--win' },
  LOSS: { label: 'Sconfitta', className: 'sfide-result--loss' },
  DRAW: { label: 'Pareggio', className: 'sfide-result--draw' },
};

const MODE_TAGS = {
  BASE: { label: 'Base', tone: 'outline' },
  ADVANCED: { label: 'Avanzata', tone: 'epica' },
};

const dateFormatter = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' });

const formatDate = (value) => dateFormatter.format(new Date(value));

export default function Sfide() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefillNickname = searchParams.get('avversario') ?? '';
  // null finché non arrivano le risposte del backend
  const [decks, setDecks] = useState(null);
  // Mazzo scelto nel pannello: serve anche per accettare le sfide ricevute
  const [chosenDeck, setChosenDeck] = useState('');
  const [incoming, setIncoming] = useState(null);
  const [outgoing, setOutgoing] = useState(null);
  const [history, setHistory] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState(null);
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

  const loadLists = useCallback(
    () =>
      Promise.all([
        loadInto('/matches/incoming', setIncoming),
        loadInto('/matches/outgoing', setOutgoing),
        loadInto('/matches/history', setHistory, (page) => page.content),
      ]),
    [loadInto],
  );

  useEffect(() => {
    loadInto('/me/decks', setDecks);
    loadLists();
  }, [loadInto, loadLists]);

  useEffect(() => {
    const id = setInterval(() => loadInto('/matches/incoming', setIncoming), INCOMING_POLL_MS);
    return () => clearInterval(id);
  }, [loadInto]);

  async function runAction(matchId, action, onDone) {
    setBusyId(matchId);
    setActionError(null);
    try {
      const result = await action();
      onDone?.(result);
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : ACTION_ERROR);
    } finally {
      setBusyId(null);
      loadLists();
    }
  }

  const accept = (match, deckId) =>
    runAction(
      match.id,
      () => api.post(`/matches/${match.id}/accept`, { deckId }),
      () => navigate(`/partita?match=${match.id}`),
    );
  const decline = (match) => runAction(match.id, () => api.post(`/matches/${match.id}/decline`));
  const cancel = (match) => runAction(match.id, () => api.post(`/matches/${match.id}/cancel`));

  const deckId = resolveDeckId(decks, chosenDeck);
  const deck = decks?.find((item) => String(item.id) === deckId) ?? null;
  const incomingCount = incoming?.length ?? 0;

  return (
    <div className="container sfide">
      <header className="sfide-header">
        <h1 className="sfide-title">Sfide</h1>
        <p className="sfide-header__lead">
          Scegli mazzo, modalità e avversario: la partita parte da qui.
        </p>
      </header>

      {loadError && (
        <p className="sfide-alert" role="alert">
          {LOAD_ERROR}
        </p>
      )}
      {actionError && (
        <p className="sfide-alert" role="alert">
          {actionError}
        </p>
      )}

      <NewMatchPanel
        decks={decks}
        deckId={deckId}
        onDeckChange={setChosenDeck}
        initialNickname={prefillNickname}
        onChallengeSent={loadLists}
      />

      {/* ---------- Sfide ricevute: le uniche che aspettano una risposta ---------- */}
      <section
        className={`sfide-section sfide-incoming${incomingCount > 0 ? ' sfide-incoming--active' : ''}`}
        aria-labelledby="incoming-title"
      >
        <h2 id="incoming-title" className="sfide-section__title">
          Sfide ricevute
          {incomingCount > 0 && (
            <span className="sfide-count" aria-label={`${incomingCount} in attesa`}>
              {incomingCount}
            </span>
          )}
        </h2>
        <MatchList
          matches={incoming}
          emptyText="Nessuna sfida ricevuta. Quando un amico ti sfida, la trovi qui."
          renderItem={(match) => (
            <IncomingRow
              key={match.id}
              match={match}
              deck={deck}
              busy={busyId === match.id}
              onAccept={accept}
              onDecline={decline}
            />
          )}
        />
      </section>

      {/* ---------- Sfide inviate e storico: affiancati da desktop ---------- */}
      <div className="sfide-lists">
        <section className="sfide-section" aria-labelledby="outgoing-title">
          <h2 id="outgoing-title" className="sfide-section__title sfide-section__title--sm">
            Sfide inviate
          </h2>
          <MatchList
            matches={outgoing}
            emptyText="Nessuna sfida inviata."
            renderItem={(match) => (
              <OutgoingRow
                key={match.id}
                match={match}
                busy={busyId === match.id}
                onCancel={cancel}
              />
            )}
          />
        </section>

        <section className="sfide-section" aria-labelledby="history-title">
          <h2 id="history-title" className="sfide-section__title sfide-section__title--sm">
            Storico
          </h2>
          <MatchList
            matches={history}
            emptyText="Nessuna partita nello storico."
            renderItem={(entry) => <HistoryRow key={entry.matchId} entry={entry} />}
          />
        </section>
      </div>

      {/* ---------- Sfide giornaliere (anteprima) ---------- */}
      <DailyChallengesPreview />
    </div>
  );
}

function ModeTag({ mode }) {
  const { label, tone } = MODE_TAGS[mode] ?? MODE_TAGS.BASE;
  return (
    <Tag tone={tone} className="sfide-row__mode">
      {label}
    </Tag>
  );
}

function DailyChallengesPreview() {
  return (
    <Placeholder
      eyebrow="Sfide giornaliere"
      title="Sfide giornaliere in arrivo"
      description="Ogni giorno trovi nuovi obiettivi da completare: quando li porti a termine ritiri un premio in crediti. Ecco come li vedrai."
    >
      <ul className="sfide-goals" role="list">
        {previewDailyChallenges.map((goal) => (
          <li key={goal.id} className="sfide-goal">
            <div className="sfide-goal__head">
              <p className="sfide-goal__title">{goal.title}</p>
              <Price amount={goal.reward} size="sm" />
            </div>
            <ProgressBar
              value={(goal.progress / goal.target) * 100}
              label={`Avanzamento: ${goal.progress} su ${goal.target}`}
            />
            <div className="sfide-goal__foot">
              <p className="sfide-goal__count">
                {goal.progress}/{goal.target}
              </p>
              <button className="button button--secondary" type="button" disabled title="In arrivo">
                Ritira
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Placeholder>
  );
}

function IncomingRow({ match, deck, busy, onAccept, onDecline }) {
  return (
    <li className="sfide-row sfide-row--incoming">
      <div className="sfide-row__info">
        <p className="sfide-row__title">
          @{match.challengerNickname} ti sfida <ModeTag mode={match.mode} />
        </p>
        <p className="sfide-row__meta">
          {formatDate(match.createdAt)} ·{' '}
          {deck ? `Giocherai con: ${deck.name}` : 'Crea un mazzo per accettare'}
        </p>
      </div>
      <div className="sfide-row__actions">
        <button
          className="button"
          type="button"
          disabled={busy || !deck}
          onClick={() => onAccept(match, deck.id)}
        >
          Accetta
        </button>
        <button
          className="button button--secondary"
          type="button"
          disabled={busy}
          onClick={() => onDecline(match)}
        >
          Rifiuta
        </button>
      </div>
    </li>
  );
}

function OutgoingRow({ match, busy, onCancel }) {
  return (
    <li className="sfide-row">
      <div className="sfide-row__info">
        <p className="sfide-row__title">
          Hai sfidato @{match.opponentNickname} <ModeTag mode={match.mode} />
        </p>
        <p className="sfide-row__meta">
          {formatDate(match.createdAt)} · {STATUS_LABELS[match.status] ?? match.status}
        </p>
      </div>
      <div className="sfide-row__actions">
        {match.status === 'PENDING' && (
          <button
            className="button button--secondary"
            type="button"
            disabled={busy}
            onClick={() => onCancel(match)}
          >
            Annulla
          </button>
        )}
        {match.status === 'FINISHED' && (
          <Link className="button" to={`/partita?match=${match.id}`}>
            Guarda la partita
          </Link>
        )}
      </div>
    </li>
  );
}

function HistoryRow({ entry }) {
  const result = RESULTS[entry.result] ?? { label: entry.result, className: '' };
  return (
    <li className="sfide-row">
      <div className="sfide-row__info">
        <p className="sfide-row__title">
          <Tag className={result.className}>{result.label}</Tag> contro @{entry.opponentNickname}
        </p>
        <p className="sfide-row__meta">{formatDate(entry.finishedAt)}</p>
      </div>
      <div className="sfide-row__actions">
        <Link className="button button--secondary" to={`/partita?match=${entry.matchId}`}>
          Rivedi
        </Link>
      </div>
    </li>
  );
}

function MatchList({ matches, emptyText, renderItem }) {
  if (matches === null) {
    return <p className="sfide-status">Caricamento…</p>;
  }
  if (matches.length === 0) {
    return <p className="sfide-empty">{emptyText}</p>;
  }
  return (
    <ul className="sfide-list" role="list">
      {matches.map(renderItem)}
    </ul>
  );
}
