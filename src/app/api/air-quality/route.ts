import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface AirQualityResponse {
  usAqi: number;
  pm25: number;
  pm10: number;
  co: number;
  status: 'GOOD' | 'MODERATE' | 'SENSITIVE' | 'UNHEALTHY' | 'HAZARDOUS';
  source: 'live-open-meteo-aqi' | 'offline-baseline';
  updatedAt: string;
}

function classifyAqi(aqi: number): AirQualityResponse['status'] {
  if (aqi <= 50) return 'GOOD';
  if (aqi <= 100) return 'MODERATE';
  if (aqi <= 150) return 'SENSITIVE';
  if (aqi <= 200) return 'UNHEALTHY';
  return 'HAZARDOUS';
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat') ?? 11.4102);
  const lng = Number(searchParams.get('lng') ?? 76.695);
  const validLat = Number.isFinite(lat) ? lat : 11.4102;
  const validLng = Number.isFinite(lng) ? lng : 76.695;

  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${validLat.toFixed(4)}&longitude=${validLng.toFixed(4)}` +
    `&current=us_aqi,pm2_5,pm10,carbon_monoxide&timezone=auto`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const cur = data?.current;
      if (cur) {
        const usAqi = Math.round(cur.us_aqi ?? 38);
        const payload: AirQualityResponse = {
          usAqi,
          pm25: Number((cur.pm2_5 ?? 9.5).toFixed(1)),
          pm10: Number((cur.pm10 ?? 16.2).toFixed(1)),
          co: Math.round(cur.carbon_monoxide ?? 180),
          status: classifyAqi(usAqi),
          source: 'live-open-meteo-aqi',
          updatedAt: new Date().toISOString(),
        };
        return NextResponse.json(payload);
      }
    }
  } catch {
    // Fallback below
  }

  return NextResponse.json<AirQualityResponse>({
    usAqi: 42,
    pm25: 10.4,
    pm10: 18.0,
    co: 195,
    status: 'GOOD',
    source: 'offline-baseline',
    updatedAt: new Date().toISOString(),
  });
}
