/**
 * Home dell'area giocatore (rotta /app): riassunto di quello che il giocatore
 * ha fatto nel gioco. Usa solo endpoint già esistenti del backend:
 *   GET /me, /me/credits/daily, /matches/history, /matches/incoming,
 *   /me/collection/progress, /me/decks
 * Ogni sezione si carica per conto suo: se una richiesta fallisce,
 * le altre sezioni restano visibili.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import MeterStat from '../../components/MeterStat.jsx';
import Placeholder from '../../components/Placeholder.jsx';
import StatBox from '../../components/StatBox.jsx';
import Tag from '../../components/Tag.jsx';
import TrophyCard from '../../components/TrophyCard.jsx';
import { mockTrophies, TROPHY_CATEGORIES, TROPHY_TIERS } from '../../data/mockTrophies.js';
import { api } from '../../services/api.js';
import { notifyCreditsChanged } from '../../services/auth.js';
import { DECK_SIZE, NEW_DECK_ID } from './mazzi/deckRules.js';
import './Home.css';

const RECENT_MATCHES = 5;
const PENDING_CHALLENGES = 3;
const SHOWN_DECKS = 4;
const TROPHY_PREVIEW = 4;
/** Lo storico arriva a pagine (max 100 partite): per il conteggio ne leggiamo al massimo 10. */
const HISTORY_PAGE_SIZE = 100;
const HISTORY_MAX_PAGES = 10;

const RESULTS = {
  WIN: { label: 'Vittoria', className: 'player-home-result--win' },
  LOSS: { label: 'Sconfitta', className: 'player-home-result--loss' },
  DRAW: { label: 'Pareggio', className: 'player-home-result--draw' },
};

const MODES = { BASE: 'Base', ADVANCED: 'Avanzata' };

const dateFormatter = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' });
const formatDate = (value) => dateFormatter.format(new Date(value));

/** Stato di una sezione: { data } quando arriva, { error: true } se fallisce, null mentre carica. */
function useSection(load) {
  const [state, setState] = useState(null);
  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => !cancelled && setState({ data }),
      () => !cancelled && setState({ error: true }),
    );
    return () => {
      cancelled = true;
    };
    // load è una funzione stabile definita fuori dal componente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

/** Tutto lo storico delle partite (fino a HISTORY_MAX_PAGES pagine), dalla più recente. */
async function loadHistory() {
  const first = await api.get(`/matches/history?page=0&size=${HISTORY_PAGE_SIZE}`);
  const pages = Math.min(first.totalPages, HISTORY_MAX_PAGES);
  const rest = await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
      api.get(`/matches/history?page=${index + 1}&size=${HISTORY_PAGE_SIZE}`),
    ),
  );
  return [first, ...rest].flatMap((page) => page.content);
}

const loadProfile = () => api.get('/me');
const loadIncoming = () => api.get('/matches/incoming');
const loadProgress = () => api.get('/me/collection/progress');
const loadDecks = () => api.get('/me/decks');

export default function Home() {
  const profile = useSection(loadProfile);
  const history = useSection(loadHistory);
  const incoming = useSection(loadIncoming);
  const progress = useSection(loadProgress);
  const decks = useSection(loadDecks);

  return (
    <div className="container player-home">
      <Hero nickname={profile?.data?.nickname} />
      <MatchStats history={history} />

      <div className="player-home-grid">
        <RecentMatches history={history} />
        <PendingChallenges incoming={incoming} />
        <CollectionSummary progress={progress} />
        <DecksSummary decks={decks} />
      </div>

      <TrophiesPreview />
    </div>
  );
}

function Hero({ nickname }) {
  return (
    <section className="player-home-hero" aria-labelledby="player-home-title">
      <img className="player-home-hero__image" src="/images/home/hero.webp" alt="" />
      <div className="player-home-hero__content">
        <p className="eyebrow">Area giocatore</p>
        <h1 id="player-home-title" className="player-home-hero__title">
          {nickname ? `Bentornato, ${nickname}` : 'Bentornato'}
        </h1>
        <p className="player-home-hero__lead">
          Ecco il riassunto delle tue partite, della collezione e dei mazzi.
        </p>
        <div className="player-home-hero__actions">
          <Link className="button button--lg" to="/partita">
            <Icon name="play" size={16} />
            Gioca
          </Link>
          <DailyBonus />
        </div>
      </div>
    </section>
  );
}

