import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/useData';
import { todayStr } from '../lib/db';
import { dateLong, monthName, parseDate } from '../lib/format';
import { Icon } from '../components/Icon';
import { Empty, PeakImage } from '../components/ui';

const pad = (n: number) => String(n).padStart(2, '0');

export default function Plans() {
  const { plans, catalog, meta, states } = useData();
  const now = new Date();
  const [ym, setYm] = useState<[number, number]>([now.getFullYear(), now.getMonth()]);
  const [selDay, setSelDay] = useState<string | null>(null);
  const today = todayStr();
  const pending = plans.filter((p) => !p.done).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'));
  const done = plans.filter((p) => p.done).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const favs = catalog ? [...meta.values()].filter((x) => x.favorite).map((x) => catalog.byId.get(x.peakId)).filter(Boolean) : [];

  const [y, mo] = ym;
  const first = new Date(y, mo, 1); const offset = (first.getDay() + 6) % 7; const days = new Date(y, mo + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => { const d = i - offset + 1; return d >= 1 && d <= days ? `${y}-${pad(mo + 1)}-${pad(d)}` : null; });
  const byDay = new Map<string, typeof plans>(); for (const p of plans) if (p.date) byDay.set(p.date, [...(byDay.get(p.date) ?? []), p]);
  const shown = selDay ? plans.filter((p) => p.date === selDay) : pending;
  const move = (d: number) => { const n = new Date(y, mo + d, 1); setYm([n.getFullYear(), n.getMonth()]); setSelDay(null); };

  return (
    <div className="page">
      <div className="row between"><div><div className="eyebrow">Planificación</div><h1>Próximas aventuras</h1></div>
        <Link to="/planes/nuevo" className="iconbtn" aria-label="Nueva excursión planificada" style={{ background: 'var(--clay)', color: '#fff' }}><Icon name="plus" /></Link></div>

      <section className="card section col" style={{ marginTop: 16 }}>
        <div className="row between">
          <button className="iconbtn" style={{ background: 'var(--bg)' }} aria-label="Mes anterior" onClick={() => move(-1)}><Icon name="back" size={18} /></button>
          <h3 style={{ textTransform: 'capitalize' }}>{monthName(mo)} {y}</h3>
          <button className="iconbtn" style={{ background: 'var(--bg)' }} aria-label="Mes siguiente" onClick={() => move(1)}><Icon name="chev" size={18} /></button>
        </div>
        <div className="cal">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <div key={d} className="dow">{d}</div>)}
          {cells.map((d, i) => d ? (
            <button key={i} className={`day ${d === today ? 'today' : ''} ${d === selDay ? 'sel' : ''}`} onClick={() => setSelDay(selDay === d ? null : d)} aria-label={dateLong(d)}>
              {parseDate(d).getDate()}
              <span className="marks">{(byDay.get(d) ?? []).slice(0, 3).map((p) => <span key={p.id} className="dot" style={{ width: 6, height: 6, background: p.done ? 'var(--moss)' : 'var(--slate)' }} />)}</span>
            </button>
          ) : <div key={i} className="day out" />)}
        </div>
      </section>

      <section className="section">
        <div className="row between" style={{ marginBottom: 10 }}><h2>{selDay ? dateLong(selDay) : 'Planificadas'}</h2>{selDay && <Link className="linkbtn" to={`/planes/nuevo?fecha=${selDay}`}>Planificar este día</Link>}</div>
        {shown.length ? (
          <ul className="list">
            {shown.map((p) => (
              <li key={p.id}><Link to={`/planes/${p.id}`} className="peakrow">
                <div className="thumb" style={{ width: 56, height: 56 }}>{catalog?.byId.get(p.peakIds[0]) && <PeakImage id={p.peakIds[0]} photo={catalog.byId.get(p.peakIds[0])!.photo} alt="" />}</div>
                <div className="info"><span className="name">{p.title}</span><span className="tiny muted">{p.date ? dateLong(p.date) : 'Sin fecha'} · {p.peakIds.length} {p.peakIds.length === 1 ? 'cima' : 'cimas'}{p.trackId ? ' · GPX' : ''}</span>
                  {p.done ? <span className="badge" style={{ background: '#E9EEDD', color: '#46552C', alignSelf: 'flex-start' }}>Realizada</span> : p.date && p.date < today ? <span className="badge" style={{ background: '#EFE4D6', color: '#5B3D22', alignSelf: 'flex-start' }}>Fecha pasada</span> : null}</div>
              </Link></li>
            ))}
          </ul>
        ) : <Empty title={selDay ? 'Nada planificado este día' : 'No hay excursiones planificadas'} action={selDay ? undefined : { to: '/planes/nuevo', label: 'Planificar una excursión' }} />}
      </section>

      <section className="section">
        <h2>Favoritas pendientes</h2>
        {favs.length ? (
          <ul className="list" style={{ marginTop: 10 }}>
            {favs.filter((c) => !states.get(c!.id)?.marc && !states.get(c!.id)?.lara).map((c) => (
              <li key={c!.id} className="peakrow"><Link to={`/cumbres/${c!.id}`} className="info" style={{ textDecoration: 'none', color: 'var(--ink)' }}><span className="name">♥ {c!.name}</span><span className="tiny muted">{c!.comarca} · {c!.altitude} m</span></Link><Link to={`/planes/nuevo?cima=${c!.id}`} className="btn small secondary">Planificar</Link></li>
            ))}
          </ul>
        ) : <p className="small muted">Marca cimas con ♥ en su ficha para tenerlas aquí a mano.</p>}
      </section>

      {done.length > 0 && <p className="tiny muted" style={{ margin: '20px 0' }}>{done.length} planes ya realizados (pulsa un día del calendario para verlos).</p>}
    </div>
  );
}
