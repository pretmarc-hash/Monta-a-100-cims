import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { downloadZone, estimateMB, tilesFor } from '../lib/tiles';
import { haversineKm } from '../lib/geo';
import { Icon } from './Icon';
import { Sheet, toast } from './ui';

export function OfflineZoneButton({ name, lat, lon }: { name: string; lat: number; lon: number }) {
  const zones = useLiveQuery(() => db.zones.toArray(), []);
  const [open, setOpen] = useState(false);
  const [radius, setRadius] = useState(5);
  const [prog, setProg] = useState<[number, number] | null>(null);
  const covered = zones?.find((z) => haversineKm([z.lat, z.lon], [lat, lon]) + 1 <= z.radiusKm);
  const n = tilesFor(lat, lon, radius).length;
  const go = async () => {
    if (!navigator.onLine) { toast('Necesitas conexión para descargar el mapa.'); return; }
    setProg([0, n]);
    try {
      const z = await downloadZone(name, lat, lon, radius, (d, t) => setProg([d, t]));
      toast(z.failed ? `Mapa guardado (${z.failed} teselas no se pudieron descargar)` : 'Mapa guardado para usar sin conexión');
      setOpen(false);
    } catch (e) { toast((e as Error).message); }
    setProg(null);
  };
  return (
    <>
      <button className="btn ghost block" onClick={() => setOpen(true)}>
        <Icon name="download" size={18} />{covered ? `Mapa sin conexión guardado (${covered.name})` : 'Descargar mapa de la zona'}
      </button>
      <Sheet open={open} onClose={() => !prog && setOpen(false)} title="Mapa sin conexión">
        <div className="col" style={{ gap: 14 }}>
          <p className="small" style={{ margin: 0 }}>Guarda en el móvil el mapa topográfico del ICGC alrededor de <b>{name}</b>, con detalle de senderos, para verlo en la montaña sin cobertura. El GPS del móvil funciona sin internet.</p>
          <label className="field">Radio alrededor de la cima: {radius} km
            <input type="range" min={2} max={10} value={radius} onChange={(e) => setRadius(+e.target.value)} disabled={!!prog} />
          </label>
          <div className="small muted">{n} teselas · unos {estimateMB(n)} MB</div>
          {prog && <div className="col" style={{ gap: 6 }}><div className="progressbar"><div style={{ width: `${(prog[0] / prog[1]) * 100}%` }} /></div><span className="tiny muted">{prog[0]} / {prog[1]}</span></div>}
          <button className="btn block" onClick={go} disabled={!!prog}>{prog ? 'Descargando…' : 'Descargar'}</button>
        </div>
      </Sheet>
    </>
  );
}
