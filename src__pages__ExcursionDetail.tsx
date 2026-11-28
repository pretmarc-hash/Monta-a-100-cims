import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData } from '../lib/useData';
import { db, nowIso, PEOPLE, type PersonId } from '../lib/db';
import { addMedia, download } from '../lib/media';
import { splitSegments, toGpx } from '../lib/geo';
import { dateLong, dur, km, m } from '../lib/format';
import { Avatars, BackHeader, Stars, toast } from '../components/ui';
import { Icon } from '../components/Icon';
import { PhotoGrid, Lightbox } from '../components/Media';
import { LeafletMap } from '../components/LeafletMap';

export default function ExcursionDetail() {
  const { id } = useParams();
  const { catalog } = useData();
  const e = useLiveQuery(() => db.excursions.get(id!).then((x) => x ?? null), [id]);
  const photos = useLiveQuery(() => db.photos.where('excursionId').equals(id!).sortBy('takenAt'), [id]) ?? [];
  const track = useLiveQuery(() => (e?.trackId ? db.tracks.get(e.trackId) : undefined), [e?.trackId]);
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState(''); const [who, setWho] = useState<PersonId>('marc');
  const input = useRef<HTMLInputElement>(null);
  if (e === undefined || !catalog) return <div className="page muted">Cargando…</div>;
  if (!e) return <div className="page"><h1>Excursión no encontrada</h1><Link to="/diario">Volver al diario</Link></div>;
  const peaks = e.peakIds.map((p) => catalog.byId.get(p)).filter(Boolean);
  const segments = track ? splitSegments(track.points) : [];

  const add = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true);
    const r = await addMedia(files, e.id, e.peakIds.length === 1 ? e.peakIds[0] : undefined);
    setBusy(false); toast(r.skipped.length ? `${r.added} añadidas · ${r.skipped.join(' · ')}` : `${r.added} ${r.added === 1 ? 'recuerdo añadido' : 'recuerdos añadidos'}`);
  };
  const addComment = async () => {
    if (!text.trim()) return;
    await db.excursions.update(e.id, { comments: [...e.comments, { who, text: text.trim(), at: nowIso() }], updatedAt: nowIso() }); setText('');
  };

  return (
    <div className="page">
      <BackHeader title={e.title} eyebrow={dateLong(e.date)} right={<Link to={`/excursion/${e.id}/editar`} className="iconbtn" aria-label="Editar excursión"><Icon name="edit" size={20} /></Link>} />
      <div className="row between" style={{ marginBottom: 14 }}>
        <div className="row" style={{ gap: 8 }}><Avatars who={e.participants} /><span className="small" style={{ fontWeight: 600 }}>{e.participants.map((p) => PEOPLE.find((x) => x.id === p)!.name).join(' y ')}</span></div>
        {e.rating ? <Stars value={e.rating} size={18} /> : null}
      </div>

      {photos.length > 0 && <PhotoGrid photos={photos} onOpen={setOpen} />}
      <button className="btn ghost block" style={{ marginTop: 10 }} onClick={() => input.current?.click()} disabled={busy}><Icon name="photo" size={18} />{busy ? 'Guardando…' : 'Añadir fotos o vídeos'}</button>
      <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(ev) => { add(ev.target.files); ev.target.value = ''; }} />

      <div className="grid3 section" style={{ marginTop: 18 }}>
        {[['Distancia', km(e.km)], ['Desnivel +', m(e.up)], ['Desnivel −', m(e.down)], ['Duración', dur(e.durationMin)], ['Altitud máx.', m(e.maxAlt ?? Math.max(...peaks.map((p) => p!.altitude ?? 0)))], ['Horario', e.start ? `${e.start}${e.end ? `–${e.end}` : ''}` : '—']].map(([k, v]) => (
          <div key={k} className="card stat" style={{ padding: 12 }}><div className="k">{k}</div><div style={{ fontWeight: 700, fontSize: 16 }}>{v}</div></div>
        ))}
      </div>

      {e.description && <section className="section"><h2>El día</h2><p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{e.description}</p></section>}

      <section className="section">
        <h2>{peaks.length === 1 ? 'Cima alcanzada' : `${peaks.length} cimas alcanzadas`}</h2>
        <ul className="list">{peaks.map((c) => <li key={c!.id}><Link to={`/cumbres/${c!.id}`} className="peakrow"><div className="info"><span className="name">{c!.name}</span><span className="tiny muted">{c!.comarca} · {m(c!.altitude)}</span></div><Icon name="chev" size={18} /></Link></li>)}</ul>
      </section>

      {(segments.length > 0 || peaks.some((p) => p!.lat != null)) && (
        <section className="section col">
          <h2>Mapa de la excursión</h2>
          <LeafletMap style={{ height: 260 }} fit={segments.length ? 'tracks' : 'markers'} tracks={track ? [{ id: track.id, segments }] : []}
            markers={peaks.filter((p) => p!.lat != null).map((p) => ({ id: p!.id, lat: p!.lat!, lon: p!.lon!, color: '#2E4B3B', radius: 9 }))} />
          {track && <button className="btn ghost block" onClick={() => download(`${e.title.replace(/[^\p{L}\p{N}]+/gu, '-')}.gpx`, toGpx(e.title, segments), 'application/gpx+xml')}><Icon name="download" size={18} />Exportar GPX</button>}
        </section>
      )}

      <section className="section col">
        <h2>Comentarios</h2>
        {e.comments.map((c, i) => (
          <div key={i} className="card row" style={{ alignItems: 'flex-start' }}>
            <Avatars who={[c.who]} />
            <div style={{ flex: 1 }}><div className="tiny muted" style={{ fontWeight: 700 }}>{PEOPLE.find((p) => p.id === c.who)!.name} · {new Date(c.at).toLocaleDateString('es-ES')}</div><div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div></div>
            <button className="iconbtn" style={{ width: 36, height: 36, background: 'transparent' }} aria-label="Borrar comentario" onClick={() => db.excursions.update(e.id, { comments: e.comments.filter((_, j) => j !== i) })}><Icon name="trash" size={16} /></button>
          </div>
        ))}
        <div className="seg">{PEOPLE.map((p) => <button key={p.id} className={who === p.id ? 'on' : ''} onClick={() => setWho(p.id)}>{p.name}</button>)}</div>
        <div className="row"><input className="input" value={text} onChange={(ev) => setText(ev.target.value)} placeholder="Añadir un comentario" aria-label="Comentario" onKeyDown={(ev) => ev.key === 'Enter' && addComment()} /><button className="btn small forest" onClick={addComment}>Añadir</button></div>
      </section>

      <Lightbox photos={photos} index={open} onClose={() => setOpen(null)} onCover={(p) => db.excursions.update(e.id, { coverPhotoId: p.id })} />
    </div>
  );
}
