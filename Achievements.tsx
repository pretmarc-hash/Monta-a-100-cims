import { useData } from '../lib/useData';
import { computeAchievements } from '../lib/achievements';
import { dateShort, n0 } from '../lib/format';
import { Icon } from '../components/Icon';

export default function Achievements() {
  const { catalog, excursions } = useData();
  if (!catalog) return <div className="page muted">Cargando…</div>;
  const list = computeAchievements(excursions, catalog.byId);
  const got = list.filter((a) => a.unlockedAt).length;
  const groups = [...new Set(list.map((a) => a.group))];
  return (
    <div className="page">
      <div className="eyebrow">{got} de {list.length} conseguidos</div>
      <h1>Logros</h1>
      <p className="small muted" style={{ marginTop: 4 }}>Se desbloquean solos con vuestras excursiones (contando lo que ha hecho cualquiera de los dos).</p>
      {groups.map((g) => (
        <section key={g} className="section">
          <h2>{g}</h2>
          <div className="col" style={{ gap: 8 }}>
            {list.filter((a) => a.group === g).map((a) => (
              <div key={a.id} className="ach" style={{ opacity: a.unlockedAt ? 1 : 0.75 }}>
                <div className="medal" style={{ background: a.unlockedAt ? 'var(--forest)' : 'var(--sand)', color: a.unlockedAt ? '#FFFDF8' : 'var(--muted)' }}><Icon name={a.unlockedAt ? 'trophy' : 'peak'} size={22} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{a.title}</div>
                  <div className="tiny muted">{a.detail}</div>
                  {!a.unlockedAt && <div className="progressbar" style={{ marginTop: 6 }}><div style={{ width: `${(a.progress / a.goal) * 100}%`, background: 'var(--moss)' }} /></div>}
                </div>
                <div className="tiny" style={{ fontWeight: 700, textAlign: 'right', color: a.unlockedAt ? 'var(--forest)' : 'var(--muted)' }}>{a.unlockedAt ? dateShort(a.unlockedAt) : `${n0(a.progress)}/${n0(a.goal)}`}</div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
