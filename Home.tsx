import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { completedIds, totals } from '../lib/progress';
import { db, PEOPLE, todayStr } from '../lib/db';
import { Avatars, Landscape, PeakImage, Ring, seedOf } from '../components/ui';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Media';
import { blobUrl } from '../lib/media';
import { dateShort, m, n0, parseDate, metricList } from '../lib/format';

export default function Home() {
  const { catalog, catalogError, excursions, plans, states, ready } = useData();
  const recent = useLiveQuery(() => db.photos.orderBy('takenAt').reverse().limit(6).toArray(), []);
  const last = [...excursions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const cover = useLiveQuery(() => (last?.coverPhotoId ? db.photos.get(last.coverPhotoId) : undefined), [last?.coverPhotoId]);
  const next = plans.filter((p) => !p.done && (!p.date || p.date >= todayStr())).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))[0];

  if (catalogError) return <div className="page"><h1>Nuestro reto</h1><div className="notice" style={{ marginTop: 16 }}>{catalogError} Revisa que la publicación en GitHub haya importado el catálogo (ver instrucciones).</div></div>;
  if (!ready || !catalog) return <div className="page"><h1>Nuestro reto</h1><p className="muted">Cargando…</p></div>;

  const joint = completedIds(states).length;
  const both = completedIds(states, 'ambos').length;
  const t = totals(excursions, catalog.byId, []);
  const lastPeak = last ? catalog.byId.get(last.peakIds[0]) : undefined;

  return (
    <div className="page">
      <header className="row between" style={{ marginBottom: 12 }}>
        <div><div className="eyebrow">100 Cims · El nostre camí</div><h1>Nuestro reto</h1></div>
        <div className="row" style={{ gap: 6 }}><Avatars who={['marc', 'lara']} size={36} /><Link to="/ajustes" className="iconbtn" aria-label="Copias y ajustes"><Icon name="settings" size={20} /></Link></div>
      </header>

      <section className="card flat row" style={{ gap: 20, padding: '22px 20px', borderRadius: 24 }}>
        <Ring value={joint} total={100} />
        <div className="col" style={{ gap: 8, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{joint} de 100 cimas completadas</div>
          <div className="small muted">{Math.min(100, joint)} % · {joint >= 100 ? '¡reto conseguido!' : `quedan ${100 - joint}`}</div>
          <div className="col tiny" style={{ gap: 5, color: 'var(--ink2)', fontWeight: 600 }}>
            {PEOPLE.map((p) => <div key={p.id} className="row" style={{ gap: 8 }}><span className="dot" style={{ background: p.color }} />{p.name} · {completedIds(states, p.id).length} cimas</div>)}
            <div className="row" style={{ gap: 8 }}><span className="dot" style={{ background: 'var(--forest)' }} />Los dos · {both} cimas</div>
          </div>
        </div>
      </section>

      <div className="grid2" style={{ marginTop: 12 }}>
        <div className="card stat"><div className="k">Kilómetros</div><div className="v">{n0(t.km)}</div></div>
        <div className="card stat"><div className="k">Desnivel +</div><div className="v">{n0(t.up)} m</div></div>
      </div>

      <section className="section">
        <h2>Nuestra última aventura</h2>
        {last ? (
          <Link to={`/excursion/${last.id}`} className="entry" style={{ background: 'var(--forest)', color: '#FFFDF8' }}>
            <div className="cover">
              {cover && cover.kind === 'image' ? <img src={blobUrl(cover.id, cover.blob)} alt="" /> : lastPeak ? <PeakImage id={lastPeak.id} photo={lastPeak.photo} alt={lastPeak.name} /> : <Landscape seed={seedOf(last.id)} />}
              <span className="badge" style={{ position: 'absolute', top: 14, left: 14, background: '#FFFDF8', color: 'var(--ink)' }}>{last.participants.length === 2 ? 'Los dos' : PEOPLE.find((p) => p.id === last.participants[0])?.name} · {dateShort(last.date)}</span>
            </div>
            <div className="body">
              <span style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 600 }}>{last.title}</span>
              <span className="small" style={{ color: '#D4DDD2' }}>{last.peakIds.length > 1 || last.title !== lastPeak?.name ? last.peakIds.map((id) => catalog.byId.get(id)?.name).filter(Boolean).join(' · ') : lastPeak?.comarca}{lastPeak?.altitude ? ` · ${m(lastPeak.altitude)}` : ''}</span>
              {metricList(last).length > 0 && <div className="metrics" style={{ color: '#FFFDF8' }}>{metricList(last).map((x) => <span key={x}>{x}</span>)}</div>}
            </div>
          </Link>
        ) : (
          <div className="card empty"><h3>Aún no hay excursiones</h3><p className="small">Registrad vuestra primera cima con el botón +.</p><Link className="btn" to="/registrar">Registrar excursión</Link></div>
        )}
      </section>

      <section className="section">
        <div className="row between" style={{ marginBottom: 12 }}><h2>Próxima excursión</h2><Link to="/planes" className="linkbtn">Planificar</Link></div>
        {next ? (
          <Link to={`/planes/${next.id}`} className="card row" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 14 }}>
            <div style={{ width: 56, height: 62, borderRadius: 14, background: '#E6ECE4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {next.date ? <><span className="tiny" style={{ fontWeight: 700, color: 'var(--slate)', textTransform: 'uppercase' }}>{parseDate(next.date).toLocaleDateString('es-ES', { month: 'short' })}</span><span style={{ fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 600, lineHeight: 1 }}>{parseDate(next.date).getDate()}</span></> : <Icon name="calendar" />}
            </div>
            <div className="col" style={{ gap: 3, minWidth: 0 }}>
              <span style={{ fontWeight: 700 }}>{next.title}</span>
              <span className="small muted">{next.peakIds.length} {next.peakIds.length === 1 ? 'cima' : 'cimas'}{next.trackId ? ' · GPX guardado' : ''}</span>
            </div>
          </Link>
        ) : <div className="card small muted">No hay ninguna excursión planificada.</div>}
      </section>

      <section className="section">
        <div className="row between" style={{ marginBottom: 12 }}><h2>Recuerdos recientes</h2><Link to="/recuerdos" className="linkbtn">Ver todos</Link></div>
        {recent && recent.length ? (
          <div className="photo-grid">{recent.map((p) => <Link key={p.id} to={`/excursion/${p.excursionId}`} className="ph" aria-label="Ver excursión"><Thumb p={p} /></Link>)}</div>
        ) : <div className="card small muted">Las fotos que añadáis a vuestras excursiones aparecerán aquí.</div>}
      </section>

      <div className="grid2 section">
        {([['/estadisticas', 'chart', 'Estadísticas', '#E6ECE4'], ['/planes', 'calendar', 'Próximas aventuras', '#EFE4D6'], ['/logros', 'trophy', 'Logros', '#EFE4D6'], ['/recuerdos', 'photo', 'Recuerdos', '#E6ECE4']] as const).map(([to, ic, label, bg]) => (
          <Link key={to} to={to} className="card row" style={{ background: bg, textDecoration: 'none', color: 'var(--ink)', fontWeight: 700, minHeight: 56 }}><Icon name={ic} size={20} />{label}</Link>
        ))}
      </div>
      <p className="tiny muted" style={{ textAlign: 'center', margin: '24px 0 8px' }}>Catálogo FEEC: {catalog.count} cimas · {excursions.length} excursiones guardadas en este móvil</p>
    </div>
  );
}
