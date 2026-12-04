/** Accesso e registrazione del giocatore. */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { login, register } from '../../services/auth.js';
import './Accesso.css';

const MODES = {
  login: { title: 'Bentornato', action: 'Accedi', switchLabel: 'Non hai un account? Registrati' },
  register: {
    title: 'Unisciti al torneo',
    action: 'Crea account',
    switchLabel: 'Hai già un account? Accedi',
  },
};

export default function Accesso() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ nickname: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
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
      navigate(location.state?.from ?? '/collezione', { replace: true });
    } catch (failure) {
      setError(messageOf(failure, mode));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="access">
      {/* <a> normale (non <Link>): si torna al sito pubblico, fuori dalla SPA */}
      <a className="access__back" href={backHref}>
        <Icon name="chevron-left" size={16} />
        Indietro
      </a>
      <a className="access__logo" href="/">
        <img src="/images/logo.webp" alt="Fighters Program – Home" width="192" height="64" />
      </a>
      <section className="access__panel" aria-labelledby="access-title">
        <p className="eyebrow">Area giocatore</p>
        <h1 id="access-title" className="access__title">
          {texts.title}
        </h1>
        {location.state?.sessionExpired && (
          <p className="access__notice" role="status">
            La sessione è scaduta: accedi di nuovo per continuare.
          </p>
        )}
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
          <label className="access__field">
            <span>Password</span>
            <span className="access__password-control">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={update('password')}
                minLength={mode === 'register' ? 8 : undefined}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                className="access__password-toggle"
                type="button"
                aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.25 12s3.5-6 9.75-6 9.75 6 9.75 6-3.5 6-9.75 6-9.75-6-9.75-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                  {showPassword && <path d="m4 4 16 16" />}
                </svg>
              </button>
            </span>
          </label>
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