/** Bonus giornaliero: si ritira da qui come dal Negozio (POST /me/credits/daily). */
function DailyBonus() {
  const [daily, setDaily] = useState(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    api.get('/me/credits/daily').then(setDaily, () => setDaily(null));
  }, []);

  async function claim() {
    setClaiming(true);
    try {
      await api.post('/me/credits/daily');
      notifyCreditsChanged();
      setDaily(await api.get('/me/credits/daily'));
    } catch {
      // Se non riesce, il pulsante resta: si può riprovare
    } finally {
      setClaiming(false);
    }
  }

  if (!daily) return null;

  if (daily.claimableToday) {
    return (
      <button
        className="button button--secondary button--lg"
        type="button"
        disabled={claiming}
        onClick={claim}
      >
        <Icon name="credits" size={16} />
        Ritira il bonus: +{daily.nextAmount} crediti
      </button>
    );
  }

  return (
    <p className="player-home-hero__streak" aria-live="polite">
      <Icon name="credits" size={16} />
      Bonus di oggi ritirato · serie di {daily.streak} giorni
    </p>
  );
}

function MatchStats({ history }) {
  const matches = history?.data ?? [];
  const count = (result) => matches.filter((match) => match.result === result).length;
  const wins = count('WIN');
  const losses = count('LOSS');
  const winRate = matches.length ? Math.round((wins / matches.length) * 100) : 0;
  const value = (number) => (history?.data ? number : '–');

  return (
    <section className="player-home-stats" aria-label="Le tue partite in numeri">
      <StatBox value={value(matches.length)} label="Partite giocate" />
      <StatBox value={value(wins)} label="Vittorie" className="player-home-stat--win" />
      <StatBox value={value(losses)} label="Sconfitte" className="player-home-stat--loss" />
      <StatBox value={value(`${winRate}%`)} label="Vittorie sul totale" />
    </section>
  );
}

/** Riquadro di una sezione: titolo, link alla pagina completa, contenuto. */
function Panel({ id, title, link, linkLabel, children }) {
  return (
    <section className="player-home-panel" aria-labelledby={id}>
      <header className="player-home-panel__header">
        <h2 id={id} className="player-home-panel__title">
          {title}
        </h2>
        <Link className="player-home-panel__link" to={link}>
          {linkLabel}
          <Icon name="arrow-right" size={14} />
        </Link>
      </header>
      {children}
    </section>
  );
}

/** Caricamento, errore o elenco vuoto: il contenuto vero arriva solo con i dati. */
function SectionBody({ state, isEmpty, empty, children }) {
  if (state === null) return <p className="player-home-status">Caricamento…</p>;
  if (state.error) {
    return <p className="player-home-status">Impossibile caricare i dati. Riprova più tardi.</p>;
  }
  if (isEmpty(state.data)) return <div className="player-home-empty">{empty}</div>;
  return children(state.data);
}

