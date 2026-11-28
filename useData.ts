import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db, type Excursion, type PeakMeta, type Plan } from './db';
import { peakStates } from './progress';
import { useCatalog } from './catalog';

const EMPTY: never[] = [];

export function useData() {
  const { catalog, error } = useCatalog();
  const excursions = useLiveQuery(() => db.excursions.toArray(), []) as Excursion[] | undefined;
  const plans = useLiveQuery(() => db.plans.toArray(), []) as Plan[] | undefined;
  const metaArr = useLiveQuery(() => db.peakMeta.toArray(), []) as PeakMeta[] | undefined;
  const photoCount = useLiveQuery(() => db.photos.count(), []);
  const states = useMemo(() => peakStates(excursions ?? EMPTY, plans ?? EMPTY), [excursions, plans]);
  const meta = useMemo(() => new Map((metaArr ?? EMPTY).map((m) => [m.peakId, m])), [metaArr]);
  const ready = !!catalog && !!excursions && !!plans && !!metaArr;
  return { catalog, catalogError: error, excursions: excursions ?? EMPTY, plans: plans ?? EMPTY, meta, states, photoCount: photoCount ?? 0, ready };
}

export async function setPeakMeta(peakId: string, patch: Partial<PeakMeta>) {
  const cur = (await db.peakMeta.get(peakId)) ?? { peakId };
  await db.peakMeta.put({ ...cur, ...patch });
}
