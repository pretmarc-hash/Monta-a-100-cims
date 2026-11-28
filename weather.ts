import { db, nowIso, type Cim } from './db';

export interface Forecast {
  current?: { time: string; temperature_2m: number; apparent_temperature: number; wind_speed_10m: number; wind_gusts_10m: number; weather_code: number; cloud_cover: number };
  daily: {
    time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[];
    precipitation_sum: number[]; snowfall_sum: number[]; precipitation_probability_max: number[];
    wind_speed_10m_max: number[]; wind_gusts_10m_max: number[]; sunrise: string[]; sunset: string[];
  };
  elevation: number;
}

/** Previsión de Open-Meteo ajustada a la altitud de la cima (parámetro elevation). */
export async function fetchForecast(c: Cim): Promise<Forecast> {
  const q = new URLSearchParams({
    latitude: String(c.lat), longitude: String(c.lon), timezone: 'Europe/Madrid', forecast_days: '7', wind_speed_unit: 'kmh',
    current: 'temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,weather_code,cloud_cover',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset',
  });
  if (c.altitude != null) q.set('elevation', String(c.altitude));
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!r.ok) throw new Error('El servicio meteorológico no responde.');
  const data = (await r.json()) as Forecast;
  await db.weather.put({ peakId: c.id, fetchedAt: nowIso(), data });
  return data;
}

// Códigos WMO usados por Open-Meteo
export function weatherText(code: number): { label: string; icon: 'sun' | 'cloud-sun' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm' } {
  if (code === 0) return { label: 'Despejado', icon: 'sun' };
  if (code <= 2) return { label: 'Poco nuboso', icon: 'cloud-sun' };
  if (code === 3) return { label: 'Cubierto', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Niebla', icon: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Llovizna', icon: 'rain' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: code >= 80 ? 'Chubascos' : 'Lluvia', icon: 'rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Nieve', icon: 'snow' };
  if (code >= 95) return { label: 'Tormenta', icon: 'storm' };
  return { label: 'Variable', icon: 'cloud' };
}
