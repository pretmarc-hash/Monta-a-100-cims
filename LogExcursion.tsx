import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useData } from '../lib/useData';
import { db, nowIso, todayStr, uid, PEOPLE, type Excursion, type PersonId, type Track } from '../lib/db';
import { parseGpx, trackStats, joinSegments, haversineKm } from '../lib/geo';
import { addMedia } from '../lib/media';
import { minutesBetween, n1, numIn, numInDec } from '../lib/format';
import { BackHeader, Stars, toast } from '../components/ui';
import { PeakPicker } from '../components/PeakPicker';
import { Icon } from '../components/Icon';

const two = (n: number) => String(n).padStart(2, '0');
const hhmm = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
const ymd = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

export default function LogExcursion() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { catalog } = useData();
  const editing = !!id;
  const [loaded, setLoaded] = useState(!editing);
  const [peakIds, setPeakIds] = useState<string[]>(sp.get('cima') ? [sp.get('cima')!] : []);
  const [who, setWho] = useState<PersonId[]>(['marc', 'lara']);
  const [date, setDate] = useState(todayStr());
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');
  const [kmS, setKm] = useState(''); const [up, setUp] = useState(''); const [down, setDown] = useState('');
  const [durS, setDur] = useState(''); const [maxAlt, setMaxAlt] = useState('');
  const [title, setTitle] = useState(''); const [desc, setDesc] = useState(''); const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [track, setTrack] = useState<Track | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [picker, setPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [planId, setPlanId] = useState<string | undefined>(sp.get('plan') ?? undefined);
  const gpxInput = useRef<HTMLInputElement>(null);
  const mediaInput = useRef<HTMLInputElement>(null);

  // Carga para edición, o datos de un plan / grabación GPS
  useEffect(() => {
    (async () => {
      if (editing) {
        const e = await db.excursions.get(id!); if (!e) { nav('/diario'); return; }
        setPeakIds(e.peakIds); setWho(e.participants); setDate(e.date); setStart(e.start ?? ''); setEnd(e.end ?? '');
        setKm(e.km != null ? n1(e.km) : ''); setUp(e.up?.toString() ?? ''); setDown(e.down?.toString() ?? '');
        setDur(e.durationMin != null ? String(e.durationMin) : ''); setMaxAlt(e.maxAlt?.toString() ?? '');
        setTitle(e.title); setDesc(e.description ?? ''); setRating(e.rating ?? 0); setPlanId(e.planId);
        if (e.trackId) setTrack((await db.tracks.get(e.trackId)) ?? null);
        setLoaded(true); return;
      }
      const planQ = sp.get('plan');
      if (planQ) { const p = await db.plans.get(planQ); if (p) { setPeakIds(p.peakIds); if (p.date) setDate(p.date); setTitle(p.title); } }
      const tr = sp.get('track');
      if (tr) { const t = await db.tracks.get(tr); if (t) applyTrack(t); }
      if (sp.get('gpx')) setTimeout(() => gpxInput.current?.click(), 300);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function applyTrack(t: Track) {
    setTrack(t);
    setKm(n1(t.km)); setUp(String(t.up)); setDown(String(t.down));
    if (t.maxAlt != null) setMaxAlt(String(t.maxAlt));
    if (t.durationMin != null) setDur(String(t.durationMin));
    const pts = t.points.filter((p) => !Number.isNaN(p[0]));
    const times = pts.map((p) => p[3]).filter((x): x is number => x != null);
    if (times.length) { setDate(ymd(times[0])); setStart(hhmm(times[0])); setEnd(hhmm(times[times.length - 1])); }
    // Sugerir cimas del catálogo por las que pasa el track (a menos de 150 m)
    if (catalog) {
      const near = catalog.cims.filter((c) => c.lat != null && pts.some((p, i) => i % 3 === 0 && haversineKm([p[0], p[1]], [c.lat!, c.lon!]) < 0.15)).map((c) => c.id);
      if (near.length) setPeakIds((cur) => [...new Set([...cur, ...near])]);
    }
  }

  const onGpx = async (f?: File) => {
    if (!f) return;
    try {
      const { name, segments } = parseGpx(await f.text());
      const st = trackStats(segments);
      const t: Track = { id: uid(), name: name ?? f.name.replace(/\.gpx$/i, ''), source: 'gpx', points: joinSegments(segments), km: st.km, up: st.up, down: st.down, maxAlt: st.maxAlt, durationMin: st.durationMin, createdAt: nowIso() };
      await db.tracks.add(t); applyTrack(t);
      if (!title) setTitle(t.name);
      toast('GPX importado: datos calculados');
    } catch (e) { toast((e as Error).message); }
  };

  const autoDur = minutesBetween(start, end);
  const peaks = useMemo(() => peakIds.map((p) => catalog?.byId.get(p)).filter(Boolean), [peakIds, catalog]);
  const defaultTitle = peaks.map((p) => p!.name).join(' + ');

  const save = async () => {
    if (!peakIds.length) { toast('Elige al menos una cima'); return; }
    if (!who.length) { toast('Marca quién ha subido'); return; }
    setSaving(true);
    const now = nowIso();
    const base: Partial<Excursion> = {
      title: title.trim() || defaultTitle, date, start: start || undefined, end: end || undefined,
      km: numInDec(kmS), up: numIn(up), down: numIn(down), durationMin: numIn(durS) ?? autoDur, maxAlt: numIn(maxAlt),
      participants: PEOPLE.map((p) => p.id).filter((p) => who.includes(p)), peakIds, description: desc.trim() || undefined, rating: rating || undefined,
      trackId: track?.id, planId, updatedAt: now,
    };
    let exId = id!;
    if (editing) await db.excursions.update(exId, base);
    else {
      exId = uid();
      await db.excursions.add({ ...(base as Excursion), id: exId, comments: comment.trim() ? [{ who: who[0], text: comment.trim(), at: now }] : [], createdAt: now });
      if (planId) await db.plans.update(planId, { done: true, excursionId: exId });
    }
    if (files.length) {
      const r = await addMedia(files, exId, peakIds.length === 1 ? peakIds[0] : undefined);
      if (r.skipped.length) toast(r.skipped.join(' · '));
    }
    if (track) await db.tracks.update(track.id, { name: base.title! });
    setSaving(false);
    toast(editing ? 'Cambios guardados' : '¡Excursión guardada!');
    nav(`/excursion/${exId}`, { replace: true });
  };

  const remove = async () => {
    if (!confirm('¿Eliminar esta excursión, sus fotos y su track? No se puede deshacer.')) return;
    const e = await db.excursions.get(id!);
    await db.transaction('rw', db.excursions, db.photos, db.tracks, db.plans, async () => {
      await db.photos.where('excursionId').equals(id!).delete();
      if (e?.trackId) await db.tracks.delete(e.trackId);
      if (e?.planId) await db.plans.update(e.planId, { done: false, excursionId: undefined });
      await db.excursions.delete(id!);
    });
    toast('Excursión eliminada'); nav('/diario', { replace: true });
  };

  if (!loaded || !catalog) return <div className="page muted">Cargando…</div>;

  return (
    <div className="page">
      <BackHeader title={editing ? 'Editar excursión' : 'Registrar excursión'} />

      <section className="col">
        <div className="stepper-title">1 · Cimas</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {peaks.map((c) => (
            <span key={c!.id} className="chip on" style={{ paddingRight: 6 }}>{c!.name}
              <button aria-label={`Quitar ${c!.name}`} onClick={() => setPeakIds(peakIds.filter((x) => x !== c!.id))} style={{ width: 26, height: 26, borderRadius: '50%', border: 0, background: 'var(--forest2)', color: '#fff', cursor: 'pointer' }}>×</button>
            </span>
          ))}
          <button className="chip" style={{ borderStyle: 'dashed' }} onClick={() => setPicker(true)}>+ Añadir cima</button>
        </div>
        {peakIds.length > 1 && <div className="tiny muted">Una sola excursión vinculada a {peakIds.length} cimas: cada una cuenta para el reto sin duplicar la salida.</div>}
      </section>

      <section className="col section">
        <div className="stepper-title">2 · Quién ha subido</div>
        <div className="grid2">
          {PEOPLE.map((p) => (
            <label key={p.id} className={`check ${who.includes(p.id) ? 'on' : ''}`}>
              <input type="checkbox" checked={who.includes(p.id)} onChange={(e) => setWho(e.target.checked ? [...who, p.id] : who.filter((x) => x !== p.id))} />{p.name}
            </label>
          ))}
        </div>
      </section>

      <section className="col section">
        <div className="stepper-title">3 · Cuándo</div>
        <label className="field">Fecha<input className="input" type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} /></label>
        <div className="grid2">
          <label className="field">Hora de inicio<input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="field">Hora de fin<input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
      </section>

      <section className="col section">
        <div className="row between"><div className="stepper-title">4 · Datos de la ruta</div>
          <button className="linkbtn" onClick={() => gpxInput.current?.click()}><Icon name="upload" size={16} />&nbsp;Importar GPX</button>
          <input ref={gpxInput} type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml" hidden onChange={(e) => onGpx(e.target.files?.[0])} />
        </div>
        {track && <div className="notice ok small row between"><span>Track: {track.name} ({track.source === 'gps' ? 'grabado con GPS' : 'GPX'})</span><button className="linkbtn" onClick={() => setTrack(null)}>Quitar</button></div>}
        <div className="grid2">
          <label className="field">Distancia (km)<input className="input" inputMode="decimal" value={kmS} onChange={(e) => setKm(e.target.value)} placeholder="0,0" /></label>
          <label className="field">Duración (min)<input className="input" inputMode="numeric" value={durS} onChange={(e) => setDur(e.target.value)} placeholder={autoDur ? String(autoDur) : 'p. ej. 240'} /></label>
          <label className="field">Desnivel + (m)<input className="input" inputMode="numeric" value={up} onChange={(e) => setUp(e.target.value)} /></label>
          <label className="field">Desnivel − (m)<input className="input" inputMode="numeric" value={down} onChange={(e) => setDown(e.target.value)} /></label>
          <label className="field">Altitud máx. (m)<input className="input" inputMode="numeric" value={maxAlt} onChange={(e) => setMaxAlt(e.target.value)} placeholder={peaks.length ? String(Math.max(...peaks.map((p) => p!.altitude ?? 0))) : ''} /></label>
        </div>
        {autoDur != null && !durS && <div className="tiny muted">Si dejas la duración vacía se usará {autoDur} min (de la hora de inicio a la de fin).</div>}
      </section>

      <section className="col section">
        <div className="stepper-title">5 · Recuerdos</div>
        <label className="field">Título<input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defaultTitle || 'Nombre de la excursión'} /></label>
        <div className="photo-grid">
          {files.map((f, i) => (
            <div key={i} className="ph" style={{ position: 'relative' }}>
              <FilePreview f={f} />
              <button aria-label="Quitar" onClick={() => setFiles(files.filter((_, j) => j !== i))} style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: '50%', border: 0, background: 'rgba(0,0,0,.55)', color: '#fff' }}>×</button>
            </div>
          ))}
          <button className="ph" onClick={() => mediaInput.current?.click()} aria-label="Añadir fotos o vídeos" style={{ border: '1.5px dashed #8A8F86', background: 'var(--card)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 4, color: 'var(--ink2)' }}>
            <Icon name="plus" /><span className="tiny" style={{ fontWeight: 700 }}>Fotos / vídeos</span>
          </button>
        </div>
        <input ref={mediaInput} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [])]); e.target.value = ''; }} />
        {editing && <div className="tiny muted">Las fotos ya guardadas se gestionan desde la excursión.</div>}
        <label className="field">¿Cómo fue el día?<textarea className="input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descripción de la excursión" /></label>
        {!editing && <label className="field">Comentario personal<input className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Lo que no queréis olvidar" /></label>}
        <div className="row between"><span style={{ fontWeight: 700, fontSize: 14 }}>Valoración</span><Stars value={rating} onChange={setRating} /></div>
      </section>

      <div className="col section" style={{ marginBottom: 20 }}>
        <button className="btn block" onClick={save} disabled={saving}>{saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar excursión'}</button>
        <div className="tiny muted" style={{ textAlign: 'center' }}>Todo se guarda en este móvil, también sin conexión.</div>
        {editing && <button className="btn danger block" onClick={remove}><Icon name="trash" size={18} />Eliminar excursión</button>}
      </div>

      <PeakPicker open={picker} onClose={() => setPicker(false)} cims={catalog.cims} selected={peakIds} onChange={setPeakIds} />
    </div>
  );
}

function FilePreview({ f }: { f: File }) {
  const url = useMemo(() => URL.createObjectURL(f), [f]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return f.type.startsWith('image/') ? <img src={url} alt="" /> : <video src={url} muted preload="metadata" />;
}
