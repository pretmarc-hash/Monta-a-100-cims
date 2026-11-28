import Dexie, { type Table } from 'dexie';

export type PersonId = 'marc' | 'lara';
export const PEOPLE: { id: PersonId; name: string; color: string; soft: string; ink: string }[] = [
  { id: 'marc', name: 'Marc', color: '#7A8B5A', soft: '#E9EEDD', ink: '#46552C' },
  { id: 'lara', name: 'Lara', color: '#B5832F', soft: '#F4E8D2', ink: '#7A5418' },
];
export const personName = (id: PersonId) => PEOPLE.find((p) => p.id === id)!.name;

export interface Cim {
  id: string; name: string; comarca: string | null; zone: string | null; municipality: string | null;
  altitude: number | null; lat: number | null; lon: number | null; utmX: number | null; utmY: number | null;
  photo: string | null; url: string;
}

export interface Comment { who: PersonId; text: string; at: string }

export interface Excursion {
  id: string;
  title: string;
  date: string; // AAAA-MM-DD
  start?: string; end?: string; // HH:MM
  km?: number; up?: number; down?: number; durationMin?: number; maxAlt?: number;
  participants: PersonId[];
  peakIds: string[];
  description?: string;
  comments: Comment[];
  rating?: number;
  trackId?: string;
  coverPhotoId?: string;
  planId?: string;
  createdAt: string; updatedAt: string;
}

export interface Photo {
  id: string; excursionId: string; peakId?: string; caption?: string;
  kind: 'image' | 'video'; mime: string; blob: Blob; thumb?: Blob;
  takenAt: string; createdAt: string;
}

export type TrackPoint = [number, number, number | null, number | null]; // lat, lon, ele, tiempo (ms)
export interface Track {
  id: string; name: string; source: 'gps' | 'gpx'; points: TrackPoint[];
  km: number; up: number; down: number; maxAlt: number | null; durationMin: number | null; createdAt: string;
}

export interface Plan {
  id: string; date?: string; title: string; peakIds: string[]; notes?: string; trackId?: string;
  done: boolean; excursionId?: string; createdAt: string;
}

export interface PeakMeta { peakId: string; favorite?: boolean; difficulty?: 1 | 2 | 3; notes?: string }

export interface WeatherCache { peakId: string; fetchedAt: string; data: unknown }

export interface OfflineZone {
  id: string; name: string; lat: number; lon: number; radiusKm: number; tiles: number; failed: number; createdAt: string;
}

export interface Recording {
  id: 'current'; startedAt: number; state: 'recording' | 'paused';
  segments: TrackPoint[][]; pausedMs: number; pauseStartedAt?: number;
}

class CimsDB extends Dexie {
  excursions!: Table<Excursion, string>;
  photos!: Table<Photo, string>;
  tracks!: Table<Track, string>;
  plans!: Table<Plan, string>;
  peakMeta!: Table<PeakMeta, string>;
  weather!: Table<WeatherCache, string>;
  zones!: Table<OfflineZone, string>;
  recording!: Table<Recording, string>;
  constructor() {
    super('cims-el-nostre-cami');
    this.version(1).stores({
      excursions: 'id, date, *peakIds, *participants',
      photos: 'id, excursionId, peakId, takenAt',
      tracks: 'id',
      plans: 'id, date, done, *peakIds',
      peakMeta: 'peakId, favorite',
      weather: 'peakId',
      zones: 'id',
      recording: 'id',
    });
  }
}

export const db = new CimsDB();

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
export const nowIso = () => new Date().toISOString();
export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export async function requestPersistence() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* sin soporte */ }
}
