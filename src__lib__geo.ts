import type { TrackPoint } from './db';

export function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Estadísticas de un track. El desnivel usa un umbral de 3 m para no sumar ruido del GPS. */
export function trackStats(segments: TrackPoint[][]) {
  let km = 0, up = 0, down = 0, maxAlt: number | null = null, first: number | null = null, last: number | null = null;
  for (const seg of segments) {
    let ref: number | null = null;
    for (let i = 0; i < seg.length; i++) {
      const p = seg[i];
      if (i > 0) km += haversineKm([seg[i - 1][0], seg[i - 1][1]], [p[0], p[1]]);
      if (p[2] != null) {
        maxAlt = maxAlt == null ? p[2] : Math.max(maxAlt, p[2]);
        if (ref == null) ref = p[2];
        else if (p[2] - ref >= 3) { up += p[2] - ref; ref = p[2]; }
        else if (ref - p[2] >= 3) { down += ref - p[2]; ref = p[2]; }
      }
      if (p[3] != null) { if (first == null) first = p[3]; last = p[3]; }
    }
  }
  const durationMin = first != null && last != null ? Math.round((last - first) / 60000) : null;
  return { km: Math.round(km * 100) / 100, up: Math.round(up), down: Math.round(down), maxAlt: maxAlt == null ? null : Math.round(maxAlt), durationMin, startMs: first, endMs: last };
}

export function parseGpx(xml: string): { name: string | null; segments: TrackPoint[][] } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('El archivo no es un GPX válido.');
  const name = doc.querySelector('trk > name, metadata > name, rte > name')?.textContent?.trim() || null;
  const read = (nodes: Element[]): TrackPoint[] => nodes.map((n) => {
    const ele = n.getElementsByTagName('ele')[0]?.textContent; const time = n.getElementsByTagName('time')[0]?.textContent;
    return [parseFloat(n.getAttribute('lat')!), parseFloat(n.getAttribute('lon')!), ele ? parseFloat(ele) : null, time ? Date.parse(time) : null];
  }).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])) as TrackPoint[];
  let segments = Array.from(doc.getElementsByTagName('trkseg')).map((s) => read(Array.from(s.getElementsByTagName('trkpt'))));
  if (!segments.some((s) => s.length)) segments = Array.from(doc.getElementsByTagName('rte')).map((r) => read(Array.from(r.getElementsByTagName('rtept'))));
  segments = segments.filter((s) => s.length > 1);
  if (!segments.length) throw new Error('El GPX no contiene ningún recorrido.');
  return { name, segments };
}

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]!));

export function toGpx(name: string, segments: TrackPoint[][]) {
  const seg = segments.map((s) => '<trkseg>' + s.map((p) =>
    `<trkpt lat="${p[0].toFixed(7)}" lon="${p[1].toFixed(7)}">${p[2] != null ? `<ele>${p[2].toFixed(1)}</ele>` : ''}${p[3] != null ? `<time>${new Date(p[3]).toISOString()}</time>` : ''}</trkpt>`).join('') + '</trkseg>').join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="100 Cims - El nostre camí" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(name)}</name></metadata><trk><name>${esc(name)}</name>${seg}</trk></gpx>`;
}

/** Divide un track guardado (puntos con null de separación) en segmentos. */
export function splitSegments(points: TrackPoint[]): TrackPoint[][] {
  const out: TrackPoint[][] = [[]];
  for (const p of points) { if (Number.isNaN(p[0])) out.push([]); else out[out.length - 1].push(p); }
  return out.filter((s) => s.length);
}
export function joinSegments(segments: TrackPoint[][]): TrackPoint[] {
  const out: TrackPoint[] = [];
  segments.forEach((s, i) => { if (i > 0) out.push([NaN, NaN, null, null]); out.push(...s); });
  return out;
}

export function getPosition(timeout = 15000): Promise<GeolocationPosition> {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Este navegador no permite la ubicación.'));
    navigator.geolocation.getCurrentPosition(res, (e) => rej(new Error(e.code === 1 ? 'Permiso de ubicación denegado. Actívalo en los ajustes del navegador.' : 'No se ha podido obtener la ubicación.')), { enableHighAccuracy: true, timeout, maximumAge: 60000 });
  });
}
