import type { Cim, Excursion } from './db';

export interface Achievement { id: string; title: string; detail: string; group: string; unlockedAt?: string; progress: number; goal: number }

/** Recorre las excursiones en orden y anota la fecha en que se alcanzó cada logro (conjunto: Marc o Lara). */
export function computeAchievements(excursions: Excursion[], byId: Map<string, Cim>): Achievement[] {
  const ex = [...excursions].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const defs: { id: string; title: string; detail: string; group: string; goal: number; value: (s: Run) => number }[] = [];
  for (const n of [1, 5, 10, 25, 50, 75, 100]) defs.push({
    id: `cims-${n}`, group: 'Cimas', goal: n, value: (s) => s.peaks.size,
    title: n === 1 ? 'Primera cima' : n === 100 ? '¡100 Cims!' : `${n} cimas`, detail: n === 1 ? 'La primera de todas' : `${n} cimas distintas del catálogo`,
  });
  defs.push({ id: 'alt-2000', group: 'Altura', goal: 2000, title: 'Por encima de 2.000 m', detail: 'Primera cima de más de 2.000 m', value: (s) => s.maxPeakAlt });
  defs.push({ id: 'alt-3000', group: 'Altura', goal: 3000, title: 'Tresmil', detail: 'Primera cima de más de 3.000 m', value: (s) => s.maxPeakAlt });
  defs.push({ id: 'exc-10', group: 'Constancia', goal: 10, title: '10 excursiones', detail: 'Diez salidas registradas', value: (s) => s.count });
  defs.push({ id: 'exc-25', group: 'Constancia', goal: 25, title: '25 excursiones', detail: 'Veinticinco salidas', value: (s) => s.count });
  defs.push({ id: 'km-100', group: 'Distancia', goal: 100, title: '100 km', detail: '100 km acumulados', value: (s) => s.km });
  defs.push({ id: 'km-500', group: 'Distancia', goal: 500, title: '500 km', detail: '500 km acumulados', value: (s) => s.km });
  defs.push({ id: 'up-10000', group: 'Desnivel', goal: 10000, title: '10.000 m de desnivel', detail: 'Desnivel positivo acumulado', value: (s) => s.up });
  defs.push({ id: 'up-8848', group: 'Desnivel', goal: 8848, title: 'Un Everest', detail: '8.848 m de desnivel positivo acumulado', value: (s) => s.up });
  for (const n of [5, 10, 20, 30]) defs.push({ id: `comarques-${n}`, group: 'Comarcas', goal: n, title: `${n} comarcas`, detail: `Cimas en ${n} comarcas distintas`, value: (s) => s.comarcas.size });
  const zones = [...new Set([...byId.values()].map((c) => c.zone).filter(Boolean))] as string[];
  for (const z of zones) defs.push({ id: `zona-${z}`, group: 'Zonas', goal: 5, title: z, detail: `5 cimas en ${z}`, value: (s) => s.zoneCount.get(z) ?? 0 });
  defs.push({ id: 'zones-all', group: 'Zonas', goal: zones.length || 1, title: 'Toda Cataluña', detail: 'Al menos una cima en cada zona', value: (s) => s.zoneCount.size });

  const s: Run = { peaks: new Set(), comarcas: new Set(), zoneCount: new Map(), maxPeakAlt: 0, count: 0, km: 0, up: 0 };
  const unlocked = new Map<string, string>();
  for (const e of ex) {
    s.count++; s.km += e.km ?? 0; s.up += e.up ?? 0;
    for (const p of e.peakIds) {
      if (s.peaks.has(p)) continue;
      s.peaks.add(p);
      const c = byId.get(p);
      if (c) {
        s.maxPeakAlt = Math.max(s.maxPeakAlt, c.altitude ?? 0);
        if (c.comarca) s.comarcas.add(c.comarca);
        if (c.zone) s.zoneCount.set(c.zone, (s.zoneCount.get(c.zone) ?? 0) + 1);
      }
    }
    for (const d of defs) if (!unlocked.has(d.id) && d.value(s) >= d.goal) unlocked.set(d.id, e.date);
  }
  return defs.map((d) => ({ id: d.id, title: d.title, detail: d.detail, group: d.group, goal: d.goal, progress: Math.min(d.value(s), d.goal), unlockedAt: unlocked.get(d.id) }));
}

interface Run { peaks: Set<string>; comarcas: Set<string>; zoneCount: Map<string, number>; maxPeakAlt: number; count: number; km: number; up: number }
