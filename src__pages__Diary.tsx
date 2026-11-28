import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { db, type Excursion } from '../lib/db';
import { blobUrl } from '../lib/media';
import { dateLong, metricList, monthTitle } from '../lib/format';
import { Avatars, Empty, PeakImage, Landscape, seedOf } from '../components/ui';

function Cover({ e }: { e: Excursion }) {
  const { catalog } = useData();
  const photos = useLiveQuery(() => db.photos.where('excursionId').equals(e.id).filter((p) => p.kind === 'image').limit(4).toArray(), [e.id]);
  const count = useLiveQuery(() => db.photos.where('excursionId').equals(e.id).count(), [e.id]) ?? 0;
  const cover = photos?.find((p) => p.id === e.coverPhotoId) ?? photos?.[0];
  const others = (photos ?? []).filter((p) => p !== cover).slice(0, 2);
  const peak = catalog?.byId.get(e.peakIds[0]);
  if (!cover) return <div className="cover" style={{ height: 150 }}>{peak ? <PeakImage id={peak.id} photo={peak.photo} alt="" /> : <Landscape seed={seedOf(e.id)} />}</div>;
  return (
    <div style={{ height: 190, display: 'grid', gridTemplateColumns: others.length ? '2fr 1fr' : '1fr', gridTemplateRows: 'repeat(2, minmax(0,1fr))', gap: 3 }}>
      <img src={blobUrl(cover.id + ':t', cover.thumb ?? cover.blob)} alt="" style={{ gridRow: 'span 2', width: '100%', height: '100%', objectFit: 'cover' }} />
      {others.map((p, i) => (
        <div key={p.id} style={{ position: 'relative', overflow: 'hidden' }}>
          <img src={blobUrl(p.id + ':t', p.thumb ?? p.blob)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          {i === others.length - 1 && count > 3 && <span style={{ position: 'absolute', inset: 0, background: 'rgba(31,42,34,.45)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>+{count - 3}</span>}
        </div>
      ))}
    </div>
  );
}

export default function Diary() {
  const { excursions, catalog, ready } = useData();
  const sorted = [...excursions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const first = sorted[sorted.length - 1];
  let lastMonth = '';
  return (
    <div className="page">
      <div className="eyebrow">{sorted.length} {sorted.length === 1 ? 'excursión' : 'excursiones'}{first ? ` · desde ${monthTitle(first.date).toLowerCase()}` : ''}</div>
      <h1>Nuestro diario</h1>
      {ready && !sorted.length && <Empty title="El diario está vacío" action={{ to: '/registrar', label: 'Registrar la primera excursión' }}>Cada excursión que registréis aparecerá aquí como una página de vuestro diario.</Empty>}
      <div className="col" style={{ gap: 12 }}>
        {sorted.map((e) => {
          const mt = monthTitle(e.date); const head = mt !== lastMonth; lastMonth = mt;
          return (
            <div key={e.id}>
              {head && <div className="month">{mt}</div>}
              <Link to={`/excursion/${e.id}`} className="entry">
                <Cover e={e} />
                <div className="body">
                  <div className="row between"><span className="tiny" style={{ fontWeight: 700, color: 'var(--muted)' }}>{dateLong(e.date)}</span><Avatars who={e.participants} size={26} /></div>
                  <h2 style={{ fontSize: 22 }}>{e.title}</h2>
                  {e.peakIds.length > 1 || e.title !== catalog?.byId.get(e.peakIds[0])?.name ? <span className="small muted">{e.peakIds.map((p) => catalog?.byId.get(p)?.name).filter(Boolean).join(' · ')}</span> : null}
                  {e.description && <p className="small" style={{ margin: 0, color: 'var(--ink2)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{e.description}</p>}
                  {metricList(e).length > 0 && <div className="metrics">{metricList(e).map((x) => <span key={x}>{x}</span>)}</div>}
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
