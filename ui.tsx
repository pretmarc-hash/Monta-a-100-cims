import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { PEOPLE, type PersonId } from '../lib/db';
import { STATUS_LABEL, STATUS_STYLE, type PeakStatus } from '../lib/progress';

export function Ring({ value, total, size = 132 }: { value: number; total: number; size?: number }) {
  const r = size / 2 - 10, c = 2 * Math.PI * r, f = Math.min(1, value / total);
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E8E1D1" strokeWidth="12" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#2E4B3B" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${c * f} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray .6s' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'var(--serif)', fontSize: size * 0.3, fontWeight: 600, lineHeight: 1 }}>{value}</span>
        <span className="tiny muted" style={{ fontWeight: 600 }}>de {total}</span>
      </div>
    </div>
  );
}

/** Ilustración de cordillera en capas: sustituye a la foto cuando no hay ninguna. */
export function Landscape({ seed = 0, dark = false }: { seed?: number; dark?: boolean }) {
  const s = (n: number) => 30 + ((seed * 37 + n * 53) % 50);
  const palettes = [['#D8DECF', '#A6B49C', '#6E8A6B', '#3E5E49'], ['#E4DCCB', '#C8B79A', '#8F8A6E', '#5C5A44'], ['#D3DCDF', '#A3B4B8', '#6F8A8E', '#3F5A5E']];
  const p = palettes[seed % 3];
  return (
    <svg viewBox="0 0 390 300" preserveAspectRatio="none" aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }}>
      <rect width="390" height="300" fill={dark ? '#2E4B3B' : p[0]} />
      <path d={`M0 ${150 + s(1)} L70 ${110 + s(2)} L140 ${140 + s(3)} L215 ${60 + s(4)} L280 ${120 + s(5)} L340 ${95 + s(6)} L390 ${130 + s(7)} V300 H0Z`} fill={p[1]} />
      <path d={`M0 ${200 + s(8) / 2} L100 ${170 + s(9) / 2} L190 ${195 + s(1) / 2} L270 ${160 + s(2) / 2} L390 ${190 + s(3) / 2} V300 H0Z`} fill={p[2]} />
      <path d={`M0 ${255 + s(4) / 3} L120 ${235 + s(5) / 3} L240 ${250 + s(6) / 3} L390 ${232 + s(7) / 3} V300 H0Z`} fill={p[3]} />
    </svg>
  );
}

export const seedOf = (id: string) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };

export function PeakImage({ id, photo, alt }: { id: string; photo: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return <Landscape seed={seedOf(id)} />;
  return <img src={photo} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />;
}

export function StatusBadge({ status, suffix }: { status: PeakStatus; suffix?: string }) {
  const st = STATUS_STYLE[status];
  return <span className="badge" style={{ background: st.bg, color: st.fg }}>{STATUS_LABEL[status]}{suffix ? ` · ${suffix}` : ''}</span>;
}

export function Avatars({ who, size = 28 }: { who: PersonId[]; size?: number }) {
  return (
    <span className="avatars">
      {PEOPLE.filter((p) => who.includes(p.id)).map((p) => (
        <span key={p.id} className="avatar" title={p.name} aria-label={p.name} style={{ background: p.color, width: size, height: size }}>{p.name[0]}</span>
      ))}
    </span>
  );
}

export function BackHeader({ title, eyebrow, right, to }: { title: string; eyebrow?: string; right?: ReactNode; to?: string }) {
  const nav = useNavigate();
  return (
    <div className="header">
      <button className="iconbtn" aria-label="Volver" onClick={() => (to ? nav(to) : window.history.length > 1 ? nav(-1) : nav('/'))}><Icon name="back" size={20} /></button>
      <div className="grow">{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1 style={{ fontSize: 24 }}>{title}</h1></div>
      {right}
    </div>
  );
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title && <div className="row between" style={{ marginBottom: 14 }}><h2>{title}</h2><button className="iconbtn" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={20} /></button></div>}
        {children}
      </div>
    </div>
  );
}

let toastSet: ((s: string | null) => void) | null = null;
export function toast(msg: string) { toastSet?.(msg); }
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { toastSet = setMsg; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 3200); return () => clearTimeout(t); } }, [msg]);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

export function Stars({ value, onChange, size = 26 }: { value?: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <div className="stars" role={onChange ? 'radiogroup' : 'img'} aria-label={`Valoración ${value ?? 0} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => onChange
        ? <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} estrellas`} onClick={() => onChange(value === i ? 0 : i)}><Icon name="star" size={size} fill={(value ?? 0) >= i} stroke={1.6} /></button>
        : <span key={i} style={{ color: 'var(--clay)' }}><Icon name="star" size={size} fill={(value ?? 0) >= i} stroke={1.6} /></span>)}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: { to: string; label: string } }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p className="small" style={{ margin: '0 0 16px' }}>{children}</p>}
      {action && <Link className="btn" to={action.to}>{action.label}</Link>}
    </div>
  );
}

export const DIFF_LABEL: Record<number, string> = { 1: 'Fácil', 2: 'Moderada', 3: 'Difícil' };
