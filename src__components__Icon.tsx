const P: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9H3z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  peak: 'M2 20l7-12 4 6 3-4 6 10z',
  book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM9 8h6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  photo: 'M4 6h3l2-2h6l2 2h3v13H4zM12 16a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  chev: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  filter: 'M4 6h16M7 12h10M10 18h4',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z',
  locate: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  trophy: 'M8 4h8v5a4 4 0 01-8 0zM4 5h4v2a3 3 0 01-3 3M20 5h-4v2a3 3 0 003 3M12 13v4M8 21h8M9 17h6',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.7-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H3a2 2 0 110-4h.1a1.6 1.6 0 001.1-2.7l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 002.7-1.1V3a2 2 0 114 0v.1a1.6 1.6 0 002.7 1.1l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 001.1 2.7H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1.3z',
  gps: 'M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h4v16H7zM14 4h4v16h-4z',
  stop: 'M6 6h12v12H6z',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  'cloud-sun': 'M8 3v1M3.5 5.5l.7.7M2 10h1M12.5 6.2A4 4 0 004 9.5M7 19h10a4 4 0 00.5-8 6 6 0 00-11.4 1.6A3.3 3.3 0 007 19z',
  cloud: 'M7 19h10a4 4 0 00.5-8 6 6 0 00-11.4 1.6A3.3 3.3 0 007 19z',
  fog: 'M4 10h16M3 14h18M5 18h14M7 6h10',
  rain: 'M7 15h10a4 4 0 00.5-8 6 6 0 00-11.4 1.6A3.3 3.3 0 007 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3',
  snow: 'M12 2v20M4.9 6l14.2 12M4.9 18L19.1 6M9 3l3 3 3-3M9 21l3-3 3 3',
  storm: 'M7 14h10a4 4 0 00.5-8 6 6 0 00-11.4 1.6A3.3 3.3 0 007 14zM13 14l-3 5h4l-2 4',
  wind: 'M3 8h10a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v6h14v-6',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  check: 'M5 12l5 5 9-10',
};

export function Icon({ name, size = 22, stroke = 1.9, fill, label }: { name: string; size?: number; stroke?: number; fill?: boolean; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}>
      <path d={P[name] ?? ''} />
    </svg>
  );
}
