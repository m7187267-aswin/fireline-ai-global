import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface SatelliteHotspot {
  lat: number;
  lng: number;
  brightness: number;
  confidence: string;
  acqTime: string;
  source: string;
}

/**
 * NASA FIRMS Live Satellite Active Fire Hotspots Endpoint.
 * Set env var NASA_FIRMS_MAP_KEY on Render/local to enable real VIIRS detections.
 * Never fabricates live satellite hits when no API key is configured.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const south = Number(searchParams.get('south') ?? 11.29);
  const north = Number(searchParams.get('north') ?? 11.5);
  const west = Number(searchParams.get('west') ?? 76.57);
  const east = Number(searchParams.get('east') ?? 76.81);

  const mapKey = process.env.NASA_FIRMS_MAP_KEY?.trim();
  if (!mapKey) {
    return NextResponse.json({
      configured: false,
      message: 'Set NASA_FIRMS_MAP_KEY environment variable to enable live NASA VIIRS satellite detections.',
      hotspots: [] as SatelliteHotspot[],
      checkedAt: new Date().toISOString(),
    });
  }

  // FIRMS area format: west,south,east,north
  const area = `${west.toFixed(3)},${south.toFixed(3)},${east.toFixed(3)},${north.toFixed(3)}`;
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(
    mapKey
  )}/VIIRS_SNPP_NRT/${area}/1`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({
        configured: true,
        error: `NASA FIRMS responded with HTTP ${res.status}`,
        hotspots: [] as SatelliteHotspot[],
        checkedAt: new Date().toISOString(),
      });
    }

    const csv = await res.text();
    const lines = csv.trim().split('\n');
    const hotspots: SatelliteHotspot[] = [];

    if (lines.length > 1) {
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const iLat = headers.indexOf('latitude');
      const iLng = headers.indexOf('longitude');
      const iBri = headers.indexOf('bright_ti4');
      const iConf = headers.indexOf('confidence');
      const iDate = headers.indexOf('acq_date');
      const iTime = headers.indexOf('acq_time');

      for (let i = 1; i < Math.min(lines.length, 40); i++) {
        const cols = lines[i].split(',');
        const lat = Number(cols[iLat]);
        const lng = Number(cols[iLng]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        hotspots.push({
          lat,
          lng,
          brightness: Math.round(Number(cols[iBri] ?? 320)),
          confidence: String(cols[iConf] ?? 'nominal'),
          acqTime: `${cols[iDate] ?? ''} ${cols[iTime] ?? ''}`.trim(),
          source: 'NASA VIIRS_SNPP_NRT',
        });
      }
    }

    return NextResponse.json({
      configured: true,
      hotspots,
      checkedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      configured: true,
      error: 'Unable to reach NASA FIRMS API right now.',
      hotspots: [] as SatelliteHotspot[],
      checkedAt: new Date().toISOString(),
    });
  }
}
