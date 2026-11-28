import JSZip from 'jszip';
import { db, type Excursion, type Cim } from './db';
import { download } from './media';
import { toGpx, splitSegments } from './geo';
import { personName } from './db';

const stamp = () => new Date().toISOString().slice(0, 10);

/** Copia completa: datos + fotos + vídeos + tracks, en un ZIP que se puede volver a importar. */
export async function exportBackup(onStep?: (s: string) => void) {
  const zip = new JSZip();
  onStep?.('Preparando datos…');
  const [excursions, tracks, plans, peakMeta, zones] = await Promise.all([db.excursions.toArray(), db.tracks.toArray(), db.plans.toArray(), db.peakMeta.toArray(), db.zones.toArray()]);
  const photos = await db.photos.toArray();
  zip.file('datos.json', JSON.stringify({ app: '100-cims-el-nostre-cami', version: 1, exportedAt: new Date().toISOString(), excursions, tracks, plans, peakMeta, zones,
    photos: photos.map(({ blob: _b, thumb: _t, ...p }) => p) }, null, 1));
  onStep?.(`Añadiendo ${photos.length} fotos y vídeos…`);
  for (const p of photos) {
    zip.file(`media/${p.id}`, p.blob);
    if (p.thumb) zip.file(`media/${p.id}.thumb`, p.thumb);
  }
  for (const t of tracks) zip.file(`gpx/${t.id}.gpx`, toGpx(t.name, splitSegments(t.points)));
  onStep?.('Comprimiendo…');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  download(`100cims-copia-${stamp()}.zip`, blob);
}

export async function importBackup(file: File, onStep?: (s: string) => void) {
  const zip = await JSZip.loadAsync(file);
  const meta = zip.file('datos.json');
  if (!meta) throw new Error('El archivo no es una copia de esta app.');
  const data = JSON.parse(await meta.async('string'));
  if (data.app !== '100-cims-el-nostre-cami') throw new Error('El archivo no es una copia de esta app.');
  onStep?.('Restaurando datos…');
  await db.transaction('rw', [db.excursions, db.tracks, db.plans, db.peakMeta, db.zones], async () => {
    await db.excursions.bulkPut(data.excursions); await db.tracks.bulkPut(data.tracks); await db.plans.bulkPut(data.plans);
    await db.peakMeta.bulkPut(data.peakMeta); await db.zones.bulkPut(data.zones ?? []);
  });
  let i = 0;
  for (const p of data.photos) {
    const f = zip.file(`media/${p.id}`); if (!f) continue;
    const blob = new Blob([await f.async('arraybuffer')], { type: p.mime });
    const tf = zip.file(`media/${p.id}.thumb`);
    const thumb = tf ? new Blob([await tf.async('arraybuffer')], { type: 'image/jpeg' }) : undefined;
    await db.photos.put({ ...p, blob, thumb });
    if (++i % 10 === 0) onStep?.(`Fotos ${i}/${data.photos.length}…`);
  }
  return { excursions: data.excursions.length, photos: i };
}

const csvCell = (v: unknown) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\n');

export function exportExcursionsCsv(excursions: Excursion[], byId: Map<string, Cim>) {
  const rows: unknown[][] = [['Fecha', 'Título', 'Cimas', 'Participantes', 'Inicio', 'Fin', 'Km', 'Desnivel +', 'Desnivel −', 'Duración (min)', 'Altitud máx.', 'Valoración', 'Descripción']];
  for (const e of [...excursions].sort((a, b) => a.date.localeCompare(b.date)))
    rows.push([e.date, e.title, e.peakIds.map((p) => byId.get(p)?.name ?? p).join(' + '), e.participants.map(personName).join(' y '), e.start, e.end,
      e.km?.toString().replace('.', ','), e.up, e.down, e.durationMin, e.maxAlt, e.rating, e.description]);
  download(`100cims-excursiones-${stamp()}.csv`, csv(rows), 'text/csv;charset=utf-8');
}

export function exportStatsCsv(rows: unknown[][]) { download(`100cims-estadisticas-${stamp()}.csv`, csv(rows), 'text/csv;charset=utf-8'); }

export async function exportAllPhotos() {
  const zip = new JSZip(); const photos = await db.photos.toArray(); const ex = new Map((await db.excursions.toArray()).map((e) => [e.id, e]));
  for (const p of photos) {
    const e = ex.get(p.excursionId);
    const base = `${e?.date ?? 'sin-fecha'}_${(e?.title ?? 'excursion').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}_${p.id.slice(0, 6)}`;
    zip.file(`${base}.${p.kind === 'video' ? (p.mime.split('/')[1] || 'mp4') : 'jpg'}`, p.blob);
  }
  download(`100cims-fotos-${stamp()}.zip`, await zip.generateAsync({ type: 'blob', compression: 'STORE' }));
}

export async function exportAllGpx() {
  const zip = new JSZip(); const tracks = await db.tracks.toArray();
  for (const t of tracks) zip.file(`${t.name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50)}_${t.id.slice(0, 6)}.gpx`, toGpx(t.name, splitSegments(t.points)));
  download(`100cims-tracks-${stamp()}.zip`, await zip.generateAsync({ type: 'blob' }));
}
