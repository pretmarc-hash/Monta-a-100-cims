import { db, nowIso, uid } from './db';

export const TILE_URL = 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/topografic/MON3857NW/{z}/{x}/{y}.png';
export const TILE_ATTR = '© <a href="https://www.icgc.cat" target="_blank" rel="noopener">ICGC</a> · © OpenStreetMap';
export const TILE_CACHE = 'icgc-tiles';
const tileUrl = (z: number, x: number, y: number) => TILE_URL.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));

function lon2x(lon: number, z: number) { return Math.floor(((lon + 180) / 360) * 2 ** z); }
function lat2y(lat: number, z: number) { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z); }

export function tilesFor(lat: number, lon: number, radiusKm: number, zMin = 9, zMax = 16) {
  const dLat = radiusKm / 111, dLon = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  const out: string[] = [];
  for (let z = zMin; z <= zMax; z++) {
    const x0 = lon2x(lon - dLon, z), x1 = lon2x(lon + dLon, z), y0 = lat2y(lat + dLat, z), y1 = lat2y(lat - dLat, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(tileUrl(z, x, y));
  }
  return out;
}

export const estimateMB = (n: number) => Math.round((n * 25) / 1024); // ~25 KB por tesela

/** Descarga las teselas de una zona en la caché que usa el service worker, para ver el mapa sin conexión. */
export async function downloadZone(name: string, lat: number, lon: number, radiusKm: number, onProgress: (done: number, total: number) => void) {
  if (!('caches' in window)) throw new Error('Este navegador no permite guardar mapas.');
  const urls = tilesFor(lat, lon, radiusKm);
  const cache = await caches.open(TILE_CACHE);
  let done = 0, failed = 0;
  const queue = [...urls];
  async function worker() {
    while (queue.length) {
      const u = queue.shift()!;
      try {
        if (!(await cache.match(u))) {
          let res: Response;
          try { res = await fetch(u, { mode: 'cors' }); } catch { res = await fetch(u, { mode: 'no-cors' }); }
          if (res.ok || res.type === 'opaque') await cache.put(u, res.clone()); else failed++;
        }
      } catch { failed++; }
      onProgress(++done, urls.length);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  const zone = { id: uid(), name, lat, lon, radiusKm, tiles: urls.length, failed, createdAt: nowIso() };
  await db.zones.add(zone);
  return zone;
}

export async function deleteZone(id: string) {
  const z = await db.zones.get(id); if (!z) return;
  const others = (await db.zones.toArray()).filter((o) => o.id !== id);
  const keep = new Set(others.flatMap((o) => tilesFor(o.lat, o.lon, o.radiusKm)));
  const cache = await caches.open(TILE_CACHE);
  await Promise.all(tilesFor(z.lat, z.lon, z.radiusKm).filter((u) => !keep.has(u)).map((u) => cache.delete(u)));
  await db.zones.delete(id);
}
