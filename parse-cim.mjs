// Convierte el HTML de una ficha de feec.cat/activitats/100-cims/cim/<slug>/ en un objeto.
// No inventa nada: si un campo no aparece, queda en null.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ordm: 'º', deg: '°' };
export function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}

export function htmlToLines(html) {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '\n')
    .replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr|\/td|\/th|\/dt|\/dd|\/span|\/strong|\/label)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '\n');
  return decode(body).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function after(lines, label) {
  const re = new RegExp('^' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*(.*)$', 'i');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (m) {
      if (m[1]) return m[1].trim();
      const next = lines[i + 1];
      if (next && !/:$/.test(next)) return next.trim();
    }
  }
  return null;
}

const num = (s) => {
  if (s == null) return null;
  const m = String(s).replace(/\s/g, '').match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : null;
};

function meta(html, prop) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${prop}["']`, 'i');
  const m = html.match(re) || html.match(re2);
  return m ? decode(m[1]) : null;
}

export function parseCim(html, url) {
  const lines = htmlToLines(html);
  const t = meta(html, 'og:title') || (html.match(/<title>([^<]+)<\/title>/i) || [])[1];
  let name = t ? decode(t).split(/\s+[-–|]\s+/)[0].trim() : null;
  if (!name) {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    name = h1 ? decode(h1[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim() : null;
  }
  const comarca = after(lines, 'Comarca');
  const altitude = num(after(lines, 'Altitud'));
  const lat = num(after(lines, 'Latitud'));
  const lon = num(after(lines, 'Longitud'));
  const utmX = num(after(lines, 'UTM 31T X'));
  const utmY = num(after(lines, 'UTM 31T Y'));
  const ascLine = lines.find((l) => /^\d+\s+ascensions?\.?$/i.test(l));
  const ascents = ascLine ? parseInt(ascLine, 10) : null;
  let photo = meta(html, 'og:image');
  if (photo && /default\.(jpe?g|png)$/i.test(photo)) photo = null;
  const slug = (url.match(/\/cim\/([^/]+)\/?$/) || [])[1] || null;
  return { slug, name, comarca, altitude, lat, lon, utmX, utmY, photo, ascents, url };
}

export function inCataloniaArea(c) {
  return c.lat != null && c.lon != null && c.lat > 40.4 && c.lat < 43.1 && c.lon > -0.3 && c.lon < 3.5;
}
