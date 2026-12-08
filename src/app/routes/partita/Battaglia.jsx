/** Fase 2: replay della partita simulata dal server (Figma: GIOCA – Area di gioco). */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import CardBack from '../../../components/CardBack.jsx';
import FighterCard from '../../../components/FighterCard.jsx';
import Icon from '../../../components/Icon.jsx';
import Tag from '../../../components/Tag.jsx';
import { arenaFor } from '../../../data/arenas.js';
import { EXIT_PATH } from './paths.js';

/** Durata di un round a velocità 1x (ms). */
const ROUND_MS = 2400;
const SPEEDS = [1, 2];

/**
 * Momenti del round (frazioni della durata) in cui parte ciascun attacco.
 * L'impatto arriva a circa il 60% dello scatto: lì l'avversaria incassa o schiva.
 */
const ATTACK_AT = { 1: 0.16, 2: 0.46 };
const IMPACT_DELAY = 0.13;

const OTHER = { me: 'opponent', opponent: 'me' };

/**
 * Coreografia del round: chi attacca per primo, se il secondo contrattacca
 * e come reagisce ciascuno (colpito, colpito da critico, schivata).
 */
function choreography(event) {
  const firstSide = event.opponent.first && !event.me.first ? 'opponent' : 'me';
  const secondSide = OTHER[firstSide];
  const first = event[firstSide];
  const second = event[secondSide];
  // Se il primo colpo manda KO il secondo, il secondo non contrattacca
  const secondAttacks = !(second.ko && first.damage === 0 && !first.dodged);
  const plan = {
    [firstSide]: { attackSlot: 1 },
    [secondSide]: { attackSlot: secondAttacks ? 2 : null },
  };
  for (const side of ['me', 'opponent']) {
    const attacker = plan[OTHER[side]].attackSlot;
    const hit = event[side];
    plan[side].reactSlot = attacker;
    plan[side].reaction = attacker == null ? null : hit.dodged ? 'dodge' : 'hit';
    plan[side].criticalTaken = Boolean(attacker != null && event[OTHER[side]].critical);
  }
  return plan;
}

/** Effect cards that entered play in the round, for the given side (the one that played them). */
function playedEffectsOf(event, side) {
  return (event.playedEffects ?? []).filter((effect) => effect.side === side);
}

/**
 * @param {boolean} finished  partita conclusa: mostra l'ultimo round, fermo,
 *                            e rende inerte la schermata (sopra c'è il risultato)
 * @param {Function} onEnd    chiamata a fine replay o con "Salta al risultato"
 */
