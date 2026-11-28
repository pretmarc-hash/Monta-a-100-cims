import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { useData } from '../lib/useData';
import { exportAllGpx, exportAllPhotos, exportBackup, exportExcursionsCsv, importBackup } from '../lib/backup';
import { deleteZone, estimateMB } from '../lib/tiles';
import { BackHeader, toast } from '../components/ui';
import { Icon } from '../components/Icon';

export default function Settings() {
  const { catalog, excursions } = useData();
  const zones = useLiveQuery(() => db.zones.toArray(), []) ?? [];
  const [step, setStep] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const restore = useRef<HTMLInputElement>(null);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsage({ used: e.usage ?? 0, quota: e.quota ?? 0 }));
    navigator.storage?.persisted?.().then(setPersisted);
  }, [step, zones.length]);
  const run = async (label: string, fn: () => Promise<unknown>) => { setStep(label); try { await fn(); } catch (e) { toast((e as Error).message); } setStep(null); };
  const gb = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`);

  return (
    <div className="page">
      <BackHeader title="Copias y ajustes" />
      <section className="col">
        <h2>Copia de seguridad</h2>
        <p className="small muted" style={{ margin: 0 }}>Todo se guarda solo en este móvil. Si se borra Chrome, se desinstala la app o pierdes el móvil, se pierde. Haz una copia de vez en cuando y guárdala en Drive o en el ordenador.</p>
        <button className="btn block" disabled={!!step} onClick={() => run('Creando copia…', () => exportBackup(setStep))}><Icon name="download" size={18} />Descargar copia completa (.zip)</button>
        <button className="btn ghost block" disabled={!!step} onClick={() => restore.current?.click()}><Icon name="upload" size={18} />Restaurar una copia</button>
        <input ref={restore} type="file" accept=".zip,application/zip" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f && confirm('Se añadirán los datos de la copia a los actuales (los que coincidan se sobrescriben). ¿Continuar?')) run('Restaurando…', async () => { const r = await importBackup(f, setStep); toast(`Restauradas ${r.excursions} excursiones y ${r.photos} fotos`); }); }} />
        {step && <div className="notice info small">{step}</div>}
      </section>

      <section className="section col">
        <h2>Exportar</h2>
        <div className="grid2">
          <button className="btn ghost small" disabled={!catalog} onClick={() => catalog && exportExcursionsCsv(excursions, catalog.byId)}>Historial (CSV)</button>
          <Link className="btn ghost small" to="/estadisticas">Estadísticas (CSV)</Link>
          <button className="btn ghost small" disabled={!!step} onClick={() => run('Preparando tracks…', exportAllGpx)}>Todos los tracks (GPX)</button>
          <button className="btn ghost small" disabled={!!step} onClick={() => run('Preparando fotos…', exportAllPhotos)}>Todas las fotos (.zip)</button>
        </div>
        <Link className="btn secondary block" to="/resumen"><Icon name="book" size={18} />Resumen del reto en PDF</Link>
      </section>

      <section className="section col">
        <h2>Mapas sin conexión</h2>
        {zones.length ? zones.map((z) => (
          <div key={z.id} className="card row between">
            <div><div style={{ fontWeight: 700 }}>{z.name}</div><div className="tiny muted">{z.radiusKm} km alrededor · ~{estimateMB(z.tiles)} MB{z.failed ? ` · ${z.failed} teselas fallidas` : ''}</div></div>
            <button className="iconbtn" style={{ background: 'var(--bg)' }} aria-label={`Borrar mapa de ${z.name}`} onClick={async () => { if (confirm(`¿Borrar el mapa sin conexión de ${z.name}?`)) { await deleteZone(z.id); toast('Mapa borrado'); } }}><Icon name="trash" size={18} /></button>
          </div>
        )) : <p className="small muted" style={{ margin: 0 }}>Descarga zonas desde la ficha de una cima o desde un plan («Descargar mapa de la zona»).</p>}
      </section>

      <section className="section col">
        <h2>Almacenamiento</h2>
        {usage && <div className="small">Usado: <b>{gb(usage.used)}</b> de {gb(usage.quota)} disponibles para la app.</div>}
        <div className="small">{persisted ? '✓ Chrome mantiene los datos aunque falte espacio.' : 'Chrome podría borrar datos si el móvil se queda sin espacio. Instalar la app en la pantalla de inicio lo evita.'}</div>
      </section>

      <section className="section col" style={{ marginBottom: 24 }}>
        <h2>Catálogo</h2>
        {catalog && <p className="small" style={{ margin: 0 }}><b>{catalog.count} cimas</b> importadas de <a href={catalog.source} target="_blank" rel="noopener">feec.cat</a> el {new Date(catalog.importedAt).toLocaleDateString('es-ES')}. {catalog.note}</p>}
        <p className="tiny muted" style={{ margin: 0 }}>Mapa © ICGC (CC BY) y © OpenStreetMap. Tiempo: Open-Meteo (CC BY 4.0). Fotos de cimas: FEEC.</p>
      </section>
    </div>
  );
}
