import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { useData } from '../lib/useData';
import { PhotoGrid, Lightbox } from '../components/Media';
import { Empty } from '../components/ui';
import { monthTitle } from '../lib/format';

export default function Memories() {
  const { catalog, excursions } = useData();
  const [sp, setSp] = useSearchParams();
  const cima = sp.get('cima') ?? '';
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const all = useLiveQuery(() => db.photos.orderBy('takenAt').toArray(), []);
  const [open, setOpen] = useState<number | null>(null);
  const exById = useMemo(() => new Map(excursions.map((e) => [e.id, e])), [excursions]);
  // Fecha de la foto = fecha de su excursión (más fiable que la del archivo)
  const dated = useMemo(() => (all ?? []).map((p) => ({ p, d: exById.get(p.excursionId)?.date ?? p.takenAt.slice(0, 10) })), [all, exById]);
  const peaksWithPhotos = useMemo(() => {
    const ids = new Set<string>();
    for (const { p } of dated) { if (p.peakId) ids.add(p.peakId); else exById.get(p.excursionId)?.peakIds.forEach((x) => ids.add(x)); }
    return [...ids].map((i) => catalog?.byId.get(i)).filter(Boolean).sort((a, b) => a!.name.localeCompare(b!.name, 'ca'));
  }, [dated, exById, catalog]);
  const list = dated
    .filter(({ p }) => !cima || p.peakId === cima || (!p.peakId && exById.get(p.excursionId)?.peakIds.includes(cima)))
    .sort((a, b) => (order === 'desc' ? -1 : 1) * (a.d.localeCompare(b.d) || a.p.takenAt.localeCompare(b.p.takenAt)));
  const photos = list.map((x) => x.p);
  const groups: { title: string; start: number; items: typeof photos }[] = [];
  list.forEach(({ p, d }, i) => { const t = monthTitle(d); if (!groups.length || groups[groups.length - 1].title !== t) groups.push({ title: t, start: i, items: [] }); groups[groups.length - 1].items.push(p); });

  return (
    <div className="page">
      <div className="eyebrow">{all?.length ?? 0} fotos y vídeos</div>
      <h1>Nuestros recuerdos</h1>
      <div className="grid2" style={{ marginTop: 14 }}>
        <label className="field">Montaña<select className="input" value={cima} onChange={(e) => { const n = new URLSearchParams(sp); if (e.target.value) n.set('cima', e.target.value); else n.delete('cima'); setSp(n, { replace: true }); }}>
          <option value="">Todas</option>{peaksWithPhotos.map((c) => <option key={c!.id} value={c!.id}>{c!.name}</option>)}
        </select></label>
        <label className="field">Orden<select className="input" value={order} onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}><option value="desc">Más recientes</option><option value="asc">Más antiguas</option></select></label>
      </div>
      {all && !all.length && <Empty title="Aún no hay recuerdos">Añadid fotos al registrar una excursión o desde su página del diario.</Empty>}
      {groups.map((g) => (
        <div key={g.title + g.start}>
          <div className="month">{g.title}</div>
          <PhotoGrid photos={g.items} onOpen={(i) => setOpen(g.start + i)} />
        </div>
      ))}
      <Lightbox photos={photos} index={open} onClose={() => setOpen(null)} />
    </div>
  );
}
