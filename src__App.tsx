import { useState } from 'react';
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Icon } from './components/Icon';
import { Sheet, ToastHost } from './components/ui';
import Home from './pages/Home';
import Peaks from './pages/Peaks';
import PeakDetail from './pages/PeakDetail';
import LogExcursion from './pages/LogExcursion';
import Diary from './pages/Diary';
import ExcursionDetail from './pages/ExcursionDetail';
import Memories from './pages/Memories';
import MapPage from './pages/MapPage';
import Stats from './pages/Stats';
import Achievements from './pages/Achievements';
import Plans from './pages/Plans';
import PlanEdit from './pages/PlanEdit';
import Record from './pages/Record';
import Settings from './pages/Settings';
import Summary from './pages/Summary';

function NewSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const go = (to: string) => { onClose(); nav(to); };
  return (
    <Sheet open={open} onClose={onClose} title="Nueva excursión">
      <div className="col">
        <button className="btn block" onClick={() => go('/registrar')}><Icon name="edit" size={20} />Registrar a mano</button>
        <button className="btn block forest" onClick={() => go('/grabar')}><Icon name="gps" size={20} />Grabar recorrido con GPS</button>
        <button className="btn block ghost" onClick={() => go('/registrar?gpx=1')}><Icon name="upload" size={20} />Importar un GPX (Wikiloc, reloj…)</button>
        <button className="btn block secondary" onClick={() => go('/planes/nuevo')}><Icon name="calendar" size={20} />Planificar una excursión</button>
      </div>
    </Sheet>
  );
}

const SIDE = [
  ['/', 'home', 'Inicio'], ['/mapa', 'map', 'Mapa'], ['/cumbres', 'peak', 'Cumbres'], ['/diario', 'book', 'Diario'],
  ['/estadisticas', 'chart', 'Estadísticas'], ['/recuerdos', 'photo', 'Recuerdos'], ['/planes', 'calendar', 'Próximas aventuras'], ['/logros', 'trophy', 'Logros'], ['/ajustes', 'settings', 'Copias y ajustes'],
] as const;

function Shell() {
  const [sheet, setSheet] = useState(false);
  return (
    <div className="app">
      <nav className="side" aria-label="Secciones">
        <div className="brand">100 Cims<div className="eyebrow" style={{ fontFamily: 'var(--sans)', letterSpacing: '.1em' }}>El nostre camí</div></div>
        {SIDE.map(([to, icon, label]) => <NavLink key={to} to={to} end={to === '/'}><Icon name={icon} size={20} />{label}</NavLink>)}
        <button className="btn" style={{ marginTop: 16 }} onClick={() => setSheet(true)}><Icon name="plus" size={20} />Registrar excursión</button>
      </nav>
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cumbres" element={<Peaks />} />
          <Route path="/cumbres/:id" element={<PeakDetail />} />
          <Route path="/registrar" element={<LogExcursion />} />
          <Route path="/excursion/:id/editar" element={<LogExcursion />} />
          <Route path="/diario" element={<Diary />} />
          <Route path="/excursion/:id" element={<ExcursionDetail />} />
          <Route path="/recuerdos" element={<Memories />} />
          <Route path="/mapa" element={<MapPage />} />
          <Route path="/estadisticas" element={<Stats />} />
          <Route path="/logros" element={<Achievements />} />
          <Route path="/planes" element={<Plans />} />
          <Route path="/planes/:id" element={<PlanEdit />} />
          <Route path="/grabar" element={<Record />} />
          <Route path="/ajustes" element={<Settings />} />
          <Route path="/resumen" element={<Summary />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <nav className="nav" aria-label="Navegación principal">
        <NavLink to="/" end><Icon name="home" />Inicio</NavLink>
        <NavLink to="/mapa"><Icon name="map" />Mapa</NavLink>
        <button className="fab" aria-label="Registrar excursión" onClick={() => setSheet(true)}><Icon name="plus" size={28} stroke={2.4} /></button>
        <NavLink to="/cumbres"><Icon name="peak" />Cumbres</NavLink>
        <NavLink to="/diario"><Icon name="book" />Diario</NavLink>
      </nav>
      <NewSheet open={sheet} onClose={() => setSheet(false)} />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return <HashRouter><Shell /></HashRouter>;
}