export default function Battaglia({ match, onEnd, finished = false }) {
  const { events, players, startingHp, maxTurns } = match;
  const lastIndex = events.length - 1;

  const [index, setIndex] = useState(finished ? lastIndex : 0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);

  // Avanza di un round alla volta; dopo l'ultimo passa al risultato
  useEffect(() => {
    if (finished || paused) return undefined;
    const id = setTimeout(() => {
      if (index < lastIndex) setIndex((i) => i + 1);
      else onEnd();
    }, ROUND_MS / speed);
    return () => clearTimeout(id);
  }, [index, lastIndex, paused, speed, finished, onEnd]);

  const shownIndex = finished ? lastIndex : index;
  const event = events[shownIndex];
  const { state } = event;
  // La key fa ripartire le animazioni di ingresso a ogni round
  const roundKey = `${event.turn}-${event.round}`;
  const plan = choreography(event);
  const arena = arenaFor(match.id);

  return (
    <div className="match battle" inert={finished}>
      <header className="battle-bar">
        <Link className="battle-bar__exit" to={EXIT_PATH}>
          <Icon name="chevron-left" size={16} />
          Esci
        </Link>

        <div className="battle-bar__title">
          <p className="battle-bar__eyebrow">{match.mode} · Replay</p>
          <h1>
            Turno {event.turn} · Round {event.round}
          </h1>
        </div>

        <div className="battle-bar__controls">
          <div className="speed-toggle" role="group" aria-label="Velocità">
            {SPEEDS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={speed === value}
                onClick={() => setSpeed(value)}
              >
                {value}x
              </button>
            ))}
          </div>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => setPaused((p) => !p)}
          >
            <Icon name={paused ? 'play' : 'pause'} size={14} />
            {paused ? 'Riprendi' : 'Pausa'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={onEnd}
            aria-label="Salta al risultato"
          >
            Salta<span className="battle-bar__long"> al risultato</span>
            <Icon name="arrow-right" size={16} />
          </button>
        </div>
      </header>

      <div className="battle-players">
        <PlayerStatus player={players.me} side="me" state={state} startingHp={startingHp} />
        <PlayerStatus
          player={players.opponent}
          side="opponent"
          state={state}
          startingHp={startingHp}
        />
      </div>

      <section
        className={`arena ${paused || finished ? 'is-paused' : ''}`.trim()}
        aria-label={`Campo di gioco: ${arena.name}`}
        style={{ '--round': `${ROUND_MS / speed}ms`, '--arena': `url("${arena.image}")` }}
      >
        <div className="arena__deck arena__deck--me">
          <CardBack />
          <p>Mazzo · {state.deck.me}</p>
        </div>

        <Combatant
          key={`me-${roundKey}`}
          side="me"
          hit={event.me}
          motion={plan.me}
          advanced={match.advanced}
          playedEffects={playedEffectsOf(event, 'me')}
        />

        <div className="arena__vs">
          <p className="arena__vs-label" aria-hidden="true">
            VS
          </p>
          <p>Round {event.round}</p>
          <p className="arena__name">
            {arena.name}
            <span>{arena.place}</span>
          </p>
        </div>

        <Combatant
          key={`opp-${roundKey}`}
          side="opponent"
          hit={event.opponent}
          motion={plan.opponent}
          advanced={match.advanced}
          playedEffects={playedEffectsOf(event, 'opponent')}
        />

        <div className="arena__deck arena__deck--opponent">
          <CardBack />
          <p>Mazzo · {state.deck.opponent}</p>
        </div>
      </section>

      {/* La cronaca non sta qui: è nel risultato, apribile a fine partita */}
      <footer className="battle-progress">
        <div className="battle-progress__labels">
          <span>Avanzamento partita</span>
          <span>
            Turno {event.turn} di {maxTurns}
          </span>
        </div>
        <ProgressBar
          value={event.turn}
          max={maxTurns}
          label={`Turno ${event.turn} di ${maxTurns}`}
        />
      </footer>
    </div>
  );
}

function PlayerStatus({ player, side, state, startingHp }) {
  const hp = state.hp[side];
  return (
    <section className={`player-status player-status--${side}`} aria-label={`@${player.username}`}>
      <Avatar size={48} className="player-status__avatar" />
      <div className="player-status__info">
        <p className="player-status__name">@{player.username}</p>
        <ProgressBar value={hp} max={startingHp} label={`Punti vita di @${player.username}`} />
        <p className="player-status__meta">
          PV {hp} / {startingHp} · Mazzo {state.deck[side]} · Sconfitti {state.defeated[side]}
        </p>
      </div>
    </section>
  );
}

