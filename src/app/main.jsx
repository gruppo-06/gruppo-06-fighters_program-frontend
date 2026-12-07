/** Punto d'ingresso della single page application dell'area giocatore*/
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { onSessionExpired } from '../services/api.js';
import { router } from './router.jsx';

// Token scaduto o rifiutato dal backend: si torna all'accesso e, dopo il login, alla home
onSessionExpired(() => {
  if (router.state.location.pathname === '/accesso') return;
  router.navigate('/accesso', {
    replace: true,
    state: { sessionExpired: true },
  });
});

createRoot(document.getElementById('app-root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
