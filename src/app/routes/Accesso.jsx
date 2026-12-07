/** Accesso e registrazione del giocatore. */
import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { login, register } from '../../services/auth.js';
import './Accesso.css';

const MODES = {
  login: { heading: 'Accesso', action: 'Accedi', switchLabel: 'Non hai un account? Registrati' },
  register: {
    heading: 'Registrazione',
    action: 'Crea account',
    switchLabel: 'Hai già un account? Accedi',
  },
};

export default function Accesso() {
  const navigate = useNavigate();
  const location = useLocation();
  // /app/accesso?modo=registrazione apre direttamente la registrazione (link "Registrati" del sito pubblico)
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(() =>
    searchParams.get('modo') === 'registrazione' ? 'register' : 'login',
  );
  const [form, setForm] = useState({ nickname: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [backHref] = useState(publicReferrer);
  const texts = MODES[mode];

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form.nickname, form.email, form.password);
      }
      // Dopo login o registrazione si entra sempre dalla home dell'area giocatore
      navigate('/', { replace: true });
    } catch (failure) {
      setError(messageOf(failure, mode));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`access access--${mode}`}>
      {/* <a> normale (non <Link>): si torna al sito pubblico, fuori dalla SPA */}
      <a className="access__back" href={backHref}>
        <Icon name="chevron-left" size={16} />
        Indietro
      </a>
      <a className="access__logo" href="/">
        <img src="/images/logo.webp" alt="Fighters Program – Home" width="192" height="64" />
      </a>
      {location.state?.sessionExpired && (
        <p className="access__notice" role="status">
          La sessione è scaduta: accedi di nuovo per continuare.
        </p>
      )}
      <section className="access__panel" aria-labelledby="access-title">
        <h1 id="access-title" className="visually-hidden">
          {texts.heading}
        </h1>
        <form className="access__form" onSubmit={submit}>
          {mode === 'register' && (
            <label className="access__field">
              <span>Nickname</span>
              <input
                value={form.nickname}
                onChange={update('nickname')}
                minLength={3}
                maxLength={20}
                autoComplete="username"
                required
              />
            </label>
          )}
          <label className="access__field">
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
              required
            />
          </label>
          <div className="access__field access__field--password">
            <label className="access__field-label" htmlFor="access-password">
              Password
            </label>
            <input
              id="access-password"
              type={passwordVisible ? 'text' : 'password'}
              value={form.password}
              onChange={update('password')}
              minLength={mode === 'register' ? 8 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            <button
              className="access__password-toggle"
              type="button"
              aria-label={passwordVisible ? 'Nascondi password' : 'Mostra password'}
              aria-pressed={passwordVisible}
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              {passwordVisible ? 'Nascondi' : 'Mostra'}
            </button>
          </div>
          {error && (
            <p className="access__error" role="alert">
              {error}
            </p>
          )}
          <button className="button button--lg access__submit" type="submit" disabled={busy}>
            {busy ? 'Attendere…' : texts.action}
          </button>
        </form>
        <button
          className="access__switch"
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
        >
          {texts.switchLabel}
        </button>
      </section>
    </main>
  );
}

/**
 * Destinazione del link "Indietro": la pagina pubblica da cui si è arrivati
 * (es. fazioni.html → Gioca → accesso), altrimenti la home.
 * Non si usa history.back(): tornerebbe a una rotta protetta di /app,
 * che rimanderebbe subito qui.
 */
function publicReferrer() {
  try {
    const from = new URL(document.referrer);
    if (from.origin === window.location.origin && !from.pathname.startsWith('/app')) {
      return from.pathname + from.search + from.hash;
    }
  } catch {
    // referrer vuoto (link diretto, preferito, altro sito)
  }
  return '/';
}

function messageOf(failure, mode) {
  if (failure.status === 401) return 'Email o password non corretti.';
  if (failure.status === 409) return 'Nickname o email già in uso.';
  if (failure.status === 400) {
    return mode === 'register'
      ? 'Controlla i dati: nickname da 3 a 20 caratteri, password di almeno 8.'
      : 'Controlla email e password.';
  }
  return 'Il server non risponde. Riprova tra poco.';
}