/** Carta in campo con i danni subiti nel round. */
function Combatant({ side, hit, motion, advanced, playedEffects = [] }) {
  const attackAt = motion.attackSlot ? ATTACK_AT[motion.attackSlot] : null;
  const reactAt = motion.reactSlot ? ATTACK_AT[motion.reactSlot] + IMPACT_DELAY : 0.15;
  const motionClasses = [
    'combatant__motion',
    attackAt != null && 'is-attacking',
    attackAt != null && hit.critical && 'is-critical',
  ]
    .filter(Boolean)
    .join(' ');
  const reactClasses = [
    'combatant__react',
    motion.reaction === 'dodge' && 'is-dodging',
    motion.reaction === 'hit' && 'is-hit',
    motion.reaction === 'hit' && motion.criticalTaken && 'is-hit-hard',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={`combatant combatant--${side} ${hit.ko ? 'is-ko' : ''}`.trim()}
      style={{
        '--dir': side === 'me' ? 1 : -1,
        '--attack-at': attackAt ?? 0,
        '--react-at': reactAt,
        '--critical-at': (attackAt ?? 0) + IMPACT_DELAY,
      }}
    >
      <div className="combatant__hit">
        <p className={`combatant__damage ${hit.damage > 0 ? 'is-damage' : ''}`.trim()}>
          {hit.damage > 0 ? `−${hit.damage}` : '0'}
        </p>
        {hit.ko ? (
          <Tag>Sconfitto</Tag>
        ) : (
          <span className="combatant__no-tag" aria-hidden="true">
            <Tag>&nbsp;</Tag>
          </span>
        )}
      </div>
      <div className="combatant__frame">
        <div className={motionClasses}>
          <div className={reactClasses}>
            <FighterCard fighter={hit.fighter} className="combatant__card" />
          </div>
        </div>
        {advanced && <CombatFlags hit={hit} />}
      </div>
      {playedEffects.length > 0 && (
        <ul
          className="combatant__played-effects"
          role="list"
          aria-label="Carte effetto giocate nel round"
        >
          {playedEffects.map((effect) => (
            <li key={effect.key} className="combatant__played-effect">
              <img className="combatant__played-effect-art" src={effect.image} alt={effect.name} />
              <div className="combatant__played-effect-body">
                <p className="combatant__played-effect-label">Carta effetto</p>
                <p className="combatant__played-effect-name">{effect.name}</p>
                {effect.cardName && (
                  <p className="combatant__played-effect-target">su {effect.cardName}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {advanced && hit.effects?.length > 0 && (
        <ul className="combatant__subcards" role="list" aria-label="Carte effetto attive">
          {hit.effects.map((name, i) => (
            <li key={`${name}-${i}`}>
              <Tag tone="elemento">{name}</Tag>
            </li>
          ))}
        </ul>
      )}
      {advanced && hit.fighter.subcardNames?.length > 0 && (
        <ul className="combatant__subcards" role="list" aria-label="Sottocarte">
          {hit.fighter.subcardNames.map((name, i) => (
            <li key={`${name}-${i}`}>
              <Tag tone="outline">{name}</Tag>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Etichette della modalità avanzata, sopra la carta: primo colpo, schivata, critico, effetti del colpo. */
function CombatFlags({ hit }) {
  const hasEffectFlag = hit.comboHits > 0 || hit.directHealthDamage > 0 || hit.reflectedDamage > 0;
  if (!hit.first && !hit.dodged && !hit.critical && !hasEffectFlag) return null;
  return (
    <div className="combatant__flags">
      {hit.first && (
        <Tag tone="outline" className="combatant__flag combatant__flag--first">
          Primo colpo
        </Tag>
      )}
      {hit.dodged && <Tag className="combatant__flag combatant__flag--dodge">Schivata!</Tag>}
      {hit.critical && <Tag className="combatant__flag combatant__flag--critical">Critico!</Tag>}
      {hit.comboHits > 0 && (
        <Tag className="combatant__flag combatant__flag--effect">Combo ×{hit.comboHits}</Tag>
      )}
      {hit.directHealthDamage > 0 && (
        <Tag className="combatant__flag combatant__flag--effect">
          Colpo diretto −{hit.directHealthDamage} PV
        </Tag>
      )}
      {hit.reflectedDamage > 0 && (
        <Tag className="combatant__flag combatant__flag--effect">
          Restituisce {hit.reflectedDamage}
        </Tag>
      )}
    </div>
  );
}

function ProgressBar({ value, max, label }) {
  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <span className="progress-bar__fill" style={{ '--value': `${(value / max) * 100}%` }} />
    </div>
  );
}
