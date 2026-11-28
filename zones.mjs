// Comarca → zona geográfica (àmbits funcionals territorials del Pla Territorial General de Catalunya),
// más Andorra y Catalunya Nord. Se usa para filtrar y para los logros por zona.
export const ZONES = {
  'Àmbit Metropolità': ['Alt Penedès', 'Baix Llobregat', 'Barcelonès', 'Garraf', 'Maresme', 'Vallès Occidental', 'Vallès Oriental'],
  'Comarques Gironines': ['Alt Empordà', 'Baix Empordà', 'Garrotxa', 'Gironès', 'Pla de l\'Estany', 'Ripollès', 'Selva'],
  'Camp de Tarragona': ['Alt Camp', 'Baix Camp', 'Baix Penedès', 'Conca de Barberà', 'Priorat', 'Tarragonès'],
  "Terres de l'Ebre": ['Baix Ebre', 'Montsià', 'Ribera d\'Ebre', 'Terra Alta'],
  'Ponent': ['Garrigues', 'Noguera', 'Pla d\'Urgell', 'Segarra', 'Segrià', 'Urgell'],
  'Comarques Centrals': ['Anoia', 'Bages', 'Berguedà', 'Moianès', 'Osona', 'Solsonès'],
  'Alt Pirineu i Aran': ['Alt Urgell', 'Alta Ribagorça', 'Cerdanya', 'Pallars Jussà', 'Pallars Sobirà', 'Val d\'Aran', 'Aran'],
  'Andorra': ['Andorra'],
  'Catalunya Nord': ['Rosselló', 'Conflent', 'Vallespir', 'Alta Cerdanya', 'Capcir', 'Fenolledès'],
};

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase()
  .replace(/^(el |la |l'|les |els )/, '').trim();

const INDEX = new Map();
for (const [zone, list] of Object.entries(ZONES)) for (const c of list) INDEX.set(norm(c), zone);

export function zoneForComarca(comarca) {
  if (!comarca) return null;
  // Algunas fichas tienen dos comarcas ("Berguedà / Cerdanya"): usamos la primera que encaje.
  for (const part of comarca.split(/\s*[\/,–-]\s*|\s+i\s+/)) {
    const z = INDEX.get(norm(part));
    if (z) return z;
  }
  return null;
}
