/**
 * Compensation credits granted by a pack opening.
 *
 * A pack never grants a Fighter the player already owns: when the player owns
 * every Fighter of a rarity, that slot pays credits instead of a card. Pure
 * logic, kept out of the component so it can be tested with `npm test`.
 */

/**
 * Message shown under the cards of an opening, or null when the pack granted
 * no compensation credits.
 *
 * @param {number} [credits]  compensationCredits returned by the opening
 * @returns {string|null}
 */
export function compensationMessage(credits) {
  const amount = Number(credits);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return `Hai già tutte le carte di una rarità: +${amount} crediti`;
}
