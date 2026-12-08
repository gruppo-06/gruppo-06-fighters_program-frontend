import { Navigate } from 'react-router-dom';
import { isLoggedIn } from '../services/auth.js';

/** Mostra la rotta solo a un giocatore autenticato; altrimenti porta all'accesso. */
export default function RequireAuth({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/accesso" replace />;
  }
  return children;
}
