import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type L from 'leaflet';
import { useData } from '../lib/useData';
import { db } from '../lib/db';
import { statusOf, STATUS_LABEL, STATUS_STYLE, type PeakStatus } from '../lib/progress';
import { splitSegments } from '../lib/geo';
import { LeafletMap, type MapMarker } from '../components/LeafletMap';
import { Icon } from '../components/Icon';
import { Sheet, toast, PeakImage } from '../components/ui';
import { m } from '../lib/format';

const COLORS: Record<PeakStatus, { fill: string; ring?: string }> = {
  ambos: { fill: '#2E4B3B' }, marc: { fill: '#7A8B5A' }, lara: { fill: '#B5832F' }, planificada: { fill: '#3D6B8C' }, pendiente: { fill: '#FFFDF8', ring: '#6E746C' },
};
const ORDER: PeakStatus[] = ['ambos', 'marc', 'lara', 'planificada', 'pendiente'];

export default function MapPage() {
  const { catalog, states } = useData();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const tracks = useLiveQuery(() => db.tracks.toArray(), []);
  const [show, setShow] = useState<Set<PeakStatus>>(new Set(ORDER));
  const [showTracks, setShowTracks] = useState(true);
  const [zona, setZona] = useState(''); const [comarca, setComarca] = useState(''); const [altMin, setAltMin] = useState(0);
  const [filters, setFilters] = useState(false);
  const [sel, setSel] = useState<string | null>(sp.get('cima'));
  const [me, setMe] = useState<[number, number] | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const watch = useRef<number | null>(null);

  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); }, []);
  const focus = sp.get('cima') ? catalog?.byId.get(sp.get('cima')!) : undefined;
  useEffect(() => { if (focus?.lat != null && mapRef.current) mapRef.current.setView([focus.lat, focus.lon!], 13); }, [focus, mapRef.current]);

  const locate = () => {
    if (!navigator.geolocation) { toast('Este navegador no permite la ubicación'); return; }
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    let first = true;
    watch.current = navigator.geolocation.watchPosition((p) => {
      const ll: [number, number] = [p.coords.latitude, p.coords.longitude]; setMe(ll);
      if (first) { mapRef.current?.setView(ll, Math.max(12, mapRef.current.getZoom())); first = false; }
    }, (e) => toast(e.code === 1 ? 'Permiso de ubicación denegado' : 'No se ha podido obtener la ubicación'), { enableHighAccuracy: true, maximumAge: 10000 });
  };

  const markers = useMemo<MapMarker[]>(() => {
    if (!catalog) return [];
    const list = catalog.cims.filter((c) => c.lat != null && (!zona || c.zone === zona) && (!comarca || c.comarca === comarca) && (c.altitude ?? 0) >= altMin)
      .map((c) => ({ c, s: statusOf(states.get(c.id)) })).filter((x) => show.has(x.s));
    list.sort((a, b) => ORDER.indexOf(b.s) - ORDER.indexOf(a.s)); // completadas encima
    return list.map(({ c, s }) => ({ id: c.id, lat: c.lat!, lon: c.lon!, color: COLORS[s].fill, ring: COLORS[s].ring, radius: s === 'pendiente' ? 6 : 8, onClick: () => setSel(c.id) }));
  }, [catalog, states, show, zona, comarca, altMin]);

  const trackLines = useMemo(() => (showTracks ? (tracks ?? []).map((t) => ({ id: t.id, segments: splitSegments(t.points) })) : []), [tracks, showTracks]);
  const zonas = useMemo(() => [...new Set(catalog?.cims.map((c) => c.zone).filter(Boolean) as string[])].sort(), [catalog]);
  const comarcas = useMemo(() => [...new Set(catalog?.cims.map((c) => c.comarca).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'ca')), [catalog]);
  const c = sel ? catalog?.byId.get(sel) : undefined;
  const cs = c ? statusOf(states.get(c.id)) : 'pendiente';
  const toggle = (s: PeakStatus) => { const n = new Set(show); if (n.has(s)) n.delete(s); else n.add(s); setShow(n); };

  return (
    <>
      <LeafletMap className="mapfull" markers={markers} tracks={trackLines} me={me} center={focus?.lat != null ? [focus.lat, focus.lon!] : [41.85, 1.75]} zoom={focus ? 13 : 8} onReady={(mm) => (mapRef.current = mm)} />
      <div className="map-top">
        <div className="row">
          <div className="legend" style={{ flex: 1 }}>
            {ORDER.map((s) => (
              <button key={s} onClick={() => toggle(s)} aria-pressed={show.has(s)} className="chip" style={{ height: 30, padding: '0 10px', fontSize: 11, fontWeight: 700, opacity: show.has(s) ? 1 : 0.45, boxShadow: '0 1px 4px rgba(31,42,34,.12)', border: 0 }}>
                <span className="dot" style={{ background: COLORS[s].fill, border: COLORS[s].ring ? `2px solid ${COLORS[s].ring}` : undefined }} />{s === 'ambos' ? 'Los dos' : s === 'marc' ? 'Marc' : s === 'lara' ? 'Lara' : s === 'planificada' ? 'Planificadas' : 'Pendientes'}
              </button>
            ))}
          </div>
          <button className="iconbtn" aria-label="Filtros del mapa" onClick={() => setFilters(true)} style={{ boxShadow: '0 2px 8px rgba(31,42,34,.15)' }}><Icon name="filter" size={20} /></button>
        </div>
      </div>
      <button className="iconbtn" aria-label="Mi ubicación" onClick={locate} style={{ position: 'fixed', right: 12, bottom: `calc(var(--nav-h) + var(--safe-b) + ${c ? 150 : 100}px)`, zIndex: 900, width: 48, height: 48, color: 'var(--slate)', boxShadow: '0 2px 8px rgba(31,42,34,.2)' }}><Icon name="locate" /></button>

      {c && (
        <div style={{ position: 'fixed', left: 12, right: 12, bottom: 'calc(var(--nav-h) + var(--safe-b) + 12px)', zIndex: 900, maxWidth: 520, margin: '0 auto' }}>
          <div className="card row" style={{ boxShadow: '0 6px 20px rgba(31,42,34,.18)', padding: 12 }}>
            <button onClick={() => nav(`/cumbres/${c.id}`)} className="row" style={{ flex: 1, border: 0, background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', minWidth: 0 }}>
              <div style={{ width: 64, height: 64, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}><PeakImage id={c.id} photo={c.photo} alt="" /></div>
              <div className="col" style={{ gap: 3, minWidth: 0 }}>
                <span style={{ fontWeight: 700, fontSize: 16 }}>{c.name}</span>
                <span className="tiny muted">{m(c.altitude)} · <span style={{ color: STATUS_STYLE[cs].fg === '#FFFDF8' ? 'var(--forest)' : STATUS_STYLE[cs].fg, fontWeight: 700 }}>{STATUS_LABEL[cs]}</span></span>
                <span className="tiny" style={{ fontWeight: 700, color: 'var(--clay)' }}>Ver ficha</span>
              </div>
            </button>
            <button className="iconbtn" style={{ background: 'var(--bg)' }} aria-label="Cerrar" onClick={() => setSel(null)}><Icon name="close" size={18} /></button>
          </div>
        </div>
      )}

      <Sheet open={filters} onClose={() => setFilters(false)} title="Filtros del mapa">
        <div className="col" style={{ gap: 14 }}>
          <label className="field">Zona<select className="input" value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="field">Comarca<select className="input" value={comarca} onChange={(e) => setComarca(e.target.value)}><option value="">Todas</option>{comarcas.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label className="field">Altitud mínima: {altMin} m<input type="range" min={0} max={3000} step={100} value={altMin} onChange={(e) => setAltMin(+e.target.value)} /></label>
          <label className={`check ${showTracks ? 'on' : ''}`}><input type="checkbox" checked={showTracks} onChange={(e) => setShowTracks(e.target.checked)} />Mostrar nuestros recorridos GPS</label>
          <p className="tiny muted" style={{ margin: 0 }}>Mapa topográfico © ICGC. Sin conexión solo se ven las zonas que hayáis descargado desde la ficha de cada cima (o ya vistas antes); las cimas y recorridos se ven siempre.</p>
          <button className="btn forest" onClick={() => setFilters(false)}>Ver {markers.length} cimas</button>
        </div>
      </Sheet>
    </>
  );
}
