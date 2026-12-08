/**
 * Collection cards: the public catalogue (GET /cards) with the owned copies
 * (GET /me/collection) matched by code. The collection page shows every
 * catalogue card; the ones without copies are the not-owned ones.
 * Pure module (no Vite-specific imports) so that `npm test` can run it.
 *
 * @param {object[]} catalog    page content of GET /cards
 * @param {object[]} collection page content of GET /me/collection
 * @returns {object[]} every catalogue card with a `quantity` field (owned copies)
 */
export function collectionCards(catalog, collection) {
  const copies = new Map(collection.map((entry) => [entry.code, entry.quantity]));
  return catalog.map((card) => ({ ...card, quantity: copies.get(card.code) ?? 0 }));
}
