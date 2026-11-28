import { db, nowIso, uid, type Photo } from './db';

async function resize(file: Blob, max: number, quality: number): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo comprimir la imagen'))), 'image/jpeg', quality));
}

const MAX_VIDEO_MB = 200;

/** Guarda fotos (comprimidas a 2048 px, calidad 82 %) y vídeos (tal cual) asociados a una excursión. */
export async function addMedia(files: FileList | File[], excursionId: string, peakId?: string): Promise<{ added: number; skipped: string[] }> {
  const skipped: string[] = []; let added = 0;
  for (const f of Array.from(files)) {
    try {
      const takenAt = new Date(f.lastModified || Date.now()).toISOString();
      let rec: Photo;
      if (f.type.startsWith('image/')) {
        const blob = await resize(f, 2048, 0.82);
        const thumb = await resize(f, 480, 0.75);
        rec = { id: uid(), excursionId, peakId, kind: 'image', mime: 'image/jpeg', blob, thumb, takenAt, createdAt: nowIso() };
      } else if (f.type.startsWith('video/')) {
        if (f.size > MAX_VIDEO_MB * 1024 * 1024) { skipped.push(`${f.name}: el vídeo supera ${MAX_VIDEO_MB} MB`); continue; }
        rec = { id: uid(), excursionId, peakId, kind: 'video', mime: f.type, blob: f, takenAt, createdAt: nowIso() };
      } else { skipped.push(`${f.name}: formato no admitido`); continue; }
      await db.photos.add(rec); added++;
    } catch (e) { skipped.push(`${f.name}: ${(e as Error).message}`); }
  }
  const ex = await db.excursions.get(excursionId);
  if (ex && !ex.coverPhotoId) {
    const first = await db.photos.where('excursionId').equals(excursionId).filter((p) => p.kind === 'image').first();
    if (first) await db.excursions.update(excursionId, { coverPhotoId: first.id });
  }
  return { added, skipped };
}

const urlCache = new Map<string, string>();
export function blobUrl(key: string, blob: Blob) {
  let u = urlCache.get(key);
  if (!u) { u = URL.createObjectURL(blob); urlCache.set(key, u); }
  return u;
}

export function download(name: string, data: Blob | string, type = 'application/octet-stream') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
