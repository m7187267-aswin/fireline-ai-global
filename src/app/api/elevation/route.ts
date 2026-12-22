import { NextRequest, NextResponse } from 'next/server';
import { GRID_COLS, GRID_ROWS, NILGIRIS_BOUNDS } from '@/lib/nilgirisData';

export const dynamic = 'force-dynamic';

// Cache keyed by rounded bounding box so switching between forests is instant
const demCache = new Map<string, { elevation: number[]; at: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

/**
 * Fetches real-world DEM elevations for ANY forest bounding box on Earth
 * from Open-Meteo Elevation API (10x10 = 100 real points) and bilinearly
 * interpolates onto the 64x64 simulation grid.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const south = Number(searchParams.get('south') ?? NILGIRIS_BOUNDS.south);
  const north = Number(searchParams.get('north') ?? NILGIRIS_BOUNDS.north);
  const west = Number(searchParams.get('west') ?? NILGIRIS_BOUNDS.west);
  const east = Number(searchParams.get('east') ?? NILGIRIS_BOUNDS.east);

  if (
    !Number.isFinite(south) ||
    !Number.isFinite(north) ||
    !Number.isFinite(west) ||
    !Number.isFinite(east) ||
    north <= south ||
    east <= west
  ) {
    return NextResponse.json({ source: 'offline-nilgiris-dem', elevation: null }, { status: 200 });
  }

  const key = `${south.toFixed(2)}_${north.toFixed(2)}_${west.toFixed(2)}_${east.toFixed(2)}`;
  const cached = demCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json({
      source: 'live-open-meteo-dem',
      elevation: cached.elevation,
      cached: true,
    });
  }

  const N = 10;
  const lats: string[] = [];
  const lngs: string[] = [];

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const lat = north - (r / (N - 1)) * (north - south);
      const lng = west + (c / (N - 1)) * (east - west);
      lats.push(lat.toFixed(4));
      lngs.push(lng.toFixed(4));
    }
  }

  const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lngs.join(',')}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({ source: 'offline-nilgiris-dem', elevation: null }, { status: 200 });
    }

    const data = await res.json();
    const coarse: number[] | undefined = data?.elevation;
    if (!Array.isArray(coarse) || coarse.length !== N * N) {
      return NextResponse.json({ source: 'offline-nilgiris-dem', elevation: null }, { status: 200 });
    }

    // Bilinear interpolation to GRID_ROWS x GRID_COLS
    const full = new Array<number>(GRID_ROWS * GRID_COLS);
    for (let r = 0; r < GRID_ROWS; r++) {
      const gy = (r / (GRID_ROWS - 1)) * (N - 1);
      const y0 = Math.floor(gy);
      const y1 = Math.min(N - 1, y0 + 1);
      const ty = gy - y0;

      for (let c = 0; c < GRID_COLS; c++) {
        const gx = (c / (GRID_COLS - 1)) * (N - 1);
        const x0 = Math.floor(gx);
        const x1 = Math.min(N - 1, x0 + 1);
        const tx = gx - x0;

        const v00 = coarse[y0 * N + x0];
        const v10 = coarse[y0 * N + x1];
        const v01 = coarse[y1 * N + x0];
        const v11 = coarse[y1 * N + x1];

        const top = v00 + (v10 - v00) * tx;
        const bot = v01 + (v11 - v01) * tx;
        full[r * GRID_COLS + c] = Math.round(top + (bot - top) * ty);
      }
    }

    demCache.set(key, { elevation: full, at: Date.now() });
    return NextResponse.json({
      source: 'live-open-meteo-dem',
      elevation: full,
      cached: false,
    });
  } catch {
    return NextResponse.json({ source: 'offline-nilgiris-dem', elevation: null }, { status: 200 });
  }
}
