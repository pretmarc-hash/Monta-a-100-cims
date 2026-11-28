import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, nowIso, uid, type Recording, type TrackPoint } from '../lib/db';
import { haversineKm, joinSegments, trackStats } from '../lib/geo';
import { n1, n0 } from '../lib/format';
import { BackHeader, Sheet, toast } from '../components/ui';
import { LeafletMap } from '../components/LeafletMap';
import { Icon } from '../components/Icon';

type WakeLockSentinelLike = { release: () => Promise<void> };
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export default function Record() {
  const nav = useNavigate();
  const [rec, setRec] = useState<Recording | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [acc, setAcc] = useState<number | null>(null);
  const [alt, setAlt] = useState<number | null>(null);
  const [me, setMe] = useState<[number, number] | null>(null);
  const [gpsErr, setGpsErr] = useState<string | null>(null);
  const [info, setInfo] = useState(false);
  const watch = useRef<number | null>(null);
  const wake = useRef<WakeLockSentinelLike | null>(null);
  const recRef = useRef<Recording | null>(null);
  const lastSave = useRef(0);

  const persist = async (r: Recording, force = false) => {
    recRef.current = r; setRec({ ...r });
    if (force || Date.now() - lastSave.current > 5000) { lastSave.current = Date.now(); await db.recording.put(r); }
  };

  const startWatch = () => {
    if (!navigator.geolocation) { setGpsErr('Este navegador no permite la ubicación.'); return; }
    if (watch.current != null) return;
    watch.current = navigator.geolocation.watchPosition((p) => {
      setGpsErr(null); setAcc(p.coords.accuracy); setAlt(p.coords.altitude ?? null); setMe([p.coords.latitude, p.coords.longitude]);
      const r = recRef.current; if (!r || r.state !== 'recording') return;
      if (p.coords.accuracy > 40) return; // descarta lecturas imprecisas
      const seg = r.segments[r.segments.length - 1];
      const pt: TrackPoint = [p.coords.latitude, p.coords.longitude, p.coords.altitude ?? null, p.timestamp];
      const last = seg[seg.length - 1];
      if (last && haversineKm([last[0], last[1]], [pt[0], pt[1]]) < 0.005) return; // < 5 m
      seg.push(pt); persist(r);
    }, (e) => setGpsErr(e.code === 1 ? 'Permiso de ubicación denegado. Actívalo para este sitio en los ajustes de Chrome.' : 'Buscando señal GPS…'),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  };
  const stopWatch = () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); watch.current = null; };
  const lockScreen = async () => {
    try { const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock; if (wl) wake.current = await wl.request('screen'); } catch { /* no disponible */ }
  };

  useEffect(() => {
    db.recording.get('current').then((r) => { if (r) { recRef.current = r; setRec(r); } setLoaded(true); startWatch(); if (r) lockScreen(); });
    const t = setInterval(() => setNow(Date.now()), 1000);
    const vis = () => { if (document.visibilityState === 'visible' && recRef.current) lockScreen(); else if (recRef.current) db.recording.put(recRef.current); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); stopWatch(); wake.current?.release().catch(() => {}); document.removeEventListener('visibilitychange', vis); if (recRef.current) db.recording.put(recRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => { await persist({ id: 'current', startedAt: Date.now(), state: 'recording', segments: [[]], pausedMs: 0 }, true); lockScreen(); startWatch(); };
  const pause = async () => { const r = recRef.current!; await persist({ ...r, state: 'paused', pauseStartedAt: Date.now() }, true); };
  const resume = async () => { const r = recRef.current!; await persist({ ...r, state: 'recording', pausedMs: r.pausedMs + (Date.now() - (r.pauseStartedAt ?? Date.now())), pauseStartedAt: undefined, segments: [...r.segments, []] }, true); };
  const finish = async () => {
    const r = recRef.current!; const segs = r.segments.filter((s) => s.length > 1);
    if (!segs.length) { if (confirm('No se ha registrado ningún punto. ¿Descartar la grabación?')) { await db.recording.delete('current'); recRef.current = null; setRec(null); } return; }
    const st = trackStats(segs);
    const id = uid();
    await db.tracks.add({ id, name: `Recorrido ${new Date(r.startedAt).toLocaleDateString('es-ES')}`, source: 'gps', points: joinSegments(segs), km: st.km, up: st.up, down: st.down, maxAlt: st.maxAlt,
      durationMin: Math.round(((r.state === 'paused' ? (r.pauseStartedAt ?? Date.now()) : Date.now()) - r.startedAt - r.pausedMs) / 60000), createdAt: nowIso() });
    await db.recording.delete('current'); recRef.current = null; stopWatch();
    toast('Recorrido guardado. Completa los datos de la excursión.');
    nav(`/registrar?track=${id}`, { replace: true });
  };
  const discard = async () => { if (confirm('¿Descartar la grabación? Se perderá el recorrido.')) { await db.recording.delete('current'); recRef.current = null; setRec(null); } };

  const segs = rec?.segments ?? [];
  const st = trackStats(segs);
  const elapsed = rec ? (rec.state === 'paused' ? (rec.pauseStartedAt ?? now) : now) - rec.startedAt - rec.pausedMs : 0;
  const movingH = elapsed / 3600000;

  return (
    <div className="page">
      <BackHeader title="Grabar recorrido" right={<button className="iconbtn" aria-label="Limitaciones del GPS" onClick={() => setInfo(true)}><span style={{ fontWeight: 800 }}>i</span></button>} />
      {gpsErr && <div className="notice small" style={{ marginBottom: 10 }}>{gpsErr}</div>}
      <div className="card col" style={{ gap: 6 }}>
        <div className="bigtime" aria-live="polite">{fmt(elapsed)}</div>
        <div className="tiny muted" style={{ textAlign: 'center', fontWeight: 600 }}>{!rec ? 'Listo para empezar' : rec.state === 'paused' ? 'En pausa' : 'Grabando'}{acc != null ? ` · precisión GPS ${Math.round(acc)} m` : ''}</div>
        <div className="grid2" style={{ marginTop: 10 }}>
          <div className="stat"><div className="k">Distancia</div><div className="v">{n1(st.km)} km</div></div>
          <div className="stat"><div className="k">Velocidad media</div><div className="v">{movingH > 0.01 ? n1(st.km / movingH) : '0,0'} km/h</div></div>
          <div className="stat"><div className="k">Desnivel +</div><div className="v">{n0(st.up)} m</div></div>
          <div className="stat"><div className="k">Altitud actual (aprox.)</div><div className="v">{alt != null ? `${n0(alt)} m` : '—'}</div></div>
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <LeafletMap style={{ height: 260 }} center={me ?? [41.85, 1.75]} zoom={me ? 15 : 8} me={me} tracks={segs.some((s) => s.length > 1) ? [{ id: 'rec', segments: segs }] : []} />
      </div>
      {loaded && (
        <div className="col" style={{ marginTop: 14, marginBottom: 16 }}>
          {!rec && <button className="btn block forest" style={{ height: 60, fontSize: 17 }} onClick={start}><Icon name="play" fill size={20} />Iniciar actividad</button>}
          {rec?.state === 'recording' && <button className="btn block ghost" style={{ height: 60 }} onClick={pause}><Icon name="pause" fill size={20} />Pausar</button>}
          {rec?.state === 'paused' && <button className="btn block forest" style={{ height: 60 }} onClick={resume}><Icon name="play" fill size={20} />Reanudar</button>}
          {rec && <button className="btn block" style={{ height: 56 }} onClick={finish}><Icon name="stop" fill size={18} />Finalizar y guardar</button>}
          {rec && <button className="btn block danger" onClick={discard}>Descartar</button>}
          <p className="tiny muted" style={{ margin: 0, textAlign: 'center' }}>Mantén esta pantalla abierta: la app evita que se apague mientras graba. El GPS funciona sin cobertura.</p>
        </div>
      )}
      <Sheet open={info} onClose={() => setInfo(false)} title="Cómo graba el GPS">
        <div className="col small" style={{ gap: 10 }}>
          <p style={{ margin: 0 }}><b>Funciona sin internet.</b> El GPS del móvil no necesita cobertura. El recorrido se va guardando en el móvil cada pocos segundos, así que si la app se cierra no se pierde lo grabado.</p>
          <p style={{ margin: 0 }}><b>Limitación importante:</b> esta es una app web instalada. Chrome en Android deja de recibir la ubicación cuando la pantalla se apaga o cambias a otra app. Mientras grabas, la app mantiene la pantalla encendida; si la bloqueas, el tramo hasta que vuelvas a abrirla quedará como una línea recta.</p>
          <p style={{ margin: 0 }}><b>Consejos:</b> baja el brillo, activa el ahorro de batería en lo demás y lleva batería externa. Para rutas largas, lo más fiable es grabar con el reloj o Wikiloc e importar el GPX al registrar la excursión.</p>
          <p style={{ margin: 0 }}>La altitud del GPS es aproximada (± 10–30 m); el desnivel ignora variaciones menores de 3 m para no sumar ruido.</p>
        </div>
      </Sheet>
    </div>
  );
}
