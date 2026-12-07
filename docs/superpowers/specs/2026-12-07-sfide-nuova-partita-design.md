# Pagina Sfide: pannello "Nuova partita" — design

## Perché

La pagina Sfide è il passo prima di ogni partita: deve far capire subito come
iniziare a giocare ed essere semplice e piacevole da usare. Oggi ha sei riquadri
con lo stesso peso, mazzo e modalità si scelgono due volte (partita rapida e
sfida a un amico) e le sfide ricevute, l'unica cosa che richiede una risposta,
stanno sotto un'anteprima "in arrivo".

## Obiettivi

- Un solo punto in cui si inizia una partita, in cima alla pagina.
- Scelte visive (card selezionabili) al posto di menu a tendina.
- Le sfide ricevute subito visibili dopo il pannello.

Fuori obiettivo: matchmaking nuovo, cambi al backend (vietati), nuove API.
Da evitare: più passaggi di prima per avviare una partita casuale.

## Approcci considerati

- **A. Pannello unico "Nuova partita"** — scelto dall'utente. Mazzo, modalità e
  avversario in tre passi numerati, un solo pulsante principale. Scelte fatte
  una volta sola.
- B. Due card affiancate "Partita rapida" / "Sfida un amico": più immediato
  vedere le due strade, ma scelte ripetute.

## Design

Ordine della pagina:

1. **Intestazione**: titolo "Sfide" e una riga di sottotitolo.
2. **Nuova partita** (pannello in evidenza, bordo accento):
   - _1 Mazzo_: griglia di card selezionabili (radio), ognuna con nome e
     numero di carte; il primo mazzo è preselezionato. Senza mazzi: invito a
     crearne uno (link a `/mazzi/nuovo`) e il resto del pannello non compare.
   - _2 Modalità_: due card (Base / Avanzata) con icona e descrizione breve.
   - _3 Avversario_: due card (Casuale / Sfida un amico). Con "Sfida un amico"
     compare il campo nickname (3–20 caratteri). Se l'URL ha `?avversario=`
     è preselezionato "Sfida un amico" con il nickname compilato.
   - Riepilogo in una riga ("Mazzo X · Base · avversario casuale") e pulsante
     grande che cambia testo: "Gioca ora" (POST `/matches/quick`, poi
     `/partita?match=id`) oppure "Invia sfida" (POST `/matches`, messaggio di
     conferma e aggiornamento delle sfide inviate). Stessi messaggi d'errore di
     oggi.
3. **Sfide ricevute**: card evidenziate con un contatore nel titolo; ogni sfida
   mostra chi sfida, modalità, data e i pulsanti Accetta / Rifiuta. Accetta usa
   il mazzo scelto nel pannello (niente menu a tendina per riga), con l'indicazione
   del mazzo in uso. Polling ogni 10 s come oggi.
4. **Sfide inviate** e **Storico**: elenchi compatti affiancati da desktop,
   uno sotto l'altro su mobile.
5. **Sfide giornaliere** (anteprima "in arrivo") in fondo.

Accessibilità: i gruppi di card sono `fieldset` con `legend` e radio nascosti
(come l'attuale `.sfide-mode`), focus visibile, `aria-live` per i messaggi.

## Lasciato a chi realizza

Icone e dettagli visivi delle card (con i token esistenti), testi di aiuto,
eventuale componente condiviso per i gruppi di card.
