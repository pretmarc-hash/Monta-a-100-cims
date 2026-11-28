// Importa el catálogo oficial de los 100 Cims desde feec.cat.
// 1) Lee el sitemap de fichas de cimas  2) descarga cada ficha despacio  3) extrae los datos
// 4) obtiene el municipio por geocodificación inversa (OpenStreetMap Nominatim, 1 petición/segundo)
// 5) escribe public/data/cims.json
// Uso: node scripts/import-feec.mjs        (en GitHub Actions se ejecuta solo)
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseCim, inCataloniaArea } from './parse-cim.mjs';
import { zoneForComarca } from './zones.mjs';

const UA = '100CimsElNostreCami/1.0 (app personal privada; importacion del cataleg 100 Cims)';
const OUT = new URL('../public/data/cims.json', import.meta.url);
const CACHE = new URL('../.cache/municipios.json', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 4) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'ca,es' } });
      if (r.ok) return await r.text();
      if (r.status === 404) return null;
      throw new Error('HTTP ' + r.status);
    } catch (e) {
      if (i === tries) throw new Error(`${url}: ${e.message}`);
      await sleep(1500 * i);
    }
  }
}

async function sitemapUrls() {
  const index = await get('https://www.feec.cat/sitemap_index.xml');
  const maps = [...index.matchAll(/<loc>([^<]*100-cims-sitemap\d*\.xml)<\/loc>/g)].map((m) => m[1]);
  if (!maps.length) maps.push('https://www.feec.cat/100-cims-sitemap.xml');
  const urls = new Set();
  for (const m of maps) {
    const xml = await get(m);
    for (const x of xml.matchAll(/<loc>(https:\/\/www\.feec\.cat\/activitats\/100-cims\/cim\/[^<]+)<\/loc>/g)) urls.add(x[1].trim());
  }
  return [...urls];
}

async function municipality(lat, lon, cache) {
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  if (cache[key] !== undefined) return cache[key];
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=ca&lat=${lat}&lon=${lon}`;
  let name = null;
  try {
    const txt = await get(url, 3);
    const a = JSON.parse(txt).address || {};
    name = a.municipality || a.city || a.town || a.village || a.hamlet || null;
  } catch { name = null; }
  cache[key] = name;
  await sleep(1100); // política de uso de Nominatim: máximo 1 petición por segundo
  return name;
}

async function main() {
  console.log('Leyendo sitemap de feec.cat…');
  const urls = await sitemapUrls();
  console.log(`${urls.length} fichas encontradas.`);
  if (urls.length < 400) throw new Error('Demasiado pocas fichas: la web de la FEEC puede haber cambiado. No se sobrescribe el catálogo.');

  const cims = [];
  const problems = [];
  let i = 0;
  const queue = [...urls];
  async function worker() {
    while (queue.length) {
      const url = queue.shift();
      const html = await get(url);
      i++;
      if (!html) { problems.push(`${url}: no existe`); continue; }
      const c = parseCim(html, url);
      if (!c.name || c.altitude == null) problems.push(`${url}: falta nombre o altitud`);
      if (!inCataloniaArea(c)) problems.push(`${url}: coordenadas ausentes o fuera de Cataluña (${c.lat}, ${c.lon})`);
      cims.push(c);
      if (i % 25 === 0) console.log(`  ${i}/${urls.length}`);
      await sleep(400);
    }
  }
  await Promise.all([worker(), worker()]);

  await mkdir(new URL('../.cache/', import.meta.url), { recursive: true });
  const cache = existsSync(CACHE) ? JSON.parse(await readFile(CACHE, 'utf8')) : {};
  console.log('Calculando municipios (OpenStreetMap)…');
  let n = 0;
  for (const c of cims) {
    c.zone = zoneForComarca(c.comarca);
    c.municipality = inCataloniaArea(c) ? await municipality(c.lat, c.lon, cache) : null;
    if (++n % 50 === 0) { console.log(`  ${n}/${cims.length}`); await writeFile(CACHE, JSON.stringify(cache)); }
  }
  await writeFile(CACHE, JSON.stringify(cache));

  cims.sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  const seen = new Set();
  for (const c of cims) { // id estable = slug de la FEEC
    c.id = c.slug; if (seen.has(c.id)) problems.push(`slug duplicado ${c.id}`); seen.add(c.id);
  }
  const out = {
    source: 'https://www.feec.cat/activitats/100-cims/',
    importedAt: new Date().toISOString(),
    count: cims.length,
    note: 'Nombre, comarca, altitud, coordenadas y foto proceden de las fichas oficiales de la FEEC. Municipio derivado de las coordenadas con OpenStreetMap Nominatim. Zona = àmbit territorial según la comarca.',
    cims: cims.map(({ id, name, comarca, zone, municipality, altitude, lat, lon, utmX, utmY, photo, url }) =>
      ({ id, name, comarca, zone, municipality, altitude, lat, lon, utmX, utmY, photo, url })),
  };
  await mkdir(new URL('../public/data/', import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(out));
  console.log(`\nCatálogo guardado: ${cims.length} cimas.`);
  if (cims.length !== 522) console.log(`AVISO: la FEEC anuncia 522 cimas y se han importado ${cims.length}.`);
  if (problems.length) { console.log(`\n${problems.length} avisos:`); for (const p of problems) console.log('  - ' + p); }
  const bad = cims.filter((c) => !c.name || c.altitude == null || !inCataloniaArea(c)).length;
  if (bad > cims.length * 0.1) throw new Error(`${bad} fichas sin datos completos: el formato de la web puede haber cambiado.`);
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
