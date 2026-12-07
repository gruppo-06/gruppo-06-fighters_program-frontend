/**
 * Fase 3: esito della partita (Figma: GIOCA – Fine partita).
 * Finestra a misura di schermo, senza scorrimento: solo l'essenziale.
 * La cronaca round per round è chiusa in un menu a tendina che si apre al clic.
 * Dopo una vittoria mostra il premio in crediti (GET /me/credits, vedi reward.js).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../../components/Icon.jsx';
import ScrollArea from '../../../components/ScrollArea.jsx';
import { api } from '../../../services/api.js';
import { notifyCreditsChanged } from '../../../services/auth.js';
import { EXIT_PATH } from './paths.js';
import { matchReward } from './reward.js';

const END_REASONS = {
  HEALTH_DEPLETED: 'Punti vita esauriti',
  DECK_EXHAUSTED: 'Mazzo esaurito',
  TURN_LIMIT: 'Limite di turni raggiunto',
};

const RESULT_LABELS = {
  won: { title: 'Vittoria!', icon: 'trophy' },
  lost: { title: 'Sconfitta', icon: 'close' },
  draw: { title: 'Pareggio', icon: 'minus' },
};

/** Schivate e colpi critici di ciascun lato, contati su tutti i round. */
function countAdvancedActions(events) {
  const actions = {
    me: { dodges: 0, criticals: 0 },
    opponent: { dodges: 0, criticals: 0 },
  };
  for (const event of events) {
    for (const side of ['me', 'opponent']) {
      if (event[side].dodged) actions[side].dodges += 1;
      if (event[side].critical) actions[side].criticals += 1;
    }
  }
  return actions;
}

/** Quantità degli elementi decorativi dell'animazione di vittoria e di sconfitta. */
const SPARKS = 16;
const RAIN_DROPS = 14;

const formatNumber = new Intl.NumberFormat('it-IT');

/**
 * Premio della vittoria: i crediti realmente accreditati per questa partita e il nuovo saldo.
 * Se il movimento non si trova (es. partita vecchia) o la richiesta fallisce, non mostra nulla.
 */
function Reward({ matchId }) {
  // undefined: in caricamento; null: nessun premio da mostrare
  const [reward, setReward] = useState(undefined);

  useEffect(() => {
    let active = true;
    api
      .get('/me/credits')
      .then((summary) => {
        if (!active) return;
        const found = matchReward(summary, matchId);
        setReward(found);
        // Il saldo nella barra dell'area giocatore si rilegge con il premio incluso
        if (found) notifyCreditsChanged();
      })
      .catch(() => active && setReward(null));
    return () => {
      active = false;
    };
  }, [matchId]);

  if (reward === null) return null;

  return (
    <div className={`result__reward ${reward ? '' : 'is-loading'}`.trim()} role="status">
      {reward ? (
        <>
          <span className="result__reward-amount">
            <Icon name="credits" size={22} />+{formatNumber.format(reward.credits)} crediti
          </span>
          <span className="result__reward-balance">
            Saldo: {formatNumber.format(reward.balance)}
          </span>
        </>
      ) : (
        <span className="result__reward-balance">Calcolo del premio…</span>
      )}
    </div>
  );
}

export default function Risultato({ match, onReplay }) {
  const { result, players, events } = match;
  const last = events.at(-1);
  const opponent = `@${players.opponent.username}`;
  const outcome = result.winner === 'me' ? 'won' : result.winner === 'opponent' ? 'lost' : 'draw';
  const { title, icon } = RESULT_LABELS[outcome];
  const exitRef = useRef(null);
  const logId = useId();
  const [logOpen, setLogOpen] = useState(false);

  // Porta il focus nella finestra appena si apre
  useEffect(() => {
    exitRef.current?.focus();
  }, []);

  const summary =
    outcome === 'won'
      ? `Hai sconfitto ${opponent}`
      : outcome === 'lost'
        ? `${opponent} ti ha sconfitto`
        : `Pareggio con ${opponent}`;

  // Confronto tu / avversario, una riga per voce
  const rows = [{ label: 'PV finali', me: last.state.hp.me, opponent: last.state.hp.opponent }];
  if (match.advanced) {
    const actions = countAdvancedActions(events);
    rows.push(
      { label: 'Schivate', me: actions.me.dodges, opponent: actions.opponent.dodges },
      { label: 'Colpi critici', me: actions.me.criticals, opponent: actions.opponent.criticals },
    );
  }

  return (
    <div className="result-backdrop">
      <section
        className={`result result--${outcome} ${logOpen ? 'is-log-open' : ''}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        {/* Sconfitta: pioggia rossa che scende su tutta la finestra (solo decorazione) */}
        {outcome === 'lost' && (
          <div className="result__rain" aria-hidden="true">
            {Array.from({ length: RAIN_DROPS }, (_, i) => (
              <span key={i} style={{ '--i': i }} />
            ))}
          </div>
        )}

        <span className="result__badge">
          {/* Vittoria: raggi che ruotano e scintille che esplodono dal badge */}
          {outcome === 'won' && (
            <span className="result__burst" aria-hidden="true">
              <span className="result__rays" />
              {Array.from({ length: SPARKS }, (_, i) => (
                <span
                  key={i}
                  className="result__spark"
                  style={{ '--angle': `${(360 / SPARKS) * i}deg`, '--i': i }}
                />
              ))}
            </span>
          )}
          <Icon name={icon} size={28} />
        </span>

        <p className="eyebrow">
          Turno {last.turn}
          {result.endReason && ` · ${END_REASONS[result.endReason] ?? result.endReason}`}
        </p>
        <h1 id="result-title" className="result__title">
          {title}
        </h1>
        <p className="result__summary">{summary}</p>

        {outcome === 'won' && <Reward matchId={match.id} />}

        <table className="result__stats">
          <caption className="visually-hidden">Statistiche finali</caption>
          <thead>
            <tr>
              <th scope="col">Tu</th>
              <td />
              <th scope="col">{opponent}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="result__stat-value">{row.me}</td>
                <th scope="row" className="result__stat-label">
                  {row.label}
                </th>
                <td className="result__stat-value">{row.opponent}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Cronaca: chiusa finché non la si apre; aperta, occupa lo spazio libero e scorre al suo interno */}
        <div className="result-log">
          <button
            type="button"
            className="result-log__toggle"
            aria-expanded={logOpen}
            aria-controls={logId}
            onClick={() => setLogOpen((open) => !open)}
          >
            Cronaca della partita
            <Icon name="chevron-down" size={18} />
          </button>
          <div id={logId} className="result-log__panel" hidden={!logOpen}>
            <ScrollArea label="la cronaca" className="result-log__scroll">
              <ol className="result-log__list" role="list">
                {events.map((round, i) => (
                  <li key={`${round.turn}-${round.round}-${i}`} className="result-log__item">
                    <p className="result-log__round">
                      Turno {round.turn} · Round {round.round}
                    </p>
                    <p className="result-log__narration">{round.log}</p>
                  </li>
                ))}
              </ol>
            </ScrollArea>
          </div>
        </div>

        <div className="result__actions">
          <button type="button" className="button button--secondary button--lg" onClick={onReplay}>
            Rivedi
          </button>
          <Link ref={exitRef} className="button button--lg" to={EXIT_PATH}>
            Torna alle sfide
          </Link>
        </div>
      </section>
    </div>
  );
}
