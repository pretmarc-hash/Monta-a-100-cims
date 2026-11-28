const nf1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
// Punto de miles siempre (2.506 m), como se escribe en montaña.
export const n0 = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const n1 = (n: number) => nf1.format(n);
export const km = (n?: number) => (n == null ? '—' : `${n1(n)} km`);
export const m = (n?: number | null) => (n == null ? '—' : `${n0(n)} m`);
export const dur = (min?: number | null) => {
  if (min == null) return '—';
  const h = Math.floor(min / 60), r = Math.round(min % 60);
  return h ? `${h} h${r ? ` ${String(r).padStart(2, '0')}` : ''}` : `${r} min`;
};
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const parseDate = (s: string) => { const [y, mo, d] = s.split('-').map(Number); return new Date(y, mo - 1, d); };
export const dateLong = (s: string) => { const d = parseDate(s); return `${DAYS[d.getDay()][0].toUpperCase() + DAYS[d.getDay()].slice(1)}, ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`; };
export const dateShort = (s: string) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
export const monthTitle = (s: string) => { const d = parseDate(s); return `${MONTHS[d.getMonth()][0].toUpperCase() + MONTHS[d.getMonth()].slice(1)} ${d.getFullYear()}`; };
export const monthName = (i: number) => MONTHS[i];
export const minutesBetween = (a?: string, b?: string) => {
  if (!a || !b) return undefined;
  const [ah, am] = a.split(':').map(Number), [bh, bm] = b.split(':').map(Number);
  let d = bh * 60 + bm - (ah * 60 + am); if (d < 0) d += 1440; return d;
};
export const numIn = (s: string) => { const v = parseFloat(s.replace(/\./g, '').replace(',', '.')); return Number.isFinite(v) ? v : undefined; };
export const numInDec = (s: string) => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) ? v : undefined; };
/** Solo las métricas que existen: «7,8 km · +420 m · 2 h 30». */
export const metricList = (e: { km?: number; up?: number; durationMin?: number }) =>
  [e.km != null ? km(e.km) : null, e.up != null ? `+${m(e.up)}` : null, e.durationMin != null ? dur(e.durationMin) : null].filter(Boolean) as string[];
