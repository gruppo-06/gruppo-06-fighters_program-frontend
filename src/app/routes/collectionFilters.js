/**
 * Collection page filters: free-text search, faction, rarity, class and owned
 * copies. Pure logic, kept out of the component so that `npm test` can run it.
 *
 * @param {object[]} cards    cards with `name`, `faction`, `rarity`, `role`, `owned`
 * @param {object}   filters  { query, faction, rarity, cardClass, ownedOnly }
 * @returns {object[]} cards that match every applied filter
 */
export function filterCollection(cards, filters = {}) {
  const { query = '', faction = '', rarity = '', cardClass = '', ownedOnly = false } = filters;
  const text = query.trim().toLowerCase();
  return cards.filter(
    (card) =>
      (!text || card.name.toLowerCase().includes(text)) &&
      (!faction || card.faction === faction) &&
      (!rarity || card.rarity === rarity) &&
      (!cardClass || card.role === cardClass) &&
      (!ownedOnly || card.owned),
  );
}
