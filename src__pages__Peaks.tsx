import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useData } from '../lib/useData';
import { statusOf, type PeakStatus } from '../lib/progress';
import { haversineKm, getPosition } from '../lib/geo';
import { m, n1 } from '../lib/format';
import { Icon } from '../components/Icon';
import { DIFF_LABEL, PeakImage, Sheet, StatusBadge, toast } from '../components/ui';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
type Sort = 'nombre' | 'altitud-desc' | 'altitud-asc' | 'cercania' | 'dificultad';
const SORTS: [Sort, string][] = [['nombre', 'Nombre'], ['cercania', 'Cercanía'], ['altitud-desc', 'Altitud ↓'], ['altitud-asc', 'Altitud ↑'], ['dificultad', 'Dificultad']];
const STATUS_FILTERS: [string, string][] = [['todas', 'Todas'], ['pendiente', 'Pendientes'], ['planificada', 'Planificadas'], ['hechas', 'Completadas'], ['marc', 'De Marc'], ['lara', 'De Lara'], ['ambos', 'De los dos'], ['fav', 'Favoritas']];

let lastPos: [number, number] | null = null;

export default function Peaks() {
  const { catalog, catalogError, states, meta } = useData();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '', st = sp.get('estado') ?? 'todas', sort = (sp.get('orden') ?? 'nombre') as Sort;
  const comarca = sp.get('comarca') ?? '', zona = sp.get('zona') ?? '', dif = sp.get('dif') ?? '';
  const altMin = +(sp.get('min') ?? 0), altMax = +(sp.get('max') ?? 0);
  const set = (k: string, v: string) => setSp((prev) => { const n = new URLSearchParams(prev); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const [pos, setPos] = useState<[number, number] | null>(lastPos);
  const [filters, setFilters] = useState(false);
  const [locating, setLocating] = useState(false);

  const locate = async () => {
    setLocating(true);
    try { const p = await getPosition(); lastPos = [p.coords.latitude, p.coords.longitude]; setPos(lastPos); set('orden', 'cercania'); }
    catch (e) { toast((e as Error).message); }
    setLocating(false);
  };

  const comarcas = useMemo(() => [...new Set(catalog?.cims.map((c) => c.comarca).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'ca')), [catalog]);
  const zonas = useMemo(() => [...new Set(catalog?.cims.map((c) => c.zone).filter(Boolean) as string[])].sort(), [catalog]);

  const list = useMemo(() => {
    if (!catalog) return [];
    const f = fold(q.trim());
    let r = catalog.cims.map((c) => ({ c, s: statusOf(states.get(c.id)) as PeakStatus, d: pos && c.lat != null ? haversineKm(pos, [c.lat, c.lon!]) : null, dif: meta.get(c.id)?.difficulty }));
    if (f) r = r.filter(({ c }) => fold(`${c.name} ${c.comarca ?? ''} ${c.municipality ?? ''} ${c.zone ?? ''}`).includes(f));
    if (st === 'hechas') r = r.filter((x) => ['marc', 'lara', 'ambos'].includes(x.s));
    else if (st === 'marc') r = r.filter((x) => states.get(x.c.id)?.marc);
    else if (st === 'lara') r = r.filter((x) => states.get(x.c.id)?.lara);
    else if (st === 'fav') r = r.filter((x) => meta.get(x.c.id)?.favorite);
    else if (st === 'planificada') r = r.filter((x) => states.get(x.c.id)?.planned);
    else if (st !== 'todas') r = r.filter((x) => x.s === st);
    if (comarca) r = r.filter((x) => x.c.comarca === comarca);
    if (zona) r = r.filter((x) => x.c.zone === zona);
    if (dif) r = r.filter((x) => String(x.dif ?? '') === dif);
    if (altMin) r = r.filter((x) => (x.c.altitude ?? 0) >= altMin);
    if (altMax) r = r.filter((x) => (x.c.altitude ?? 0) <= altMax);
    const byName = (a: typeof r[0], b: typeof r[0]) => a.c.name.localeCompare(b.c.name, 'ca');
    r.sort(sort === 'altitud-desc' ? (a, b) => (b.c.altitude ?? 0) - (a.c.altitude ?? 0)
      : sort === 'altitud-asc' ? (a, b) => (a.c.altitude ?? 0) - (b.c.altitude ?? 0)
      : sort === 'cercania' && pos ? (a, b) => (a.d ?? 1e9) - (b.d ?? 1e9)
      : sort === 'dificultad' ? (a, b) => (a.dif ?? 9) - (b.dif ?? 9) || byName(a, b) : byName);
    return r;
  }, [catalog, q, st, comarca, zona, dif, altMin, altMax, sort, pos, states, meta]);

  const [limit, setLimit] = useState(60);
  if (catalogError) return <div className="page"><h1>Cumbres</h1><div className="notice" style={{ marginTop: 16 }}>{catalogError}</div></div>;
  const active = [comarca, zona, dif, altMin ? 1 : '', altMax ? 1 : ''].filter(Boolean).length;

  return (
    <div className="page">
      <div className="eyebrow">Catálogo oficial FEEC</div>
      <h1>Cumbres</h1>
      <p className="small muted" style={{ margin: '2px 0 14px' }}>{catalog?.count ?? '…'} candidatas · elegid vuestras 100</p>
      <label className="search"><Icon name="search" size={18} /><input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Nombre, comarca o municipio" aria-label="Buscar cima" /></label>
      <div className="chips" style={{ marginTop: 12 }}>
        {STATUS_FILTERS.map(([k, l]) => <button key={k} className={`chip ${st === k ? 'on' : ''}`} onClick={() => set('estado', k === 'todas' ? '' : k)}>{l}</button>)}
      </div>
      <div className="row between" style={{ margin: '10px 0' }}>
        <button className="chip" onClick={() => setFilters(true)}><Icon name="filter" size={14} />Filtros y orden{active ? ` · ${active}` : ''}</button>
        <button className="linkbtn" onClick={locate} disabled={locating}><Icon name="locate" size={16} />&nbsp;{locating ? 'Buscando…' : pos ? 'Actualizar ubicación' : 'Más cercanas'}</button>
      </div>
      <div className="tiny muted" style={{ fontWeight: 600, marginBottom: 8 }}>{list.length} cimas · ordenadas por {SORTS.find((s) => s[0] === sort)?.[1].toLowerCase()}{sort === 'cercania' && !pos ? ' (activa la ubicación)' : ''}</div>
      <ul className="list">
        {list.slice(0, limit).map(({ c, s, d, dif: df }) => (
          <li key={c.id}>
            <Link to={`/cumbres/${c.id}`} className="peakrow">
              <div className="thumb"><PeakImage id={c.id} photo={c.photo} alt="" /></div>
              <div className="info">
                <span className="name">{meta.get(c.id)?.favorite && <span style={{ color: 'var(--clay)' }}>♥ </span>}{c.name}</span>
                <span className="tiny muted">{c.comarca ?? '—'} · {m(c.altitude)}{df ? ` · ${DIFF_LABEL[df]}` : ''}</span>
                <span className="row" style={{ gap: 8 }}><StatusBadge status={s} />{d != null && <span className="dist">{d < 10 ? n1(d) : Math.round(d)} km</span>}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {list.length > limit && <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setLimit(limit + 100)}>Ver más ({list.length - limit})</button>}
      {!list.length && <div className="empty"><h3>Ninguna cima con estos filtros</h3></div>}

      <Sheet open={filters} onClose={() => setFilters(false)} title="Filtros y orden">
        <div className="col" style={{ gap: 14 }}>
          <div className="field"><span className="tiny" style={{ fontWeight: 700 }}>Ordenar por</span>
            <div className="row wrap" style={{ gap: 8 }}>{SORTS.map(([k, l]) => <button key={k} className={`chip ${sort === k ? 'on' : ''}`} onClick={() => { if (k === 'cercania' && !pos) locate(); else set('orden', k); }}>{l}</button>)}</div>
            {sort === 'dificultad' && <span className="tiny muted">La FEEC no publica dificultad: se usa la que marcáis en cada ficha. Las cimas sin valorar van al final.</span>}
          </div>
          <label className="field">Zona<select className="input" value={zona} onChange={(e) => set('zona', e.target.value)}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="field">Comarca<select className="input" value={comarca} onChange={(e) => set('comarca', e.target.value)}><option value="">Todas</option>{comarcas.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="field">Dificultad (vuestra)<select className="input" value={dif} onChange={(e) => set('dif', e.target.value)}><option value="">Todas</option><option value="1">Fácil</option><option value="2">Moderada</option><option value="3">Difícil</option></select></label>
          <div className="grid2">
            <label className="field">Altitud mínima (m)<input className="input" inputMode="numeric" value={altMin || ''} onChange={(e) => set('min', e.target.value.replace(/\D/g, ''))} placeholder="0" /></label>
            <label className="field">Altitud máxima (m)<input className="input" inputMode="numeric" value={altMax || ''} onChange={(e) => set('max', e.target.value.replace(/\D/g, ''))} placeholder="3.143" /></label>
          </div>
          <div className="grid2">
            <button className="btn ghost" onClick={() => { const n = new URLSearchParams(); if (q) n.set('q', q); if (st !== 'todas') n.set('estado', st); setSp(n, { replace: true }); }}>Limpiar</button>
            <button className="btn forest" onClick={() => setFilters(false)}>Ver {list.length}</button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
