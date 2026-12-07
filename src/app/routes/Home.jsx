/** Home dell'area giocatore: si arriva qui dopo l'accesso, con la partita a un clic. */
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FighterCard from '../../components/FighterCard.jsx';
import Icon from '../../components/Icon.jsx';
import Tag from '../../components/Tag.jsx';
import { ApiError, api } from '../../services/api.js';
import { currentPlayer, notifyCreditsChanged, onCreditsChanged } from '../../services/auth.js';
import { toFighter } from '../../services/cards.js';
import './Home.css';

const MODES = [
  {
    value: 'ADVANCED',
    label: 'Avanzata',
    hint: 'Velocità, schivate, critici, sottocarte e carte effetto',
  },
  { value: 'BASE', label: 'Base', hint: 'Solo attacco e difesa' },
];

const RESULTS = {
  WIN: { label: 'Vittoria', tone: 'rara' },
  LOSS: { label: 'Sconfitta', tone: 'outline' },
  DRAW: { label: 'Pareggio', tone: 'comune' },
};

const credits = new Intl.NumberFormat('it-IT');
const dateFormat = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' });

const RARITY_RANK = { Leggendaria: 0, Epica: 1, Rara: 2, Comune: 3 };
const SHOWCASE_SIZE = 7;

/** Le carte migliori della collezione, dalla rarità più alta. */
const showcase = (cards) =>
  [...cards]
    .sort((a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity] || a.code.localeCompare(b.code))
    .slice(0, SHOWCASE_SIZE)
    .map(toFighter);

const newestFirst = (decks) => [...decks].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

function quickMatchError(error) {
  if (!(error instanceof ApiError)) return 'Il server non risponde. Riprova tra poco.';
  if (error.status === 409) return 'Nessun avversario disponibile al momento, riprova tra poco.';
  if (error.status === 422) return 'Il mazzo non è valido: sistemalo nella pagina Mazzi.';
  if (error.status === 400) return 'La modalità avanzata non è attiva sul server.';
  return 'Non è stato possibile avviare la partita.';
}

