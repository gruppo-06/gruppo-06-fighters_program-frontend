/**
 * Premio di una partita vinta, letto dai movimenti dei crediti (GET /me/credits).
 *
 * Il backend accredita la vittoria come movimento MATCH_WIN con riferimento
 * "Match <id> won" (economy/MatchWinReward). La cifra non è scritta qui: si mostra
 * quella realmente accreditata. Pareggi e sconfitte non hanno premio.
 */
const MATCH_WIN = 'MATCH_WIN';

/**
 * @param {{ balance: number, movements?: { amount: number, type: string, reference?: string }[] } | null} summary
 * @param {number | string} matchId
 * @returns {{ credits: number, balance: number } | null}  null se il movimento non c'è
 *          (partita persa, o vecchia e fuori dagli ultimi 20 movimenti)
 */
export function matchReward(summary, matchId) {
  const reference = `Match ${matchId} won`;
  const movement = summary?.movements?.find(
    (item) => item.type === MATCH_WIN && item.reference === reference,
  );
  if (!movement) return null;
  return { credits: movement.amount, balance: summary.balance };
}