function RecentMatches({ history }) {
  return (
    <Panel id="recent-title" title="Ultime partite" link="/sfide" linkLabel="Tutte le sfide">
      <SectionBody
        state={history}
        isEmpty={(matches) => matches.length === 0}
        empty={
          <>
            Non hai ancora giocato nessuna partita. <Link to="/partita">Gioca la prima</Link>
          </>
        }
      >
        {(matches) => (
          <ul className="player-home-list" role="list">
            {matches.slice(0, RECENT_MATCHES).map((match) => {
              const result = RESULTS[match.result] ?? { label: match.result, className: '' };
              return (
                <li key={match.matchId} className="player-home-row">
                  <div>
                    <p className="player-home-row__title">
                      <Tag className={result.className}>{result.label}</Tag> contro @
                      {match.opponentNickname}
                    </p>
                    <p className="player-home-row__meta">{formatDate(match.finishedAt)}</p>
                  </div>
                  <Link
                    className="player-home-row__action"
                    to={`/partita?match=${match.matchId}`}
                    aria-label={`Rivedi la partita contro ${match.opponentNickname}`}
                  >
                    Rivedi
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </SectionBody>
    </Panel>
  );
}

function PendingChallenges({ incoming }) {
  return (
    <Panel id="pending-title" title="Sfide da accettare" link="/sfide" linkLabel="Vai alle sfide">
      <SectionBody
        state={incoming}
        isEmpty={(matches) => matches.length === 0}
        empty={
          <>
            Nessuna sfida in attesa. <Link to="/sfide">Sfida un giocatore</Link>
          </>
        }
      >
        {(matches) => (
          <>
            <p className="player-home-count">
              {matches.length === 1
                ? '1 giocatore ti ha sfidato'
                : `${matches.length} giocatori ti hanno sfidato`}
            </p>
            <ul className="player-home-list" role="list">
              {matches.slice(0, PENDING_CHALLENGES).map((match) => (
                <li key={match.id} className="player-home-row">
                  <div>
                    <p className="player-home-row__title">@{match.challengerNickname}</p>
                    <p className="player-home-row__meta">
                      {formatDate(match.createdAt)} · Modalità {MODES[match.mode] ?? match.mode}
                    </p>
                  </div>
                  <Link className="player-home-row__action" to="/sfide">
                    Rispondi
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionBody>
    </Panel>
  );
}

function CollectionSummary({ progress }) {
  return (
    <Panel
      id="collection-title"
      title="Collezione"
      link="/collezione"
      linkLabel="Apri la collezione"
    >
      <SectionBody state={progress} isEmpty={(list) => list.length === 0} empty="Nessun dato.">
        {(list) => {
          const owned = list.reduce((sum, item) => sum + item.owned, 0);
          const total = list.reduce((sum, item) => sum + item.total, 0);
          return (
            <>
              <p className="player-home-big">
                {owned}
                <span className="player-home-big__of"> / {total} carte diverse</span>
              </p>
              <ul className="player-home-meters" role="list" aria-label="Carte per fazione">
                {list.map(({ faction, owned: factionOwned, total: factionTotal }) => (
                  <li key={faction}>
                    <MeterStat label={faction} value={factionOwned} max={factionTotal} />
                  </li>
                ))}
              </ul>
              {owned < total && (
                <Link className="player-home-panel__cta" to="/negozio">
                  Trova le carte che ti mancano nei pacchetti
                  <Icon name="arrow-right" size={14} />
                </Link>
              )}
            </>
          );
        }}
      </SectionBody>
    </Panel>
  );
}

function DecksSummary({ decks }) {
  return (
    <Panel id="decks-title" title="I tuoi mazzi" link="/mazzi" linkLabel="Gestisci i mazzi">
      <SectionBody
        state={decks}
        isEmpty={(list) => list.length === 0}
        empty={
          <>
            Non hai ancora un mazzo: ti serve per giocare.{' '}
            <Link to={`/mazzi/${NEW_DECK_ID}`}>Crea il primo mazzo</Link>
          </>
        }
      >
        {(list) => (
          <>
            <p className="player-home-count">
              {list.length === 1 ? '1 mazzo' : `${list.length} mazzi`}
            </p>
            <ul className="player-home-list" role="list">
              {list.slice(0, SHOWN_DECKS).map((deck) => {
                const complete = deck.cardCount >= DECK_SIZE;
                return (
                  <li key={deck.id} className="player-home-row">
                    <div>
                      <p className="player-home-row__title">{deck.name}</p>
                      <p className="player-home-row__meta">
                        {deck.cardCount} / {DECK_SIZE} carte
                      </p>
                    </div>
                    <Tag tone={complete ? 'success' : 'outline'}>
                      {complete ? 'Pronto' : 'Incompleto'}
                    </Tag>
                  </li>
                );
              })}
            </ul>
            <Link className="player-home-panel__cta" to={`/mazzi/${NEW_DECK_ID}`}>
              Crea un nuovo mazzo
              <Icon name="arrow-right" size={14} />
            </Link>
          </>
        )}
      </SectionBody>
    </Panel>
  );
}

const categoryLabel = (id) => TROPHY_CATEGORIES.find((category) => category.id === id)?.label;

/** Il backend non gestisce ancora i trofei: anteprima oscurata, tutti bloccati. */
function TrophiesPreview() {
  return (
    <Placeholder
      eyebrow="Trofei"
      title="Trofei in arrivo"
      description="Presto ogni partita, carta e mazzo ti farà avanzare nei trofei, con premi in crediti e oggetti esclusivi."
    >
      <div className="player-home-trophies">
        {mockTrophies.slice(0, TROPHY_PREVIEW).map((trophy) => (
          <TrophyCard
            key={trophy.id}
            status="locked"
            category={`${TROPHY_TIERS[trophy.tier]} · ${categoryLabel(trophy.category)}`}
            title={trophy.title}
            description={trophy.description}
          />
        ))}
      </div>
    </Placeholder>
  );
}
