import type { Cim, Excursion, PersonId, Plan, Photo } from './db';

export type PeakStatus = 'pendiente' | 'planificada' | 'marc' | 'lara' | 'ambos';

export interface PeakState { marc?: string; lara?: string; planned?: string } // fecha de la primera subida / del plan

export function peakStates(excursions: Excursion[], plans: Plan[]) {
  const map = new Map<string, PeakState>();
  const sorted = [...excursions].sort((a, b) => a.date.localeCompare(b.date));
  for (const e of sorted) for (const p of e.peakIds) {
    const s = map.get(p) ?? {};
    for (const who of e.participants) if (!s[who]) s[who] = e.date;
    map.set(p, s);
  }
  for (const pl of plans) if (!pl.done) for (const p of pl.peakIds) {
    const s = map.get(p) ?? {};
    if (!s.planned || (pl.date && pl.date < s.planned)) s.planned = pl.date ?? '9999';
    map.set(p, s);
  }
  return map;
}

export function statusOf(s: PeakState | undefined): PeakStatus {
  if (!s) return 'pendiente';
  if (s.marc && s.lara) return 'ambos';
  if (s.marc) return 'marc';
  if (s.lara) return 'lara';
  if (s.planned) return 'planificada';
  return 'pendiente';
}

export const STATUS_LABEL: Record<PeakStatus, string> = {
  pendiente: 'Pendiente', planificada: 'Planificada', marc: 'Completada por Marc', lara: 'Completada por Lara', ambos: 'Completada por los dos',
};
export const STATUS_STYLE: Record<PeakStatus, { bg: string; fg: string; dot: string }> = {
  pendiente: { bg: '#EDEAE2', fg: '#4F554D', dot: '#FFFDF8' },
  planificada: { bg: '#E2EBF2', fg: '#2C4F68', dot: '#3D6B8C' },
  marc: { bg: '#E9EEDD', fg: '#46552C', dot: '#7A8B5A' },
  lara: { bg: '#F4E8D2', fg: '#7A5418', dot: '#B5832F' },
  ambos: { bg: '#2E4B3B', fg: '#FFFDF8', dot: '#2E4B3B' },
};

/** Cimas distintas completadas (cada cima cuenta una vez aunque la hayan subido los dos). */
export function completedIds(states: Map<string, PeakState>, who?: PersonId | 'ambos') {
  const out: string[] = [];
  for (const [id, s] of states) {
    if (who === 'marc' ? s.marc : who === 'lara' ? s.lara : who === 'ambos' ? s.marc && s.lara : s.marc || s.lara) out.push(id);
  }
  return out;
}

export interface Totals {
  excursions: number; peaks: number; km: number; up: number; down: number; minutes: number; maxAlt: number;
  comarcas: number; zones: number; photos: number; avgKm: number;
}

export function totals(excursions: Excursion[], byId: Map<string, Cim>, photos: Photo[], who?: PersonId): Totals {
  const ex = who ? excursions.filter((e) => e.participants.includes(who)) : excursions;
  const peaks = new Set<string>(); const comarcas = new Set<string>(); const zones = new Set<string>();
  let km = 0, up = 0, down = 0, minutes = 0, maxAlt = 0;
  for (const e of ex) {
    km += e.km ?? 0; up += e.up ?? 0; down += e.down ?? 0; minutes += e.durationMin ?? 0;
    maxAlt = Math.max(maxAlt, e.maxAlt ?? 0);
    for (const p of e.peakIds) {
      peaks.add(p); const c = byId.get(p);
      if (c) { maxAlt = Math.max(maxAlt, c.altitude ?? 0); if (c.comarca) comarcas.add(c.comarca); if (c.zone) zones.add(c.zone); }
    }
  }
  const exIds = new Set(ex.map((e) => e.id));
  return {
    excursions: ex.length, peaks: peaks.size, km, up, down, minutes, maxAlt, comarcas: comarcas.size, zones: zones.size,
    photos: photos.filter((p) => exIds.has(p.excursionId)).length, avgKm: ex.length ? km / ex.length : 0,
  };
}
