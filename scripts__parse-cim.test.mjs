import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCim } from './parse-cim.mjs';
import { zoneForComarca } from './zones.mjs';

// Reconstrucción de la estructura de una ficha real (Puig Cendrós) tal como se ve en feec.cat.
const html = `<!doctype html><html><head><title>Puig Cendrós - FEEC - Federació d'Entitats Excursionistes de Catalunya</title>
<meta property="og:image" content="https://www.feec.cat/wp-content/uploads/2019/04/Puig-Cendros.jpg"></head><body>
<header><a>Comarca</a></header>
<h1><strong>Puig Cendrós</strong></h1><h4>1228 ascensions.</h4><p>Baix Llobregat</p>
<h4>Fitxa tècnica</h4>
<div><span>Comarca:</span><span>Baix Llobregat</span></div>
<div><span>Altitud:</span><span>499 m</span></div>
<div><span>Latitud:</span><span>41.5756360735&ordm;</span></div>
<div><span>Longitud:</span><span>1.89299280596º</span></div>
<div><span>UTM 31T X:</span><span>407713</span></div>
<div><span>UTM 31T Y:</span><span>4603253</span></div>
<script>var x = "Altitud: 9999";</script></body></html>`;

test('parsea la ficha', () => {
  const c = parseCim(html, 'https://www.feec.cat/activitats/100-cims/cim/puig-cendros/');
  assert.equal(c.name, 'Puig Cendrós');
  assert.equal(c.comarca, 'Baix Llobregat');
  assert.equal(c.altitude, 499);
  assert.equal(c.lat, 41.5756360735);
  assert.equal(c.lon, 1.89299280596);
  assert.equal(c.utmX, 407713);
  assert.equal(c.ascents, 1228);
  assert.equal(c.slug, 'puig-cendros');
  assert.match(c.photo, /Puig-Cendros\.jpg$/);
});

test('ficha sin datos no inventa', () => {
  const c = parseCim('<title>Creu de Montagut - FEEC</title><h1>Creu de Montagut</h1><p>Osona</p>', 'https://x/cim/creu-de-montagut/');
  assert.equal(c.altitude, null); assert.equal(c.lat, null); assert.equal(c.photo, null);
});

test('zonas', () => {
  assert.equal(zoneForComarca('Baix Llobregat'), 'Àmbit Metropolità');
  assert.equal(zoneForComarca("Val d'Aran"), 'Alt Pirineu i Aran');
  assert.equal(zoneForComarca('Osona'), 'Comarques Centrals');
  assert.equal(zoneForComarca('El Berguedà'), 'Comarques Centrals');
  assert.equal(zoneForComarca('Inventada'), null);
});
