import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData, setPeakMeta } from '../lib/useData';
import { statusOf } from '../lib/progress';
import { db, PEOPLE } from '../lib/db';
import { m, dateShort, metricList } from '../lib/format';
import { Icon } from '../components/Icon';
import { PeakImage, StatusBadge, DIFF_LABEL, Avatars, toast } from '../components/ui';
import { LeafletMap } from '../components/LeafletMap';
import { WeatherCard } from '../components/Weather';
import { OfflineZoneButton } from '../components/OfflineZone';
import { STATUS_STYLE } from '../lib/progress';

export default function PeakDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { catalog, states, meta, excursions } = useData();
  const c = catalog?.byId.get(id!);
  const visits = excursions.filter((e) => e.peakIds.includes(id!)).sort((a, b) => b.date.localeCompare(a.date));
  const ownPhoto = useLiveQuery(() => db.photos.where('peakId').equals(id!).filter((p) => p.kind === 'image').first(), [id]);
  const pm = meta.get(id!);
  const [notes, setNotes] = useState<string | null>(null);
  if (!catalog) return <div className="page muted">Cargando…</div>;
  if (!c) return <div className="page"><h1>Cima no encontrada</h1><Link to="/cumbres">Volver al catálogo</Link></div>;
  const s = states.get(c.id);
  const status = statusOf(s);

  return (
    <div className="page">
      <div className="hero">
        <PeakImage id={c.id} photo={c.photo} alt={c.name} />
        <button className="iconbtn tl" aria-label="Volver" onClick={() => (history.length > 1 ? nav(-1) : nav('/cumbres'))}><Icon name="back" size={20} /></button>
        <div className="tr">
          <button className="iconbtn" aria-label={pm?.favorite ? 'Quitar de favoritas' : 'Añadir a favoritas'} aria-pressed={!!pm?.favorite} style={{ color: 'var(--clay)' }}
            onClick={async () => { await setPeakMeta(c.id, { favorite: !pm?.favorite }); toast(pm?.favorite ? 'Quitada de favoritas' : 'Añadida a favoritas'); }}>
            <Icon name="heart" size={20} fill={!!pm?.favorite} />
          </button>
        </div>
        {c.photo && <span className="credit">Foto: FEEC</span>}
      </div>
      <div className="sheet-top">
        <div className="eyebrow">{c.comarca ?? 'Comarca sin datos'}{c.zone ? ` · ${c.zone}` : ''}</div>
        <h1 style={{ fontSize: 32 }}>{c.name}</h1>
        <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
          {status === 'pendiente' || status === 'planificada' ? <StatusBadge status={status} suffix={s?.planned && s.planned !== '9999' ? dateShort(s.planned) : undefined} /> : null}
          {PEOPLE.map((p) => s?.[p.id]
            ? <span key={p.id} className="badge" style={{ background: STATUS_STYLE[p.id].bg, color: STATUS_STYLE[p.id].fg }}>{p.name} · {dateShort(s[p.id]!)}</span>
            : (status !== 'pendiente' && status !== 'planificada') && <span key={p.id} className="badge" style={{ background: '#EDEAE2', color: '#4F554D' }}>Pendiente para {p.name}</span>)}
        </div>
      </div>

      <dl className="facts">
        <div><dt>Altitud</dt><dd style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>{m(c.altitude)}</dd></div>
        <div><dt>Municipio</dt><dd>{c.municipality ?? '—'}</dd></div>
        <div><dt>Coordenadas</dt><dd className="small">{c.lat != null ? <>{c.lat.toFixed(5)}° N<br />{c.lon!.toFixed(5)}° E</> : '—'}</dd></div>
        <div><dt>UTM 31T</dt><dd className="small">{c.utmX ?? '—'}<br />{c.utmY ?? ''}</dd></div>
        <div><dt>Zona</dt><dd>{c.zone ?? '—'}</dd></div>
        <div><dt>Dificultad (vuestra)</dt><dd>
          <select className="input" style={{ height: 36, marginTop: 2 }} value={pm?.difficulty ?? ''} aria-label="Dificultad"
            onChange={(e) => setPeakMeta(c.id, { difficulty: e.target.value ? (+e.target.value as 1 | 2 | 3) : undefined })}>
            <option value="">Sin valorar</option>{[1, 2, 3].map((d) => <option key={d} value={d}>{DIFF_LABEL[d]}</option>)}
          </select>
        </dd></div>
      </dl>
      <p className="tiny muted" style={{ margin: '8px 2px 0' }}>Datos de la ficha oficial de la <a href={c.url} target="_blank" rel="noopener">FEEC</a>. El municipio se calcula a partir de las coordenadas (OpenStreetMap).</p>

      {c.lat != null && (
        <div className="section col">
          <div style={{ position: 'relative' }}>
            <LeafletMap center={[c.lat, c.lon!]} zoom={13} style={{ height: 200 }} interactive={false}
              markers={[{ id: c.id, lat: c.lat, lon: c.lon!, color: STATUS_STYLE[status].dot === '#FFFDF8' ? '#2E4B3B' : STATUS_STYLE[status].dot, radius: 10 }]} />
            <Link to={`/mapa?cima=${c.id}`} className="btn small" style={{ position: 'absolute', right: 10, bottom: 10, zIndex: 500, background: 'var(--card)', color: 'var(--ink)' }}>Ver en el mapa</Link>
          </div>
          <OfflineZoneButton name={c.name} lat={c.lat} lon={c.lon!} />
          <div className="grid2">
            <a className="btn ghost small" href={`https://www.google.com/search?q=${encodeURIComponent(`wikiloc ${c.name}`)}`} target="_blank" rel="noopener"><Icon name="ext" size={16} />Rutas en Wikiloc</a>
            <a className="btn ghost small" href={`geo:${c.lat},${c.lon}?q=${c.lat},${c.lon}(${encodeURIComponent(c.name)})`}><Icon name="map" size={16} />Abrir en otra app</a>
          </div>
        </div>
      )}

      <div className="section"><WeatherCard cim={c} /></div>

      <section className="section">
        <h2>Notas</h2>
        <textarea className="input" placeholder="Accesos, aparcamiento, ruta que queréis hacer…" value={notes ?? pm?.notes ?? ''} onChange={(e) => setNotes(e.target.value)}
          onBlur={async () => { if (notes != null) { await setPeakMeta(c.id, { notes }); setNotes(null); } }} aria-label="Notas de la cima" />
      </section>

      <section className="section">
        <h2>Nuestras visitas</h2>
        {visits.length ? (
          <ul className="list">
            {visits.map((e) => (
              <li key={e.id}><Link to={`/excursion/${e.id}`} className="peakrow">
                <div className="info"><span className="name">{e.title}</span><span className="tiny muted">{[dateShort(e.date), ...metricList(e)].join(' · ')}</span></div>
                <Avatars who={e.participants} />
              </Link></li>
            ))}
          </ul>
        ) : <div className="card small muted">Todavía no habéis subido esta cima.</div>}
        {ownPhoto && <p className="tiny muted">Tenéis fotos de esta cima en <Link to={`/recuerdos?cima=${c.id}`}>Recuerdos</Link>.</p>}
      </section>

      <div className="grid2 section" style={{ marginBottom: 12 }}>
        <Link className="btn secondary" to={`/planes/nuevo?cima=${c.id}`}>Planificar</Link>
        <Link className="btn" to={`/registrar?cima=${c.id}`}>Registrar subida</Link>
      </div>
    </div>
  );
}
