import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Cim } from '../lib/db';
import { fetchForecast, weatherText, type Forecast } from '../lib/weather';
import { Icon } from './Icon';
import { parseDate } from '../lib/format';

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const r = (n: number) => Math.round(n);

export function WeatherCard({ cim }: { cim: Cim }) {
  const cached = useLiveQuery(() => db.weather.get(cim.id), [cim.id]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const refresh = async () => {
    if (cim.lat == null) return;
    setLoading(true); setErr(null);
    try { await fetchForecast(cim); } catch { setErr(navigator.onLine ? 'No se ha podido consultar la previsión.' : 'Sin conexión.'); }
    setLoading(false);
  };
  useEffect(() => {
    if (cached === undefined) return; // cargando
    const age = cached ? Date.now() - Date.parse(cached.fetchedAt) : Infinity;
    if (age > 60 * 60 * 1000 && navigator.onLine) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cim.id, cached === undefined]);

  if (cim.lat == null) return null;
  const f = cached?.data as Forecast | undefined;
  const when = cached ? new Date(cached.fetchedAt) : null;
  return (
    <div className="card col" style={{ gap: 14 }}>
      <div className="row between">
        <div><h3>El tiempo en la cima</h3><div className="tiny muted">{cim.altitude ? `Ajustado a ${cim.altitude} m` : 'Previsión del punto'} · Open-Meteo</div></div>
        <button className="iconbtn" style={{ background: 'var(--bg)' }} aria-label="Actualizar previsión" onClick={refresh} disabled={loading}><Icon name="download" size={18} /></button>
      </div>
      {loading && !f && <div className="small muted">Consultando previsión…</div>}
      {err && <div className="notice small">{err}{f ? ' Se muestra la última previsión guardada.' : ''}</div>}
      {f?.current && (
        <div className="row" style={{ gap: 14 }}>
          <span style={{ color: 'var(--slate)' }}><Icon name={weatherText(f.current.weather_code).icon} size={44} stroke={1.6} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 32, fontWeight: 600, lineHeight: 1 }}>{r(f.current.temperature_2m)}°</div>
            <div className="small muted">{weatherText(f.current.weather_code).label} · sensación {r(f.current.apparent_temperature)}°</div>
          </div>
          <div className="small" style={{ textAlign: 'right', fontWeight: 700 }}><Icon name="wind" size={16} /> {r(f.current.wind_speed_10m)} km/h<div className="tiny muted">rachas {r(f.current.wind_gusts_10m)}</div></div>
        </div>
      )}
      {f?.daily && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4, textAlign: 'center' }}>
          {f.daily.time.map((t, i) => {
            const w = weatherText(f.daily.weather_code[i]); const d = parseDate(t);
            const storm = f.daily.weather_code[i] >= 95;
            return (
              <div key={t} style={{ background: storm ? '#F6E3DC' : 'var(--bg)', borderRadius: 12, padding: '8px 2px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }} title={w.label}>
                <span className="tiny" style={{ fontWeight: 700 }}>{i === 0 ? 'Hoy' : DOW[d.getDay()]}</span>
                <span style={{ color: storm ? '#9B2C1F' : 'var(--slate)' }}><Icon name={w.icon} size={22} stroke={1.7} label={w.label} /></span>
                <span className="tiny" style={{ fontWeight: 700 }}>{r(f.daily.temperature_2m_max[i])}°</span>
                <span className="tiny muted">{r(f.daily.temperature_2m_min[i])}°</span>
                <span className="tiny" style={{ color: 'var(--slate)', fontWeight: 700 }}>{f.daily.precipitation_probability_max[i] ?? 0}%</span>
                <span className="tiny muted">{r(f.daily.wind_gusts_10m_max[i])}</span>
              </div>
            );
          })}
        </div>
      )}
      {f?.daily && <div className="tiny muted">Fila inferior: probabilidad de precipitación y rachas máx. (km/h). {f.daily.snowfall_sum.some((s) => s > 0) ? `Nieve prevista: ${f.daily.snowfall_sum.reduce((a, b) => a + b, 0).toFixed(1)} cm en 7 días. ` : ''}Amanece {f.daily.sunrise[0]?.slice(11)} · anochece {f.daily.sunset[0]?.slice(11)}.</div>}
      {when && <div className="tiny muted">Consultado el {when.toLocaleDateString('es-ES')} a las {when.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. La previsión en montaña puede cambiar rápido: revisa también Meteocat antes de salir.</div>}
    </div>
  );
}
