import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TILE_ATTR, TILE_URL } from '../lib/tiles';
import type { TrackPoint } from '../lib/db';

export interface MapMarker { id: string; lat: number; lon: number; color: string; ring?: string; radius?: number; popup?: () => HTMLElement | string; onClick?: () => void }

interface Props {
  markers?: MapMarker[];
  tracks?: { id: string; segments: TrackPoint[][]; color?: string }[];
  center?: [number, number]; zoom?: number;
  fit?: 'markers' | 'tracks' | 'none';
  style?: React.CSSProperties; className?: string;
  me?: [number, number] | null;
  onReady?: (m: L.Map) => void;
  interactive?: boolean;
}

export function LeafletMap({ markers = [], tracks = [], center = [41.85, 1.75], zoom = 8, fit = 'none', style, className = 'map', me, onReady, interactive = true }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const meLayer = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { center, zoom, zoomControl: false, preferCanvas: true, dragging: interactive, scrollWheelZoom: interactive, touchZoom: interactive, doubleClickZoom: interactive, attributionControl: true });
    L.tileLayer(TILE_URL, { maxZoom: 18, maxNativeZoom: 16, minZoom: 6, attribution: TILE_ATTR }).addTo(m);
    if (interactive) L.control.zoom({ position: 'bottomright' }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    meLayer.current = L.layerGroup().addTo(m);
    map.current = m;
    onReady?.(m);
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current; if (!m || !g) return;
    g.clearLayers();
    const bounds = L.latLngBounds([]);
    for (const t of tracks) for (const seg of t.segments) {
      const ll = seg.map((p) => [p[0], p[1]] as [number, number]);
      L.polyline(ll, { color: '#FFFDF8', weight: 7, opacity: 0.9 }).addTo(g);
      L.polyline(ll, { color: t.color ?? '#A35F35', weight: 4 }).addTo(g);
      if (fit === 'tracks') ll.forEach((p) => bounds.extend(p));
    }
    for (const mk of markers) {
      const c = L.circleMarker([mk.lat, mk.lon], { radius: mk.radius ?? 8, color: mk.ring ?? '#FFFDF8', weight: mk.ring ? 2.5 : 3, fillColor: mk.color, fillOpacity: 1 }).addTo(g);
      if (mk.popup) c.bindPopup(mk.popup, { closeButton: false, minWidth: 200 });
      if (mk.onClick) c.on('click', mk.onClick);
      if (fit === 'markers') bounds.extend([mk.lat, mk.lon]);
    }
    if (fit !== 'none' && bounds.isValid() && !fitted.current) {
      fitted.current = true;
      m.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
    }
  }, [markers, tracks, fit]);

  useEffect(() => {
    const g = meLayer.current; if (!g) return;
    g.clearLayers();
    if (me) {
      L.circleMarker(me, { radius: 16, color: '#3D6B8C', weight: 0, fillColor: '#3D6B8C', fillOpacity: 0.2 }).addTo(g);
      L.circleMarker(me, { radius: 7, color: '#FFFDF8', weight: 3, fillColor: '#3D6B8C', fillOpacity: 1 }).addTo(g);
    }
  }, [me]);

  return <div ref={el} className={className} style={style} />;
}
