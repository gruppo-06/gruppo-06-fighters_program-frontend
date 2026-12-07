/** Arene della battaglia: sfondo e nome, scelte in modo fisso per ogni partita. */
export const ARENAS = [
  { slug: 'fp-af-01', name: 'Arena della Terra Rossa', place: 'Colline di Ngong (Kenya)' },
  { slug: 'fp-af-02', name: 'Piazza del Mercato', place: "Korhogo (Costa d'Avorio)" },
  { slug: 'fp-af-03', name: 'Corte delle Dune', place: 'Erg Chebbi, Merzouga (Marocco)' },
  { slug: 'fp-ea-01', name: 'Arena del Viadotto', place: 'Glenfinnan, Scozia (Regno Unito)' },
  { slug: 'fp-ea-02', name: 'Banchina della Città Vecchia', place: 'Vieux-Québec (Canada)' },
  { slug: 'fp-ea-03', name: 'Riva Elettrica', place: 'Fiume Han, Seul (Corea del Sud)' },
  { slug: 'fp-eu-01', name: 'Corte del Passo', place: 'Gola di Garni (Armenia)' },
  { slug: 'fp-eu-02', name: 'Scalo Ferroviario', place: 'Leopoli (Ucraina)' },
  { slug: 'fp-eu-03', name: 'Anello della Steppa', place: 'Korgalzhyn (Kazakistan)' },
  { slug: 'fp-gen-01', name: 'Arena Centrale APEX', place: 'Ariake, Tokyo (Giappone)' },
  { slug: 'fp-gen-02', name: 'Ring Sottotraccia', place: 'Officine Grandi Riparazioni, Torino' },
  { slug: 'fp-gen-03', name: 'Arena del Bacino', place: 'Grande Dixence, Vallese (Svizzera)' },
  { slug: 'fp-ip-01', name: 'Arena delle Maree', place: 'Karangasem, Bali (Indonesia)' },
  { slug: 'fp-ip-02', name: 'Cortile del Monsone', place: 'Quiapo, Manila (Filippine)' },
  { slug: 'fp-ip-03', name: 'Passo tra le Nuvole', place: 'Kagbeni, Mustang (Nepal)' },
  { slug: 'fp-pa-01', name: 'Terrazza delle Cordigliere', place: 'San Pedro de Atacama (Cile)' },
  { slug: 'fp-pa-02', name: 'Molo Metropolitano', place: 'Balboa, Città di Panama' },
  { slug: 'fp-pa-03', name: 'Corte dei Caraibi', place: 'Cap-Haïtien (Haiti)' },
].map((arena) => ({ ...arena, image: `/images/arene/${arena.slug}.webp` }));

/** La stessa partita si gioca sempre nella stessa arena. */
export function arenaFor(matchId) {
  const index = Math.abs(Number(matchId) || 0) % ARENAS.length;
  return ARENAS[index];
}
