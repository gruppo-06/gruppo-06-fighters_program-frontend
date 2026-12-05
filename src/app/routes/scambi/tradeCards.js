/**
 * Logica pura della pagina Scambi: carte selezionabili e messaggi d'errore.
 * Separata dal componente per poterla testare con `npm test`.
 */

/**
 * Carte che il giocatore può offrire: quelle della sua collezione.
 * `max` è il numero di copie possedute.
 */
export function offerableCards(collection) {
  return collection
    .filter((entry) => entry.quantity > 0)
    .map((entry) => ({
      cardId: entry.cardId,
      code: entry.code,
      name: entry.name,
      rarity: entry.rarity,
      max: entry.quantity,
      card: entry,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Carte che il giocatore può chiedere: tutto il catalogo.
 * POST /trades vuole il cardId, che il catalogo espone solo se il backend
 * restituisce `id`; altrimenti lo ricaviamo dalla collezione del giocatore.
 * Le carte di cui non si conosce l'id finiscono in `unavailable`.
 */
export function requestableCards(catalog, collection) {
  const ownedIds = new Map(collection.map((entry) => [entry.code, entry.cardId]));
  const available = [];
  let unavailable = 0;
  for (const card of catalog) {
    const cardId = card.id ?? ownedIds.get(card.code);
    if (cardId == null) {
      unavailable += 1;
    } else {
      available.push({ cardId, code: card.code, name: card.name, rarity: card.rarity, card });
    }
  }
  available.sort((a, b) => a.code.localeCompare(b.code));
  return { available, unavailable };
}

/** Le opzioni che contengono `text` nel nome o nel codice (ricerca senza maiuscole). */
export function filterCards(options, text) {
  const query = text.trim().toLowerCase();
  if (!query) return options;
  return options.filter(
    (option) =>
      option.name.toLowerCase().includes(query) || option.code.toLowerCase().includes(query),
  );
}

/**
 * Nuove righe di un lato dopo aver impostato `quantity` copie di `option`:
 * 0 toglie la carta, il massimo è `option.max` (copie possedute) se c'è.
 */
export function setCardQuantity(items, option, quantity) {
  const copies = Math.min(quantity, option.max ?? Infinity);
  if (copies <= 0) return items.filter((item) => item.cardId !== option.cardId);
  if (items.some((item) => item.cardId === option.cardId)) {
    return items.map((item) =>
      item.cardId === option.cardId ? { ...item, quantity: copies } : item,
    );
  }
  return [...items, { ...option, quantity: copies }];
}

/** Corpo di POST /trades a partire dalle righe scelte nel form. */
export function tradeRequestBody(recipientNickname, offered, requested) {
  const toRequest = ({ cardId, quantity }) => ({ cardId, quantity });
  return {
    recipientNickname: recipientNickname.trim(),
    offered: offered.map(toRequest),
    requested: requested.map(toRequest),
  };
}

export const ACTION_ERROR = 'Operazione non riuscita. Riprova tra poco.';
export const NETWORK_ERROR =
  'Impossibile contattare il server. Controlla la connessione e riprova.';
const SESSION_EXPIRED = 'La sessione è scaduta: accedi di nuovo per continuare.';

export const NICKNAME_MIN = 3;

/**
 * Controlli prima dell'invio. Restituisce gli errori per campo
 * (nickname, offered, requested); oggetto vuoto se è tutto a posto.
 */
export function validateTrade(nickname, offered, requested) {
  const errors = {};
  const name = nickname.trim();
  if (!name) {
    errors.nickname = 'Scrivi il nickname del giocatore a cui proporre lo scambio.';
  } else if (name.length < NICKNAME_MIN) {
    errors.nickname = `Il nickname è troppo corto: ha almeno ${NICKNAME_MIN} caratteri.`;
  }
  if (offered.length === 0) errors.offered = 'Scegli almeno una carta da offrire.';
  if (requested.length === 0) errors.requested = 'Scegli almeno una carta da chiedere.';
  return errors;
}

const NOT_ENOUGH_OWN = 'You do not have enough uncommitted copies';
const NOT_ENOUGH_RECIPIENT = 'The recipient does not own enough copies';
const SELF_TRADE = 'You cannot trade with yourself';

/**
 * Errore di POST /trades → { field, text }: `field` è la parte del form da correggere
 * (nickname, offered, requested) oppure "form" se riguarda tutto lo scambio.
 * `status` è null se la richiesta non è arrivata al server.
 */
export function proposeError(status, message, nickname) {
  const name = nickname.trim();
  if (status === null) return { field: 'form', text: NETWORK_ERROR };
  if (status === 401) return { field: 'form', text: SESSION_EXPIRED };
  if (status === 404) {
    return {
      field: 'nickname',
      text: `Nessun giocatore si chiama @${name}. Controlla di averlo scritto bene.`,
    };
  }
  if (status === 400 && message === SELF_TRADE) {
    return { field: 'nickname', text: 'Non puoi proporre uno scambio a te stesso.' };
  }
  if (status === 422 && message === NOT_ENOUGH_OWN) {
    return {
      field: 'offered',
      text: 'Non hai abbastanza copie libere di queste carte: alcune sono già impegnate in scambi in attesa. Riduci le copie o annulla uno scambio inviato.',
    };
  }
  if (status === 422 && message === NOT_ENOUGH_RECIPIENT) {
    return {
      field: 'requested',
      text: `@${name} non possiede abbastanza copie delle carte che chiedi. Riduci le copie o scegli altre carte.`,
    };
  }
  if (status === 422) {
    return {
      field: 'form',
      text: 'Una o più carte non sono più nel catalogo. Ricarica la pagina.',
    };
  }
  if (status === 400) return { field: 'form', text: 'Controlla i dati dello scambio e riprova.' };
  return { field: 'form', text: ACTION_ERROR };
}

const ACTION_VERBS = { accept: 'accettare', decline: 'rifiutare', cancel: 'annullare' };

/** Messaggio per un errore di accept / decline / cancel (`status` null = server irraggiungibile). */
export function actionErrorMessage(status, action) {
  if (status === null) return NETWORK_ERROR;
  if (status === 401) return SESSION_EXPIRED;
  if (status === 404) return 'Questo scambio non esiste più.';
  if (status === 409) return 'Lo scambio non è più in attesa: è già stato concluso o annullato.';
  if (status === 422) {
    return 'Una delle due parti non ha più le carte dello scambio, quindi non si può concludere.';
  }
  if (status === 403) return `Non puoi ${ACTION_VERBS[action] ?? 'modificare'} questo scambio.`;
  return `Non è stato possibile ${ACTION_VERBS[action] ?? 'completare'} lo scambio. Riprova tra poco.`;
}

/** Amici il cui nickname contiene `text` (senza maiuscole), in ordine alfabetico. */
export function filterFriends(friends, text) {
  const query = text.trim().toLowerCase();
  return friends
    .filter((friend) => friend.nickname.toLowerCase().includes(query))
    .sort((a, b) => a.nickname.localeCompare(b.nickname, 'it'));
}
