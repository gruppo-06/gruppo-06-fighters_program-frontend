/** Profilo di un amico (rotta /amici/:nickname): statistiche, testa a testa, ultime partite e mazzi. */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import FighterCard from '../../../components/FighterCard.jsx';
import StatBox from '../../../components/StatBox.jsx';
import Tag from '../../../components/Tag.jsx';
import { ApiError, api } from '../../../services/api.js';
import { toFighter } from '../../../services/cards.js';
import './FriendProfile.css';

const LOAD_ERROR = 'Impossibile caricare il profilo. Riprova più tardi.';
const NOT_A_FRIEND = 'Questo giocatore non è tra i tuoi amici.';

const RESULTS = {
  WIN: { label: 'Vittoria', tone: 'success' },
  LOSS: { label: 'Sconfitta', tone: 'alert' },
  DRAW: { label: 'Pareggio', tone: 'neutral' },
};

const dateFormatter = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' });
const formatDate = (value) => dateFormatter.format(new Date(value));

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export default function FriendProfile() {
  const { nickname } = useParams();
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState({ nickname: null, profile: null, error: null });
  const isCurrent = loaded.nickname === nickname;
  const profile = isCurrent ? loaded.profile : null;
  const error = isCurrent ? loaded.error : null;

  useEffect(() => {
    let cancelled = false;
    api.get(`/me/friends/${encodeURIComponent(nickname)}/profile`).then(
      (friendProfile) => {
        if (!cancelled) setLoaded({ nickname, profile: friendProfile, error: null });
      },
      (failure) => {
        if (cancelled) return;
        const isNotAFriend = failure instanceof ApiError && failure.status === 404;
        setLoaded({ nickname, profile: null, error: isNotAFriend ? NOT_A_FRIEND : LOAD_ERROR });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [nickname]);

  return (
    <div className="container friend-profile">
      <Link className="friend-profile__back" to="/amici">
        ← Torna agli amici
      </Link>

      {error ? (
        <p className="friend-profile__alert" role="alert">
          {error}
        </p>
      ) : profile === null ? (
        <p className="friend-profile__status" role="status">
          Caricamento del profilo…
        </p>
      ) : (
        <>
          <header className="friend-profile__header">
            <Avatar size={72} />
            <div className="friend-profile__identity">
              <h1 className="friend-profile__name">@{profile.nickname}</h1>
              <p className="friend-profile__meta">amici dal {formatDate(profile.friendsSince)}</p>
            </div>
            <button
              className="button"
              type="button"
              onClick={() => navigate(`/sfide?avversario=${encodeURIComponent(profile.nickname)}`)}
            >
              Sfida
            </button>
          </header>

          <Stats stats={profile.stats} />
          <HeadToHead record={profile.headToHead} nickname={profile.nickname} />
          <RecentMatches matches={profile.recentMatches} />
          <Decks decks={profile.decks} />
        </>
      )}
    </div>
  );
}

function Stats({ stats }) {
  return (
    <section className="friend-profile__section" aria-labelledby="stats-title">
      <h2 id="stats-title" className="friend-profile__section-title">
        Statistiche
      </h2>
      <div className="friend-profile__stats">
        <StatBox value={stats.played} label="Partite" />
        <StatBox value={stats.wins} label="Vittorie" />
        <StatBox value={stats.losses} label="Sconfitte" />
        <StatBox value={stats.draws} label="Pareggi" />
        <StatBox value={`${stats.winRate}%`} label="Vittorie %" />
        <StatBox value={stats.winStreak} label="Serie di vittorie" />
      </div>
    </section>
  );
}

function HeadToHead({ record, nickname }) {
  return (
    <section className="friend-profile__section" aria-labelledby="head-to-head-title">
      <h2 id="head-to-head-title" className="friend-profile__section-title">
        Testa a testa
      </h2>
      {record.played === 0 ? (
        <p className="friend-profile__empty">Non vi siete ancora sfidati.</p>
      ) : (
        <>
          <p className="friend-profile__score">
            <span>Tu {record.wins}</span>
            <span aria-hidden="true">–</span>
            <span>
              {record.losses} @{nickname}
            </span>
          </p>
          <p className="friend-profile__meta">
            {plural(record.played, 'partita giocata', 'partite giocate')} ·{' '}
            {plural(record.draws, 'pareggio', 'pareggi')}
          </p>
        </>
      )}
    </section>
  );
}

function RecentMatches({ matches }) {
  return (
    <section className="friend-profile__section" aria-labelledby="recent-title">
      <h2 id="recent-title" className="friend-profile__section-title">
        Ultime partite
      </h2>
      {matches.length === 0 ? (
        <p className="friend-profile__empty">Nessuna partita giocata finora.</p>
      ) : (
        <ul className="friend-profile__matches" role="list">
          {matches.map((match, index) => {
            const result = RESULTS[match.result] ?? RESULTS.DRAW;
            return (
              <li key={`${match.finishedAt}-${index}`} className="friend-profile__match">
                <p className="friend-profile__match-opponent">contro @{match.opponentNickname}</p>
                <p className="friend-profile__meta">{formatDate(match.finishedAt)}</p>
                <Tag tone={result.tone}>{result.label}</Tag>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Decks({ decks }) {
  return (
    <section className="friend-profile__section" aria-labelledby="decks-title">
      <h2 id="decks-title" className="friend-profile__section-title">
        Mazzi
      </h2>
      {decks.length === 0 ? (
        <p className="friend-profile__empty">Non ha ancora creato nessun mazzo.</p>
      ) : (
        <ul className="friend-profile__decks" role="list">
          {decks.map((deck) => (
            <li key={deck.id} className="friend-profile__deck">
              <details>
                <summary className="friend-profile__deck-summary">
                  <span className="friend-profile__deck-name">{deck.name}</span>
                  <Tag tone="outline">{plural(deck.cardCount, 'carta', 'carte')}</Tag>
                  <span className="friend-profile__meta">
                    {deck.matchesPlayed === 0
                      ? 'mai usato in partita'
                      : `${plural(deck.matchesPlayed, 'partita', 'partite')} · ${plural(deck.wins, 'vittoria', 'vittorie')}`}
                  </span>
                </summary>
                <ul className="friend-profile__cards" role="list">
                  {deck.cards.map((card) => (
                    <li key={card.cardId} className="friend-profile__card">
                      <FighterCard
                        fighter={{ ...toFighter(card), subcards: card.subcards?.length ?? 0 }}
                      />
                      {card.copies > 1 && (
                        <span className="friend-profile__copies">×{card.copies}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
