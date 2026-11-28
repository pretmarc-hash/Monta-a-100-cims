import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { db, PEOPLE } from '../lib/db';
import { completedIds, totals } from '../lib/progress';
import { computeAchievements } from '../lib/achievements';
import { dateShort, dur, km, m, n0, n1 } from '../lib/format';
import { BackHeader } from '../components/ui';
import { Icon } from '../components/Icon';

/** Página imprimible: en Android, «Imprimir» → «Guardar como PDF». */
export default function Summary() {
  const { catalog, excursions, states } = useData();
  const photos = useLiveQuery(() => db.photos.toArray(), []) ?? [];
  if (!catalog) return <div className="page muted">Cargando…</div>;
  const t = totals(excursions, catalog.byId, photos);
  const done = completedIds(states).map((id) => catalog.byId.get(id)!).filter(Boolean).sort((a, b) => (states.get(a.id)!.marc ?? states.get(a.id)!.lara ?? '').localeCompare(states.get(b.id)!.marc ?? states.get(b.id)!.lara ?? ''));
  const ach = computeAchievements(excursions, catalog.byId).filter((a) => a.unlockedAt);
  const first = (id: string) => { const s = states.get(id)!; return [s.marc, s.lara].filter(Boolean).sort()[0]!; };
  return (
    <div className="page">
      <div className="noprint"><BackHeader title="Resumen del reto" right={<button className="btn small" onClick={() => window.print()}><Icon name="download" size={16} />PDF</button>} />
        <p className="tiny muted">Pulsa «PDF» y elige «Guardar como PDF» como impresora.</p></div>
      <div className="eyebrow">100 Cims · El nostre camí</div>
      <h1 style={{ fontSize: 34 }}>El reto de Marc y Lara</h1>
      <p className="muted" style={{ marginTop: 4 }}>Resumen a {new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <div className="grid3" style={{ marginTop: 16 }}>
        {[['Cimas', `${done.length} / 100`], ['Excursiones', String(t.excursions)], ['Kilómetros', n1(t.km)], ['Desnivel +', m(t.up)], ['Horas', dur(t.minutes)], ['Comarcas', String(t.comarcas)]].map(([k, v]) => <div key={k} className="card stat" style={{ padding: 12 }}><div className="k">{k}</div><div className="v" style={{ fontSize: 20 }}>{v}</div></div>)}
      </div>
      <div className="grid2" style={{ marginTop: 10 }}>
        {PEOPLE.map((p) => { const tp = totals(excursions, catalog.byId, photos, p.id); return <div key={p.id} className="card small"><b>{p.name}</b>: {completedIds(states, p.id).length} cimas · {n0(tp.km)} km · {n0(tp.up)} m+</div>; })}
      </div>
      <h2 className="section">Cimas conseguidas</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10, fontSize: 13 }}>
        <thead><tr style={{ textAlign: 'left', color: 'var(--muted)' }}><th style={{ padding: '6px 4px' }}>#</th><th>Cima</th><th>Alt.</th><th>Comarca</th><th>Fecha</th><th>Quién</th></tr></thead>
        <tbody>{done.map((c, i) => { const s = states.get(c.id)!; return (
          <tr key={c.id} style={{ borderTop: '1px solid var(--line)' }}><td style={{ padding: '6px 4px' }}>{i + 1}</td><td style={{ fontWeight: 700 }}>{c.name}</td><td>{c.altitude}</td><td>{c.comarca}</td><td>{dateShort(first(c.id))}</td><td>{s.marc && s.lara ? 'Los dos' : s.marc ? 'Marc' : 'Lara'}</td></tr>); })}</tbody>
      </table>
      <h2 className="section">Excursiones</h2>
      <div className="col" style={{ marginTop: 10, gap: 6 }}>
        {[...excursions].sort((a, b) => a.date.localeCompare(b.date)).map((e) => <div key={e.id} className="small" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><b>{dateShort(e.date)} · {e.title}</b> — {km(e.km)}, +{m(e.up)}, {dur(e.durationMin)}{e.description ? `. ${e.description}` : ''}</div>)}
      </div>
      {ach.length > 0 && <><h2 className="section">Logros</h2><p className="small">{ach.map((a) => `${a.title} (${dateShort(a.unlockedAt!)})`).join(' · ')}</p></>}
    </div>
  );
}
