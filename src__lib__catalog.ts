import { useEffect, useState } from 'react';
import type { Cim } from './db';

export interface Catalog { source: string; importedAt: string; count: number; note: string; cims: Cim[]; byId: Map<string, Cim> }

let cached: Catalog | null = null;
let pending: Promise<Catalog> | null = null;

export function loadCatalog(): Promise<Catalog> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch('./data/cims.json')
      .then((r) => { if (!r.ok) throw new Error('No se encuentra el catálogo (data/cims.json).'); return r.json(); })
      .then((j) => { cached = { ...j, byId: new Map(j.cims.map((c: Cim) => [c.id, c])) }; return cached!; })
      .catch((e) => { pending = null; throw e; });
  }
  return pending;
}

export function useCatalog() {
  const [cat, setCat] = useState<Catalog | null>(cached);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!cat) loadCatalog().then(setCat, (e) => setError(e.message)); }, [cat]);
  return { catalog: cat, error };
}
