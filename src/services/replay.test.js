import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toBattle } from './replay.js';

const CHALLENGER = 'Leyla Mammadova';
const OPPONENT = 'Marco Rossi';

/** Replay decks: one card per player, with the minimal catalog data. */
const CHALLENGER_DECK = [
  {
    code: 'AF01',
    name: CHALLENGER,
    faction: 'Africana',
    rarity: 'rara',
    atk: 80,
    def: 70,
    vel: 60,
    crt: 20,
  },
];
const OPPONENT_DECK = [
  {
    code: 'AF02',
    name: OPPONENT,
    faction: 'Euroatlantica',
    rarity: 'comune',
    atk: 70,
    def: 60,
    vel: 50,
    crt: 10,
  },
];

/** One log round: the two fighters (challenger and opponent) and the effect events. */
function turn(turnNumber, effects = []) {
  return {
    turnNumber,
    roundNumber: turnNumber,
    fighterOne: { cardCode: 'AF01', deckPosition: 0, struckFirst: true, hits: 1, damageDealt: 12 },
    fighterTwo: { cardCode: 'AF02', deckPosition: 0, struckFirst: false, hits: 1, damageDealt: 8 },
    outcome: null,
    healthOneAfter: 492,
    healthTwoAfter: 488,
    narration: 'Round di prova.',
    effects,
  };
}

/** Finished replay of an advanced match, with the given rounds. */
function replay(turns) {
  return {
    id: 7,
    status: 'FINISHED',
    mode: 'ADVANCED',
    challengerNickname: 'sfidante',
    opponentNickname: 'sfidato',
    challengerDeck: CHALLENGER_DECK,
    opponentDeck: OPPONENT_DECK,
    challengerEffects: [{ code: 'EF01', name: 'Primo colpo' }],
    opponentEffects: [{ code: 'EF12', name: 'Combo Breaker' }],
    log: {
      startingHealth: 500,
      summary: {
        outcome: 'WINNER_ONE',
        endReason: 'KNOCKOUT',
        totalTurns: turns.length,
        cards: [],
      },
      turns,
    },
  };
}

/** Effect card that entered play in the first round, played by the opponent. */
const PLAYED = {
  player: 'TWO',
  effectCode: 'EF12',
  effectName: 'Combo Breaker',
  kind: 'PLAYED',
  cardName: OPPONENT,
  amount: 0,
  beforeStrikes: true,
};

test("toBattle: la carta effetto giocata sta dalla parte di chi l'ha giocata", () => {
  const battle = toBattle(replay([turn(1, [PLAYED])]), 'sfidante');
  assert.equal(battle.events[0].playedEffects.length, 1);
  const [effect] = battle.events[0].playedEffects;
  assert.equal(effect.side, 'opponent');
  assert.equal(effect.code, 'EF12');
  assert.equal(effect.name, 'Combo Breaker');
  assert.equal(effect.cardName, OPPONENT);
  assert.match(effect.image, /\/api\/effect-cards\/EF12\/image$/);
});

test('toBattle: dal punto di vista dell\'avversario la carta effetto è "me"', () => {
  const battle = toBattle(replay([turn(1, [PLAYED])]), 'sfidato');
  assert.equal(battle.events[0].playedEffects[0].side, 'me');
});

test('toBattle: gli eventi degli effetti che non sono PLAYED non mostrano carte', () => {
  const battle = toBattle(replay([turn(1, [{ ...PLAYED, kind: 'EXPIRED' }])]), 'sfidante');
  assert.deepEqual(battle.events[0].playedEffects, []);
});

test('toBattle: un round senza effetti ha playedEffects vuoto', () => {
  const battle = toBattle(replay([turn(1)]), 'sfidante');
  assert.deepEqual(battle.events[0].playedEffects, []);
});

test('toBattle: la stessa carta effetto giocata due volte ha due chiavi diverse', () => {
  const battle = toBattle(replay([turn(1, [PLAYED, { ...PLAYED }])]), 'sfidante');
  const effects = battle.events[0].playedEffects;
  assert.equal(effects.length, 2);
  assert.equal(effects[0].code, effects[1].code);
  // The key tells turn, round and index apart: two equal cards never collide
  assert.notEqual(effects[0].key, effects[1].key);
  assert.match(effects[0].key, /1-1-0$/);
  assert.match(effects[1].key, /1-1-1$/);
});

test('toBattle: la carta effetto ha la sua illustrazione anche se il nome manca', () => {
  const battle = toBattle(replay([turn(1, [{ ...PLAYED, effectName: undefined }])]), 'sfidante');
  assert.equal(battle.events[0].playedEffects[0].name, 'EF12');
});