export default function Home() {
  const navigate = useNavigate();
  const [player, setPlayer] = useState(null);
  const [decks, setDecks] = useState(null);
  const [deckId, setDeckId] = useState('');
  const [mode, setMode] = useState('ADVANCED');
  const [daily, setDaily] = useState(null);
  const [matches, setMatches] = useState([]);
  const [requests, setRequests] = useState(0);
  const [fighters, setFighters] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const loadDaily = useCallback(() => {
    api
      .get('/me/credits/daily')
      .then(setDaily)
      .catch(() => setDaily(null));
  }, []);

  useEffect(() => {
    const loadPlayer = () =>
      currentPlayer()
        .then(setPlayer)
        .catch(() => {});
    loadPlayer();
    loadDaily();
    api
      .get('/me/decks')
      .then((list) => {
        const sorted = newestFirst(list);
        setDecks(sorted);
        setDeckId(sorted[0] ? String(sorted[0].id) : '');
      })
      .catch(() => setDecks([]));
    api
      .get('/matches/history?size=3')
      .then((page) => setMatches(page.content))
      .catch(() => {});
    api
      .get('/me/collection?size=200')
      .then((page) => setFighters(showcase(page.content)))
      .catch(() => {});
    api
      .get('/me/friends/requests')
      .then((data) => setRequests(data.incoming.length))
      .catch(() => {});
    return onCreditsChanged(loadPlayer);
  }, [loadDaily]);

  async function play(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const match = await api.post('/matches/quick', { deckId: Number(deckId), mode });
      notifyCreditsChanged();
      navigate(`/partita?match=${match.id}`);
    } catch (failure) {
      setError(quickMatchError(failure));
      setBusy(false);
    }
  }

  async function claimDaily() {
    try {
      await api.post('/me/credits/daily');
      notifyCreditsChanged();
      loadDaily();
    } catch {
      loadDaily();
    }
  }

  return (
    <div className="container player-home">
      <header className="player-home__welcome">
        <p className="eyebrow">Area giocatore</p>
        <h1 className="player-home__title">
          {player ? `Ciao, ${player.nickname}.` : 'Bentornato.'}
          <span className="player-home__title-accent">Pronto a combattere?</span>
        </h1>
        {player && (
          <p className="player-home__balance">
            <Icon name="credits" size={18} /> {credits.format(player.balance)} crediti
          </p>
        )}
      </header>

      <section className="player-home__play" aria-labelledby="play-title">
        <img className="player-home__play-art" src="/images/home/sfida-i-giocatori.webp" alt="" />
        <div>
          <h2 id="play-title" className="player-home__play-title">
            Gioca subito
          </h2>
          <p className="player-home__hint">
            Il server sceglie un avversario a caso e la battaglia parte subito.
          </p>
        </div>

        {decks === null ? (
          <p className="player-home__hint">Caricamento dei mazzi…</p>
        ) : decks.length === 0 ? (
          <p className="player-home__hint">
            Ti serve un mazzo per giocare. <Link to="/mazzi/nuovo">Crea il tuo primo mazzo</Link>
          </p>
        ) : (
          <form className="player-home__form" onSubmit={play}>
            <label className="player-home__field">
              <span>Mazzo</span>
              <select
                value={deckId}
                onChange={(event) => setDeckId(event.target.value)}
                disabled={busy}
              >
                {decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="player-home__modes" disabled={busy}>
              <legend>Modalità</legend>
              {MODES.map((option) => (
                <label key={option.value} className="player-home__mode">
                  <input
                    type="radio"
                    name="mode"
                    value={option.value}
                    checked={mode === option.value}
                    onChange={() => setMode(option.value)}
                  />
                  <span className="player-home__mode-name">{option.label}</span>
                  <span className="player-home__mode-hint">{option.hint}</span>
                </label>
              ))}
            </fieldset>
            <button className="button button--lg player-home__start" type="submit" disabled={busy}>
              <Icon name="play" size={16} />
              {busy ? 'Ricerca avversario…' : 'Gioca'}
            </button>
            {error && (
              <p className="player-home__error" role="alert">
                {error}
              </p>
            )}
          </form>
        )}
        <Link className="player-home__link" to="/sfide">
          Oppure sfida un giocatore o un amico
        </Link>
      </section>

      <div className="player-home__grid">
        <section className="player-home__card" aria-labelledby="daily-title">
          <img className="player-home__card-art" src="/images/home/sblocca-trofei.webp" alt="" />
          <h2 id="daily-title" className="player-home__card-title">
            Bonus giornaliero
          </h2>
          {daily === null ? (
            <p className="player-home__hint">Caricamento…</p>
          ) : daily.claimableToday ? (
            <>
              <p>
                Oggi ti aspettano <strong>{daily.nextAmount} crediti</strong>
                {daily.streak > 0 && ` · serie di ${daily.streak} giorni`}
              </p>
              <button className="button" type="button" onClick={claimDaily}>
                Ritira
              </button>
            </>
          ) : (
            <p>
              Già ritirato · serie di {daily.streak} {daily.streak === 1 ? 'giorno' : 'giorni'}.
              Torna domani per {daily.nextAmount} crediti.
            </p>
          )}
        </section>

        <section className="player-home__card" aria-labelledby="recent-title">
          <img
            className="player-home__card-art"
            src="/images/home/componi-il-tuo-mazzo.webp"
            alt=""
          />
          <h2 id="recent-title" className="player-home__card-title">
            Ultime partite
          </h2>
          {matches.length === 0 ? (
            <p className="player-home__hint">Non hai ancora giocato: premi Gioca!</p>
          ) : (
            <ul className="player-home__matches" role="list">
              {matches.map((match) => {
                const result = RESULTS[match.result] ?? { label: match.result, tone: 'outline' };
                return (
                  <li key={match.matchId}>
                    <Tag tone={result.tone}>{result.label}</Tag>
                    <span>contro @{match.opponentNickname}</span>
                    <span className="player-home__date">
                      {dateFormat.format(new Date(match.finishedAt))}
                    </span>
                    <Link to={`/partita?match=${match.matchId}`}>Rivedi</Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="player-home__card" aria-labelledby="friends-title">
          <img className="player-home__card-art" src="/images/home/scambia-carte.webp" alt="" />
          <h2 id="friends-title" className="player-home__card-title">
            Amici
          </h2>
          <p>
            {requests > 0
              ? `Hai ${requests} ${requests === 1 ? 'richiesta' : 'richieste'} di amicizia in attesa.`
              : 'Nessuna nuova richiesta di amicizia.'}
          </p>
          <Link className="button button--secondary" to="/amici">
            Vai agli amici
          </Link>
        </section>
      </div>

      {fighters.length > 0 && (
        <section className="player-home__fighters" aria-labelledby="fighters-title">
          <header className="player-home__fighters-header">
            <p className="eyebrow">La tua collezione</p>
            <h2 id="fighters-title" className="player-home__fighters-title">
              I tuoi fighter migliori
            </h2>
          </header>
          <ul className="player-home__fan" role="list">
            {fighters.map((fighter, index) => (
              <li key={fighter.number} style={{ '--offset': index - (fighters.length - 1) / 2 }}>
                <FighterCard fighter={fighter} />
              </li>
            ))}
          </ul>
          <Link className="button button--secondary" to="/collezione">
            Vai alla collezione
            <Icon name="arrow-right" size={16} />
          </Link>
        </section>
      )}
    </div>
  );
}
