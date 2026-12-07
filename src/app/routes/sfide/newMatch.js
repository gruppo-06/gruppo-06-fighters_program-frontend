/**
 * Logica pura del pannello "Nuova partita" (pagina Sfide), senza React:
 * la usano NewMatchPanel e Sfide, e la provano i test con node --test.
 */

/** Tipo di avversario scelto nel pannello. */
export const OPPONENT = { RANDOM: 'RANDOM', FRIEND: 'FRIEND' };

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 20;

/** Con un nickname precompilato (?avversario=) parte già "Sfida un amico". */
export function initialOpponent(prefill) {
  return prefill.trim() ? OPPONENT.FRIEND : OPPONENT.RANDOM;
}

/** Id del mazzo da usare: quello scelto se c'è ancora, altrimenti il primo ('' senza mazzi). */
export function resolveDeckId(decks, chosen) {
  if (!decks || decks.length === 0) return '';
  if (decks.some((deck) => String(deck.id) === chosen)) return chosen;
  return String(decks[0].id);
}

/** Il pulsante si attiva con un mazzo e, per l'amico, un nickname valido. */
export function canSubmit({ deckId, opponent, nickname }) {
  if (!deckId) return false;
  if (opponent !== OPPONENT.FRIEND) return true;
  const length = nickname.trim().length;
  return length >= NICKNAME_MIN && length <= NICKNAME_MAX;
}

export function submitLabel(opponent, busy) {
  if (opponent === OPPONENT.FRIEND) return busy ? 'Invio in corso…' : 'Invia sfida';
  return busy ? 'Ricerca avversario…' : 'Gioca ora';
}

/** Riepilogo delle scelte, es. "Furia · Base · avversario casuale". */
export function summary({ deckName, modeLabel, opponent, nickname }) {
  let who = 'avversario casuale';
  if (opponent === OPPONENT.FRIEND) {
    const nick = nickname.trim();
    who = nick ? `contro @${nick}` : 'contro un amico';
  }
  return `${deckName} · ${modeLabel} · ${who}`;
}
