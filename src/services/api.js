/**
 * Client HTTP verso il backend.
 *
 * L'URL base si configura con la variabile VITE_API_URL nel file .env
 * (vedi .env.example). Tutte le chiamate al backend devono passare da qui.
 *
 * Esempio:
 *   import { api } from '../services/api.js';
 *   const carte = await api.get('/cards');
 *   await api.post('/auth/login', { email, password });
 *
 * Sessione: il token si salva con la sua scadenza. Quando scade, o il backend
 * lo rifiuta (401), viene cancellato e su window parte SESSION_EXPIRED_EVENT
 * (ascoltalo con onSessionExpired): la SPA lo usa per tornare all'accesso.
 */

/**
 * `import.meta.env` esiste solo con Vite: sotto Node (npm test) manca e vale {}.
 * Le variabili d'ambiente non configurate si comportano come se non ci fossero.
 */
const ENV = import.meta.env ?? {};
const BASE_URL = (ENV.VITE_API_URL ?? '').replace(/\/+$/, '');
const TOKEN_KEY = 'fighters-program.token';

/** Il token si considera scaduto un po' prima, per non usarlo proprio mentre scade. */
const EXPIRY_MARGIN_MS = 10_000;

export const SESSION_EXPIRED_EVENT = 'fighters-program:session-expired';

/** Origine del backend (es. http://localhost:8080), per gli URL che il backend restituisce già con /api/... */
export const API_ORIGIN = BASE_URL ? new URL(BASE_URL).origin : '';

/** URL assoluto di una risorsa del backend a partire dal percorso che restituisce (es. imageUrl). */
export function backendUrl(path) {
  return path ? `${API_ORIGIN}${path}` : null;
}

// Copia in memoria: se localStorage non è disponibile (es. navigazione privata bloccata)
// la sessione dura quanto la pagina
let memoryToken = null;

/** @returns {{ accessToken: string, expiresAt: number | null } | null} */
function readStoredToken() {
  let raw;
  try {
    raw = localStorage.getItem(TOKEN_KEY);
  } catch {
    return memoryToken;
  }
  if (raw === null) return null;
  try {
    const stored = JSON.parse(raw);
    if (typeof stored?.accessToken === 'string') return stored;
  } catch {
    // formato vecchio: solo il token, senza scadenza
  }
  return { accessToken: raw, expiresAt: null };
}

/** Token valido dell'utente, o null se manca o è scaduto (in quel caso viene cancellato). */
export function getToken() {
  const stored = readStoredToken();
  if (!stored) return null;
  if (stored.expiresAt !== null && stored.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) {
    setToken(null);
    return null;
  }
  return stored.accessToken;
}

/**
 * Salva il token ricevuto al login, o lo cancella se `token` è null.
 * @param {string | null} token
 * @param {number} [expiresIn] durata in secondi (campo expiresIn della risposta di login)
 */
export function setToken(token, expiresIn) {
  memoryToken = token
    ? { accessToken: token, expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : null }
    : null;
  try {
    if (memoryToken) {
      localStorage.setItem(TOKEN_KEY, JSON.stringify(memoryToken));
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // localStorage non disponibile: resta la copia in memoria
  }
}

/** Registra `listener` per la sessione scaduta e restituisce la funzione per rimuoverlo. */
export function onSessionExpired(listener) {
  window.addEventListener(SESSION_EXPIRED_EVENT, listener);
  return () => window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
}

if (!BASE_URL && ENV.DEV) {
  console.warn('[api] VITE_API_URL non impostata: copia .env.example in .env');
}

/**
 * Errore lanciato quando il backend risponde con uno status non 2xx.
 * Il backend risponde con { code, message, details }: `code` (es. 'INVALID_DECK')
 * e `details` (elenco di violazioni) sono copiati qui; il corpo completo resta in `data`.
 * Gli errori di rete (backend irraggiungibile) NON sono ApiError: restano l'errore di fetch.
 */
export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.code = typeof data?.code === 'string' ? data.code : null;
    this.details = Array.isArray(data?.details) ? data.details : [];
  }
}

/**
 * Esegue una richiesta e restituisce il JSON della risposta
 * (o null se la risposta non ha corpo).
 *
 * @param {string} path percorso relativo, es. '/cards'
 * @param {RequestInit & { body?: unknown }} [options]
 */
export async function request(path, options = {}) {
  const { body, headers, ...rest } = options;
  const isJsonBody = body !== undefined && !(body instanceof FormData);
  const hadSession = readStoredToken() !== null;
  const token = getToken();

  // Il token è appena scaduto lato client (getToken l'ha cancellato): sessione finita
  if (hadSession && !token) {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(isJsonBody && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: isJsonBody ? JSON.stringify(body) : body,
  });

  // Il backend ha rifiutato il token (scaduto o revocato): sessione finita
  if (response.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? response.statusText, data);
  }

  return data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
