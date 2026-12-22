import { NextRequest, NextResponse } from 'next/server';
import { HourlyForecastPoint, WeatherState } from '@/lib/types';

export const dynamic = 'force-dynamic';

function computeHourlyRisk(
  tempC: number,
  humidityPct: number,
  windKmh: number,
  rainMm: number
): number {
  const humFactor = Math.max(0, Math.min(100, (100 - humidityPct) * 1.15));
  const tempFactor = Math.max(0, Math.min(100, ((tempC - 8) / 30) * 100));
  const dryness = Math.max(4, Math.min(99, humFactor * 0.62 + tempFactor * 0.38 - Math.min(45, rainMm * 14)));
  const windFactor = Math.min(100, (windKmh / 45) * 100);
  return Math.round(Math.max(5, Math.min(99, dryness * 0.64 + windFactor * 0.36)));
}

function buildFallbackWeather(lat: number, lng: number, name?: string): WeatherState {
  const forecast24h: HourlyForecastPoint[] = [];
  for (let h = 0; h < 24; h += 2) {
    const t = 18 + Math.round(Math.sin(((h - 6) / 14) * Math.PI) * 7 * 10) / 10;
    const rh = Math.max(30, Math.min(92, Math.round(72 - Math.sin(((h - 6) / 14) * Math.PI) * 34)));
    const wind = Math.round(12 + Math.sin(((h - 7) / 14) * Math.PI) * 10);
    forecast24h.push({
      time: `${String(h).padStart(2, '0')}:00`,
      tempC: Math.max(12, t),
      humidityPct: rh,
      windKmh: Math.max(6, wind),
      rainMm: 0,
      solarWm2: h >= 6 && h <= 18 ? Math.round(Math.sin(((h - 6) / 12) * Math.PI) * 720) : 0,
      fireRisk: computeHourlyRisk(Math.max(12, t), rh, Math.max(6, wind), 0),
    });
  }
  return {
    temperatureC: 23.5,
    humidityPct: 44,
    windSpeedKmh: 19,
    windDirectionDeg: 245,
    precipitationMm: 0,
    visibilityPct: 86,
    cloudCoverPct: 32,
    source: 'simulated-override',
    locationLabel: `${name || 'Forest Sector'} (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
    timezone: 'Local',
    sunrise: '06:28',
    sunset: '18:05',
    peakFireStart: '12:00',
    peakFireEnd: '16:00',
    peakFireScore: 62,
    safeWindow: '04:00 – 08:00',
    updatedAt: new Date().toISOString(),
    forecast24h,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat') ?? 11.4102);
  const lng = Number(searchParams.get('lng') ?? 76.695);
  const labelName = searchParams.get('name') ?? '';
  const validLat = Number.isFinite(lat) ? lat : 11.4102;
  const validLng = Number.isFinite(lng) ? lng : 76.695;

  const apiUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${validLat.toFixed(4)}&longitude=${validLng.toFixed(4)}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,shortwave_radiation` +
    `&daily=sunrise,sunset&forecast_days=1&timezone=auto`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(apiUrl, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json(buildFallbackWeather(validLat, validLng, labelName), { status: 200 });
    }

    const data = await res.json();
    const cur = data?.current;
    if (!cur) {
      return NextResponse.json(buildFallbackWeather(validLat, validLng, labelName), { status: 200 });
    }

    const rh = Math.round(cur.relative_humidity_2m ?? 50);
    const cloud = Math.round(cur.cloud_cover ?? 30);
    const visibilityPct =
      rh >= 94 ? 32 : rh >= 86 ? 58 : Math.max(70, 100 - Math.round(cloud * 0.25));

    // Parse real local sunrise & sunset times (format "YYYY-MM-DDTHH:MM")
    const rawSunrise: string | undefined = data?.daily?.sunrise?.[0];
    const rawSunset: string | undefined = data?.daily?.sunset?.[0];
    const sunrise = rawSunrise ? rawSunrise.slice(11, 16) : '06:20';
    const sunset = rawSunset ? rawSunset.slice(11, 16) : '18:10';

    // Build 24-hour Fire Risk timeline (every 2 hours for clean chart + exact peak window)
    const hourly = data?.hourly;
    const allHours: HourlyForecastPoint[] = [];
    if (hourly?.time && Array.isArray(hourly.time)) {
      for (let i = 0; i < Math.min(24, hourly.time.length); i++) {
        const tempC = Math.round((hourly.temperature_2m?.[i] ?? 20) * 10) / 10;
        const windKmh = Math.round(hourly.wind_speed_10m?.[i] ?? 12);
        const humidityPct = Math.round(hourly.relative_humidity_2m?.[i] ?? 50);
        const rainMm = Number((hourly.precipitation?.[i] ?? 0).toFixed(1));
        const solarWm2 = Math.round(hourly.shortwave_radiation?.[i] ?? 0);
        allHours.push({
          time: String(hourly.time[i]).slice(11, 16),
          tempC,
          windKmh,
          humidityPct,
          rainMm,
          solarWm2,
          fireRisk: computeHourlyRisk(tempC, humidityPct, windKmh, rainMm),
        });
      }
    }

    // Find exact peak fire danger window (highest risk hour ± 1–2 hrs) & safest window
    let peakIdx = 13;
    let peakScore = -1;
    let safeIdx = 4;
    let safeScore = 999;
    allHours.forEach((pt, idx) => {
      if (pt.fireRisk > peakScore) {
        peakScore = pt.fireRisk;
        peakIdx = idx;
      }
      if (pt.fireRisk < safeScore) {
        safeScore = pt.fireRisk;
        safeIdx = idx;
      }
    });
    const peakStartIdx = Math.max(0, peakIdx - 1);
    const peakEndIdx = Math.min(23, peakIdx + 2);
    const peakFireStart = allHours[peakStartIdx]?.time ?? '13:00';
    const peakFireEnd = allHours[peakEndIdx]?.time ?? '16:00';
    const safeStart = allHours[Math.max(0, safeIdx - 1)]?.time ?? '04:00';
    const safeEnd = allHours[Math.min(23, safeIdx + 2)]?.time ?? '07:00';

    // Downsample to 12 points (2-hour steps) for crisp chart display
    const forecast24h = allHours.filter((_, i) => i % 2 === 0);

    const payload: WeatherState = {
      temperatureC: Math.round((cur.temperature_2m ?? 20) * 10) / 10,
      humidityPct: rh,
      windSpeedKmh: Math.round(cur.wind_speed_10m ?? 12),
      windDirectionDeg: Math.round(cur.wind_direction_10m ?? 240),
      precipitationMm: Number((cur.precipitation ?? 0).toFixed(1)),
      visibilityPct,
      cloudCoverPct: cloud,
      source: 'live-open-meteo',
      locationLabel: `${labelName || 'Selected Forest'} (${validLat.toFixed(2)}°, ${validLng.toFixed(2)}°)`,
      timezone: data?.timezone_abbreviation ?? data?.timezone ?? 'Local',
      sunrise,
      sunset,
      peakFireStart,
      peakFireEnd,
      peakFireScore: peakScore >= 0 ? peakScore : 40,
      safeWindow: `${safeStart} – ${safeEnd}`,
      updatedAt: new Date().toISOString(),
      forecast24h,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(buildFallbackWeather(validLat, validLng, labelName), { status: 200 });
  }
}
