import { NextRequest, NextResponse } from 'next/server';
import { GLOBAL_FOREST_PRESETS, inferBiomeFromLat } from '@/lib/nilgirisData';
import { ForestLocation } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') ?? '').trim();
  if (!q) {
    return NextResponse.json({ results: GLOBAL_FOREST_PRESETS.slice(0, 8) });
  }

  const lower = q.toLowerCase();
  const presetMatches = GLOBAL_FOREST_PRESETS.filter(
    (f) =>
      f.name.toLowerCase().includes(lower) ||
      f.region.toLowerCase().includes(lower) ||
      f.country.toLowerCase().includes(lower)
  );

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=8&language=en&format=json`;
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({ results: presetMatches });
    }

    const data = await res.json();
    const apiResults: ForestLocation[] = Array.isArray(data?.results)
      ? data.results.map(
          (r: {
            id?: number;
            name: string;
            admin1?: string;
            country?: string;
            latitude: number;
            longitude: number;
          }) => ({
            id: `geo-${r.id ?? `${r.latitude}-${r.longitude}`}`,
            name: r.name,
            region: r.admin1 ?? '',
            country: r.country ?? 'Global',
            lat: Number(r.latitude.toFixed(4)),
            lng: Number(r.longitude.toFixed(4)),
            biome: inferBiomeFromLat(r.latitude),
            description: `${r.admin1 ? r.admin1 + ', ' : ''}${r.country ?? ''}`.trim(),
          })
        )
      : [];

    // Merge curated presets first, then deduplicate API results
    const merged: ForestLocation[] = [...presetMatches];
    for (const item of apiResults) {
      const dup = merged.some(
        (m) => Math.hypot(m.lat - item.lat, m.lng - item.lng) < 0.15
      );
      if (!dup) merged.push(item);
    }

    return NextResponse.json({ results: merged.slice(0, 8) });
  } catch {
    return NextResponse.json({ results: presetMatches });
  }
}
