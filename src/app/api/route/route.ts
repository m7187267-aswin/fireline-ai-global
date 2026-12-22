import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Fetches real road-network evacuation coordinates using the free public OSRM API.
 * Falls back cleanly to a direct upwind route if deep off-road or offline.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fromLat = Number(searchParams.get('fromLat'));
  const fromLng = Number(searchParams.get('fromLng'));
  const toLat = Number(searchParams.get('toLat'));
  const toLng = Number(searchParams.get('toLng'));

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLng)
  ) {
    return NextResponse.json({ source: 'fallback', coords: [], distanceKm: 0, durationMin: 0 });
  }

  const url = `https://router.project-osrm.org/route/v1/driving/${fromLng.toFixed(
    5
  )},${fromLat.toFixed(5)};${toLng.toFixed(5)},${toLat.toFixed(5)}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      const rawCoords: [number, number][] | undefined = route?.geometry?.coordinates;
      if (Array.isArray(rawCoords) && rawCoords.length >= 2) {
        // OSRM returns [lng, lat] -> convert to Leaflet [lat, lng]
        const coords: [number, number][] = rawCoords.map(([lng, lat]) => [lat, lng]);
        return NextResponse.json({
          source: 'osrm-road-network',
          coords,
          distanceKm: +(Number(route.distance ?? 0) / 1000).toFixed(1),
          durationMin: Math.max(1, Math.round(Number(route.duration ?? 0) / 60)),
        });
      }
    }
  } catch {
    // Graceful fallback below
  }

  return NextResponse.json({
    source: 'direct-fallback',
    coords: [
      [fromLat, fromLng],
      [toLat, toLng],
    ] as [number, number][],
    distanceKm: 0,
    durationMin: 0,
  });
}
