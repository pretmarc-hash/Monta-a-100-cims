import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { db, nowIso, uid, type Track } from '../lib/db';
import { parseGpx, trackStats, joinSegments, splitSegments, toGpx } from '../lib/geo';
import { download } from '../lib/media';
import { km, m, dur } from '../lib/format';
import { BackHeader, toast } from '../components/ui';
import { PeakPicker } from '../components/PeakPicker';
import { LeafletMap } from '../components/LeafletMap';
import { OfflineZoneButton } from '../components/OfflineZone';
import { WeatherCard } from '../components/Weather';
import { Icon } from '../components/Icon';

export default function PlanEdit() {
  const { id } = useParams();
  const isNew = id === 'nuevo';
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { catalog } = useData();
  const [title, setTitle] = useState(''); const [date, setDate] = useState(sp.get('fecha') ?? '');
  const [peakIds, setPeakIds] = useState<string[]>(sp.get('cima') ? [sp.get('cima')!] : []);
  const [notes, setNotes] = useState(''); const [trackId, setTrackId] = useState<string | undefined>();
  const [done, setDone] = useState(false); const [excursionId, setExcursionId] = useState<string | undefined>();
  const [picker, setPicker] = useState(false);
  const gpx = useRef<HTMLInputElement>(null);
  const track = useLiveQuery(() => (trackId ? db.tracks.get(trackId) : undefined), [trackId]) as Track | undefined;

  useEffect(() => {
    if (isNew) return;
    db.plans.get(id!).then((p) => {
      if (!p) { nav('/planes'); return; }
      setTitle(p.title); setDate(p.date ?? ''); setPeakIds(p.peakIds); setNotes(p.notes ?? ''); setTrackId(p.trackId); setDone(p.done); setExcursionId(p.excursionId);
    });
  }, [id, isNew, nav]);

  if (!catalog) return <div className="page muted">Cargando…</div>;
  const peaks = peakIds.map((p) => catalog.byId.get(p)!).filter(Boolean);
  const defTitle = peaks.map((p) => p.name).join(' + ');

  const save = async (): Promise<string | null> => {
    if (!peakIds.length) { toast('Elige al menos una cima'); return null; }
    const rec = { title: title.trim() || defTitle, date: date || undefined, peakIds, notes: notes.trim() || undefined, trackId, done, excursionId };
    if (isNew) { const nid = uid(); await db.plans.add({ ...rec, id: nid, createdAt: nowIso() }); return nid; }
    await db.plans.update(id!, rec); return id!;
  };
  const onGpx = async (f?: File) => {
    if (!f) return;
    try {
      const { name, segments } = parseGpx(await f.text()); const st = trackStats(segments);
      const t: Track = { id: uid(), name: name ?? f.name, source: 'gpx', points: joinSegments(segments), km: st.km, up: st.up, down: st.down, maxAlt: st.maxAlt, durationMin: st.durationMin, createdAt: nowIso() };
      await db.tracks.add(t); setTrackId(t.id); toast('Ruta GPX guardada en el plan');
    } catch (e) { toast((e as Error).message); }
  };
  const segs = track ? splitSegments(track.points) : [];

  return (
    <div className="page">
      <BackHeader title={isNew ? 'Planificar excursión' : 'Excursión planificada'} to="/planes" />
      <div className="col" style={{ gap: 14 }}>
        <div className="col"><div className="stepper-title">Cimas</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {peaks.map((c) => <Link key={c.id} to={`/cumbres/${c.id}`} className="chip on" style={{ textDecoration: 'none' }}>{c.name}</Link>)}
            <button className="chip" style={{ borderStyle: 'dashed' }} onClick={() => setPicker(true)}>{peaks.length ? 'Cambiar' : '+ Añadir cimas'}</button>
          </div></div>
        <label className="field">Nombre<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defTitle || 'Nombre de la excursión'} /></label>
        <label className="field">Fecha prevista<input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field">Notas<textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Punto de salida, material, horarios…" /></label>

        <div className="col"><div className="row between"><div className="stepper-title">Ruta GPX</div><button className="linkbtn" onClick={() => gpx.current?.click()}><Icon name="upload" size={16} />&nbsp;{track ? 'Cambiar GPX' : 'Añadir GPX'}</button></div>
          <input ref={gpx} type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" hidden onChange={(e) => onGpx(e.target.files?.[0])} />
          {track && <div className="small muted">{track.name} · {km(track.km)} · +{m(track.up)}{track.durationMin ? ` · ${dur(track.durationMin)}` : ''}</div>}
          {(segs.length > 0 || peaks.some((p) => p.lat != null)) && <LeafletMap style={{ height: 220 }} fit={segs.length ? 'tracks' : 'markers'} tracks={track ? [{ id: track.id, segments: segs, color: '#3D6B8C' }] : []} markers={peaks.filter((p) => p.lat != null).map((p) => ({ id: p.id, lat: p.lat!, lon: p.lon!, color: '#3D6B8C', radius: 9 }))} />}
          {track && <button className="btn ghost small" onClick={() => download(`${track.name}.gpx`, toGpx(track.name, segs), 'application/gpx+xml')}><Icon name="download" size={16} />Exportar GPX</button>}
        </div>

        {peaks[0]?.lat != null && <OfflineZoneButton name={peaks[0].name} lat={peaks[0].lat} lon={peaks[0].lon!} />}
        {peaks[0] && <WeatherCard cim={peaks[0]} />}

        {excursionId ? <Link className="btn ghost block" to={`/excursion/${excursionId}`}>Ver la excursión realizada</Link> : null}
        <button className="btn forest block" onClick={async () => { if (await save()) { toast('Plan guardado'); nav('/planes'); } }}>Guardar plan</button>
        {!done && <button className="btn block" onClick={async () => { const pid = await save(); if (pid) nav(`/registrar?plan=${pid}`); }}><Icon name="check" size={18} />Marcar como realizada y registrar</button>}
        {!isNew && <button className="btn danger block" style={{ marginBottom: 16 }} onClick={async () => { if (confirm('¿Eliminar este plan?')) { await db.plans.delete(id!); nav('/planes'); } }}><Icon name="trash" size={18} />Eliminar plan</button>}
      </div>
      <PeakPicker open={picker} onClose={() => setPicker(false)} cims={catalog.cims} selected={peakIds} onChange={setPeakIds} />
    </div>
  );
}
