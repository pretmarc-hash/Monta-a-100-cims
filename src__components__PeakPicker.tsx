import { useMemo, useState } from 'react';
import { Sheet } from './ui';
import { Icon } from './Icon';
import type { Cim } from '../lib/db';
import { m } from '../lib/format';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function PeakPicker({ open, onClose, cims, selected, onChange }: { open: boolean; onClose: () => void; cims: Cim[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const f = fold(q.trim());
    return (f ? cims.filter((c) => fold(`${c.name} ${c.comarca ?? ''} ${c.municipality ?? ''}`).includes(f)) : cims).slice(0, 80);
  }, [q, cims]);
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <Sheet open={open} onClose={onClose} title="Elegir cimas">
      <label className="search" style={{ marginBottom: 12 }}>
        <Icon name="search" size={18} />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, comarca o municipio" aria-label="Buscar cima" />
      </label>
      <ul className="list" style={{ gap: 6 }}>
        {list.map((c) => {
          const on = selected.includes(c.id);
          return (
            <li key={c.id}>
              <button type="button" onClick={() => toggle(c.id)} className="check" style={{ width: '100%', justifyContent: 'space-between', borderColor: on ? 'var(--forest)' : 'transparent', textAlign: 'left' }}>
                <span><span style={{ display: 'block' }}>{c.name}</span><span className="tiny muted" style={{ fontWeight: 600 }}>{c.comarca ?? '—'} · {m(c.altitude)}</span></span>
                <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 8, border: '2px solid var(--forest)', background: on ? 'var(--forest)' : 'transparent', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on && <Icon name="check" size={16} stroke={3} />}</span>
              </button>
            </li>
          );
        })}
        {!list.length && <li className="empty small">No hay cimas con ese nombre en el catálogo.</li>}
      </ul>
      <div style={{ position: 'sticky', bottom: -22, background: 'var(--bg)', paddingTop: 12 }}>
        <button className="btn block forest" onClick={onClose}>Listo · {selected.length} {selected.length === 1 ? 'cima' : 'cimas'}</button>
      </div>
    </Sheet>
  );
}
