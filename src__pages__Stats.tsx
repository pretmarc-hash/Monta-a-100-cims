import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { db, PEOPLE, type PersonId } from '../lib/db';
import { completedIds, totals } from '../lib/progress';
import { dur, m, monthName, n0, n1 } from '../lib/format';
import { exportStatsCsv } from '../lib/backup';
import { Icon } from '../components/Icon';

type Who = 'juntos' | PersonId;

export default function Stats() {
  const { catalog, excursions, states } = useData();
  const photos = useLiveQuery(() => db.photos.toArray(), []) ?? [];
  const [who, setWho] = useState<Who>('juntos');
  const [metric, setMetric] = useState<'cims' | 'km' | 'up'>('cims');
  const years = useMemo(() => [...new Set(excursions.map((e) => +e.date.slice(0, 4)))].sort((a, b) => b - a), [excursions]);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  if (!catalog) return <div className="page muted">Cargando…</div>;

  const person = who === 'juntos' ? undefined : who;
  const t = totals(excursions, catalog.byId, photos, person);
  const tm = totals(excursions, catalog.byId, photos, 'marc'), tl = totals(excursions, catalog.byId, photos, 'lara');
  const peaksDone = person ? completedIds(states, person).length : completedIds(states).length;

  // Serie mensual: nuevas cimas, km o desnivel, por persona
  const monthly = (p: PersonId | undefined) => {
    const arr = Array(12).fill(0); const seen = new Set<string>();
    for (const e of [...excursions].sort((a, b) => a.date.localeCompare(b.date))) {
      if (p && !e.participants.includes(p)) continue;
      const y = +e.date.slice(0, 4), mo = +e.date.slice(5, 7) - 1;
      const fresh = e.peakIds.filter((x) => !seen.has(x)); fresh.forEach((x) => seen.add(x));
      if (y !== year) continue;
      arr[mo] += metric === 'cims' ? fresh.length : metric === 'km' ? (e.km ?? 0) : (e.up ?? 0);
    }
    return arr;
  };
  const series = who === 'juntos' ? [{ c: '#2E4B3B', v: monthly(undefined) }] : [{ c: PEOPLE.find((p) => p.id === who)!.color, v: monthly(who) }];
  const compare = PEOPLE.map((p) => ({ c: p.color, v: monthly(p.id) }));
  const max = Math.max(1, ...series[0].v, ...compare.flatMap((s) => s.v));
  const yearly = [...years].reverse().map((y) => ({ y, n: excursions.filter((e) => +e.date.slice(0, 4) === y && (!person || e.participants.includes(person))).length }));

  const rows: [string, string][] = [
    ['Cimas del reto', String(peaksDone)], ['Excursiones', String(t.excursions)], ['Kilómetros', `${n1(t.km)} km`], ['Desnivel +', m(t.up)], ['Desnivel −', m(t.down)],
    ['Horas de actividad', dur(t.minutes)], ['Altitud máxima', m(t.maxAlt || null)], ['Media por excursión', `${n1(t.avgKm)} km`], ['Comarcas visitadas', String(t.comarcas)], ['Fotografías y vídeos', String(t.photos)],
  ];

  const csv = () => exportStatsCsv([
    ['Indicador', 'Juntos', 'Marc', 'Lara'],
    ['Cimas', completedIds(states).length, completedIds(states, 'marc').length, completedIds(states, 'lara').length],
    ...(['excursions', 'km', 'up', 'down', 'minutes', 'maxAlt', 'avgKm', 'comarcas', 'photos'] as const).map((k) => {
      const all = totals(excursions, catalog.byId, photos);
      const lbl = { excursions: 'Excursiones', km: 'Km', up: 'Desnivel +', down: 'Desnivel −', minutes: 'Minutos', maxAlt: 'Altitud máx.', avgKm: 'Km medios', comarcas: 'Comarcas', photos: 'Fotos' }[k];
      const f = (x: number) => (k === 'km' || k === 'avgKm' ? n1(x) : String(Math.round(x)));
      return [lbl, f(all[k]), f(tm[k]), f(tl[k])];
    }),
  ]);

  return (
    <div className="page">
      <div className="row between"><div><div className="eyebrow">Nuestro reto en números</div><h1>Estadísticas</h1></div>
        <button className="iconbtn" aria-label="Exportar estadísticas en CSV" onClick={csv}><Icon name="download" size={20} /></button></div>
      <div className="seg three" style={{ marginTop: 14 }}>
        {(['juntos', 'marc', 'lara'] as Who[]).map((w) => <button key={w} className={who === w ? 'on' : ''} onClick={() => setWho(w)}>{w === 'juntos' ? 'Juntos' : PEOPLE.find((p) => p.id === w)!.name}</button>)}
      </div>
      {who === 'juntos' && <p className="tiny muted" style={{ margin: '8px 2px 0' }}>Juntos = todo lo que ha hecho cualquiera de los dos; cada cima cuenta una sola vez.</p>}

      <div className="grid2" style={{ marginTop: 14 }}>
        {rows.map(([k, v]) => <div key={k} className="card stat" style={{ padding: 14 }}><div className="k">{k}</div><div className="v" style={{ fontSize: 22 }}>{v}</div></div>)}
      </div>

      <section className="section card col">
        <div className="row between wrap">
          <h3>Progreso mensual</h3>
          <select className="input" style={{ width: 'auto', height: 38 }} value={year} onChange={(e) => setYear(+e.target.value)} aria-label="Año">{(years.length ? years : [year]).map((y) => <option key={y}>{y}</option>)}</select>
        </div>
        <div className="seg three">{([['cims', 'Cimas nuevas'], ['km', 'Km'], ['up', 'Desnivel']] as const).map(([k, l]) => <button key={k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{l}</button>)}</div>
        <div className="bars" role="img" aria-label={`Gráfico mensual de ${year}`}>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="b">
              <div className="col2">{(who === 'juntos' ? series : series).map((s, j) => <div key={j} className="bar" style={{ height: `${(s.v[i] / max) * 100}%`, background: s.c }} title={`${monthName(i)}: ${metric === 'km' ? n1(s.v[i]) : n0(s.v[i])}`} />)}</div>
              <span>{monthName(i)[0].toUpperCase()}</span>
            </div>
          ))}
        </div>
        <div className="tiny muted">Total {year}: {metric === 'km' ? `${n1(series[0].v.reduce((a, b) => a + b, 0))} km` : metric === 'up' ? m(series[0].v.reduce((a, b) => a + b, 0)) : `${series[0].v.reduce((a, b) => a + b, 0)} cimas nuevas`}</div>
      </section>

      {yearly.length > 0 && (
        <section className="section card col">
          <h3>Excursiones por año</h3>
          {yearly.map(({ y, n }) => (
            <div key={y} className="row" style={{ gap: 12 }}><span style={{ width: 44, fontWeight: 700 }}>{y}</span><div className="progressbar" style={{ flex: 1 }}><div style={{ width: `${(n / Math.max(...yearly.map((x) => x.n))) * 100}%` }} /></div><span className="small" style={{ width: 28, textAlign: 'right', fontWeight: 700 }}>{n}</span></div>
          ))}
        </section>
      )}

      <section className="section card col" style={{ marginBottom: 12 }}>
        <h3>Marc y Lara</h3>
        <p className="tiny muted" style={{ margin: 0 }}>Para ver lo que lleva cada uno, no para competir.</p>
        {([['Cimas', completedIds(states, 'marc').length, completedIds(states, 'lara').length, (x: number) => String(x)], ['Km', tm.km, tl.km, n1], ['Desnivel +', tm.up, tl.up, (x: number) => m(x)], ['Excursiones', tm.excursions, tl.excursions, (x: number) => String(x)]] as const).map(([k, a, b, f]) => (
          <div key={k} className="col" style={{ gap: 4 }}>
            <div className="row between small" style={{ fontWeight: 700 }}><span style={{ color: '#46552C' }}>Marc · {f(a)}</span><span className="muted">{k}</span><span style={{ color: '#7A5418' }}>{f(b)} · Lara</span></div>
            <div style={{ display: 'flex', height: 10, borderRadius: 9, overflow: 'hidden', background: 'var(--sand)' }}>
              <div style={{ width: `${a + b ? (a / (a + b)) * 100 : 50}%`, background: '#7A8B5A' }} /><div style={{ flex: 1, background: '#B5832F' }} />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
