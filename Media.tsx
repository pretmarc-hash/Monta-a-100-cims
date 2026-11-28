import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { blobUrl, download } from '../lib/media';
import { db, type Photo } from '../lib/db';
import { toast } from './ui';

export function Thumb({ p }: { p: Photo }) {
  const src = blobUrl(p.id + (p.thumb ? ':t' : ''), p.thumb ?? p.blob);
  if (p.kind === 'video') return (<><video src={blobUrl(p.id, p.blob)} muted preload="metadata" /><span className="play"><Icon name="play" size={28} fill /></span></>);
  return <img src={src} alt={p.caption ?? 'Foto'} loading="lazy" />;
}

export function PhotoGrid({ photos, onOpen }: { photos: Photo[]; onOpen: (i: number) => void }) {
  return (
    <div className="photo-grid">
      {photos.map((p, i) => <button key={p.id} className="ph" onClick={() => onOpen(i)} aria-label={p.caption || 'Abrir foto'}><Thumb p={p} /></button>)}
    </div>
  );
}

export function Lightbox({ photos, index, onClose, onCover }: { photos: Photo[]; index: number | null; onClose: () => void; onCover?: (p: Photo) => void }) {
  const [i, setI] = useState(index ?? 0);
  const [caption, setCaption] = useState('');
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (index != null) setI(index); }, [index]);
  const p = index != null ? photos[i] : undefined;
  useEffect(() => { setCaption(p?.caption ?? ''); setEditing(false); }, [p?.id, p?.caption]);
  useEffect(() => {
    if (index == null) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setI((x) => Math.min(photos.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [index, photos.length, onClose]);
  if (!p) return null;
  let sx = 0;
  const remove = async () => {
    if (!confirm('¿Eliminar esta foto? No se puede deshacer.')) return;
    await db.photos.delete(p.id);
    const ex = await db.excursions.get(p.excursionId);
    if (ex?.coverPhotoId === p.id) {
      const next = await db.photos.where('excursionId').equals(p.excursionId).filter((x) => x.kind === 'image').first();
      await db.excursions.update(p.excursionId, { coverPhotoId: next?.id });
    }
    if (photos.length <= 1) onClose(); else setI(Math.max(0, i - 1));
  };
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Foto a pantalla completa">
      <div className="bar">
        <button className="iconbtn" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={20} /></button>
        <span className="small" style={{ flex: 1 }}>{i + 1} / {photos.length}</span>
        {onCover && p.kind === 'image' && <button className="iconbtn" aria-label="Usar como portada" title="Usar como portada" onClick={() => { onCover(p); toast('Portada actualizada'); }}><Icon name="flag" size={20} /></button>}
        <button className="iconbtn" aria-label="Descargar" onClick={() => download(`foto-${p.id.slice(0, 8)}.${p.kind === 'video' ? 'mp4' : 'jpg'}`, p.blob)}><Icon name="download" size={20} /></button>
        <button className="iconbtn" aria-label="Eliminar foto" onClick={remove}><Icon name="trash" size={20} /></button>
      </div>
      <div className="stage" onTouchStart={(e) => (sx = e.touches[0].clientX)} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - sx; if (d < -50) setI((x) => Math.min(photos.length - 1, x + 1)); if (d > 50) setI((x) => Math.max(0, x - 1)); }}>
        {p.kind === 'video' ? <video src={blobUrl(p.id, p.blob)} controls autoPlay playsInline /> : <img src={blobUrl(p.id, p.blob)} alt={p.caption ?? 'Foto'} />}
      </div>
      <div className="bar" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {editing ? (
          <div className="row">
            <input className="input" style={{ background: 'rgba(255,255,255,.1)', color: '#fff', borderColor: 'transparent' }} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Descripción de la foto" aria-label="Descripción" autoFocus />
            <button className="btn small" onClick={async () => { await db.photos.update(p.id, { caption }); setEditing(false); }}>Guardar</button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} style={{ background: 'none', border: 0, color: '#fff', textAlign: 'left', padding: '6px 0', cursor: 'pointer', minHeight: 44 }}>{p.caption || <span style={{ opacity: .7 }}>Añadir descripción…</span>}</button>
        )}
        <div className="row" style={{ justifyContent: 'center', gap: 20 }}>
          <button className="iconbtn" aria-label="Anterior" disabled={i === 0} onClick={() => setI(i - 1)}><Icon name="back" size={20} /></button>
          <button className="iconbtn" aria-label="Siguiente" disabled={i === photos.length - 1} onClick={() => setI(i + 1)} style={{ transform: 'scaleX(-1)' }}><Icon name="back" size={20} /></button>
        </div>
      </div>
    </div>
  );
}
