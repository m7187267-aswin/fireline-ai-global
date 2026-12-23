import { GRID_COLS, GRID_ROWS } from './nilgirisData';
import type { AirQualityResponse } from '@/app/api/air-quality/route';
import type { ForestLocation, GeoBounds, HourlyForecastPoint, WeatherState } from './types';

function computeHourlyRisk(
  tempC: number,
  humidityPct: number,
  windKmh: number,
  rainMm: number
): number {
  const humFactor = Math.max(0, Math.min(100, (100 - humidityPct) * 1.15));
  const tempFactor = Math.max(0, Math.min(100, ((tempC - 8) / 30) * 100));
  const dryness = Math.max(
    4,
    Math.min(99, humFactor * 0.62 + tempFactor * 0.38 - Math.min(45, rainMm * 14))
  );
  const windFactor = Math.min(100, (windKmh / 45) * 100);
  return Math.round(Math.max(5, Math.min(99, dryness * 0.64 + windFactor * 0.36)));
}

function classifyAqi(aqi: number): AirQualityResponse['status'] {
  if (aqi <= 50) return 'GOOD';
  if (aqi <= 100) return 'MODERATE';
  if (aqi <= 150) return 'SENSITIVE';
  if (aqi <= 200) return 'UNHEALTHY';
  return 'HAZARDOUS';
}

function buildBiomeFallbackWeather(forest: ForestLocation): WeatherState {
  // Honest biome-aware offline baseline (never falsely flags tropical rainforest as HIGH FIRE RISK)
  const presets: Record<
    ForestLocation['biome'],
    { tempC: number; rh: number; wind: number; rain: number }
  > = {
    tropical: { tempC: 27, rh: 84, wind: 7, rain: 0.4 },
    mangrove: { tempC: 28, rh: 82, wind: 9, rain: 0.2 },
    montane: { tempC: 19, rh: 56, wind: 8, rain: 0 },
    temperate: { tempC: 18, rh: 60, wind: 10, rain: 0 },
    boreal: { tempC: 12, rh: 64, wind: 11, rain: 0 },
    savanna: { tempC: 29, rh: 46, wind: 12, rain: 0 },
  };
  const p = presets[forest.biome] ?? presets.montane;
  return {
    temperatureC: p.tempC,
    humidityPct: p.rh,
    windSpeedKmh: p.wind,
    windDirectionDeg: 220,
    precipitationMm: p.rain,
    visibilityPct: 86,
    cloudCoverPct: 35,
    source: 'simulated-override',
    locationLabel: `${forest.name} (Offline Estimate)`,
    timezone: 'Local',
    sunrise: '06:25',
    sunset: '18:05',
    peakFireStart: '12:00',
    peakFireEnd: '15:00',
    peakFireScore: computeHourlyRisk(p.tempC + 3, Math.max(30, p.rh - 12), p.wind + 3, p.rain),
    safeWindow: '04:00 – 07:00',
    updatedAt: new Date().toISOString(),
  };
}

function parseOpenMeteoWeather(data: Record<string, unknown>, forest: ForestLocation): WeatherState | null {
  const cur = data?.current as Record<string, number> | undefined;
  if (!cur) return null;

  const rh = Math.round(cur.relative_humidity_2m ?? 50);
  const cloud = Math.round(cur.cloud_cover ?? 30);
  const visibilityPct =
    rh >= 94 ? 32 : rh >= 86 ? 58 : Math.max(70, 100 - Math.round(cloud * 0.25));

  const daily = data?.daily as { sunrise?: string[]; sunset?: string[] } | undefined;
  const sunrise = daily?.sunrise?.[0] ? daily.sunrise[0].slice(11, 16) : '06:20';
  const sunset = daily?.sunset?.[0] ? daily.sunset[0].slice(11, 16) : '18:10';

  const hourly = data?.hourly as
    | {
        time?: string[];
        temperature_2m?: number[];
        wind_speed_10m?: number[];
        relative_humidity_2m?: number[];
        precipitation?: number[];
        shortwave_radiation?: number[];
      }
    | undefined;

  const allHours: HourlyForecastPoint[] = [];
  if (hourly?.time && Array.isArray(hourly.time)) {
    for (let i = 0; i < Math.min(24, hourly.time.length); i++) {
      const tempC = Math.round((hourly.temperature_2m?.[i] ?? 20) * 10) / 10;
      const windKmh = Math.round(hourly.wind_speed_10m?.[i] ?? 10);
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

  return {
    temperatureC: Math.round((cur.temperature_2m ?? 20) * 10) / 10,
    humidityPct: rh,
    windSpeedKmh: Math.round(cur.wind_speed_10m ?? 10),
    windDirectionDeg: Math.round(cur.wind_direction_10m ?? 220),
    precipitationMm: Number((cur.precipitation ?? 0).toFixed(1)),
    visibilityPct,
    cloudCoverPct: cloud,
    source: 'live-open-meteo',
    locationLabel: `${forest.name} (${forest.lat.toFixed(2)}°, ${forest.lng.toFixed(2)}°)`,
    timezone: String(data?.timezone_abbreviation ?? data?.timezone ?? 'Local'),
    sunrise,
    sunset,
    peakFireStart: allHours[Math.max(0, peakIdx - 1)]?.time ?? '13:00',
    peakFireEnd: allHours[Math.min(23, peakIdx + 2)]?.time ?? '16:00',
    peakFireScore: peakScore >= 0 ? peakScore : 35,
    safeWindow: `${allHours[Math.max(0, safeIdx - 1)]?.time ?? '04:00'} – ${
      allHours[Math.min(23, safeIdx + 2)]?.time ?? '07:00'
    }`,
    updatedAt: new Date().toISOString(),
    forecast24h: allHours.filter((_, i) => i % 2 === 0),
  };
}

/**
 * Fetches LIVE real-world weather directly from the user's browser first
 * (avoids Render shared-IP rate limiting!) and falls back to /api/weather.
 */
export async function fetchLiveWeatherClient(forest: ForestLocation): Promise<WeatherState> {
  const directUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${forest.lat.toFixed(4)}&longitude=${forest.lng.toFixed(4)}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,shortwave_radiation` +
    `&daily=sunrise,sunset&forecast_days=1&timezone=auto`;

  try {
    const res = await fetch(directUrl, { cache: 'no-store' });
    if (res.ok) {
      const parsed = parseOpenMeteoWeather(await res.json(), forest);
      if (parsed) return parsed;
    }
  } catch {
    // Try server proxy fallback
  }

  try {
    const res = await fetch(
      `/api/weather?lat=${forest.lat}&lng=${forest.lng}&name=${encodeURIComponent(forest.name)}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data: WeatherState = await res.json();
      if (data.source === 'live-open-meteo') return data;
    }
  } catch {
    // Use honest biome fallback below
  }

  return buildBiomeFallbackWeather(forest);
}

/**
 * Fetches LIVE real-world Air Quality directly from user's browser first.
 */
export async function fetchLiveAirQualityClient(forest: ForestLocation): Promise<AirQualityResponse> {
  const directUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${forest.lat.toFixed(4)}&longitude=${forest.lng.toFixed(4)}` +
    `&current=us_aqi,pm2_5,pm10,carbon_monoxide&timezone=auto`;

  try {
    const res = await fetch(directUrl, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const cur = data?.current;
      if (cur) {
        const usAqi = Math.round(cur.us_aqi ?? 36);
        return {
          usAqi,
          pm25: Number((cur.pm2_5 ?? 8.2).toFixed(1)),
          pm10: Number((cur.pm10 ?? 14.5).toFixed(1)),
          co: Math.round(cur.carbon_monoxide ?? 180),
          status: classifyAqi(usAqi),
          source: 'live-open-meteo-aqi',
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Try server proxy fallback
  }

  try {
    const res = await fetch(`/api/air-quality?lat=${forest.lat}&lng=${forest.lng}`, {
      cache: 'no-store',
    });
    if (res.ok) return await res.json();
  } catch {
    // Fallback below
  }

  return {
    usAqi: 36,
    pm25: 8.5,
    pm10: 14.0,
    co: 185,
    status: 'GOOD',
    source: 'offline-baseline',
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Fetches real DEM elevations directly from Open-Meteo Elevation API in the browser
 * (avoids Render shared-IP rate limiting!) and bilinearly interpolates to 64x64.
 */
const demClientCache = new Map<string, number[]>();

export async function fetchLiveElevationClient(bounds: GeoBounds): Promise<number[] | undefined> {
  const key = `${bounds.south.toFixed(2)}_${bounds.north.toFixed(2)}_${bounds.west.toFixed(2)}_${bounds.east.toFixed(2)}`;
  const hit = demClientCache.get(key);
  if (hit) return hit;

  const N = 10;
  const lats: string[] = [];
  const lngs: string[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      lats.push((bounds.north - (r / (N - 1)) * (bounds.north - bounds.south)).toFixed(4));
      lngs.push((bounds.west + (c / (N - 1)) * (bounds.east - bounds.west)).toFixed(4));
    }
  }

  try {
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lngs.join(',')}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const coarse: number[] | undefined = data?.elevation;
      if (Array.isArray(coarse) && coarse.length === N * N) {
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
            const top = coarse[y0 * N + x0] + (coarse[y0 * N + x1] - coarse[y0 * N + x0]) * tx;
            const bot = coarse[y1 * N + x0] + (coarse[y1 * N + x1] - coarse[y1 * N + x0]) * tx;
            full[r * GRID_COLS + c] = Math.round(top + (bot - top) * ty);
          }
        }
        demClientCache.set(key, full);
        return full;
      }
    }
  } catch {
    // Try server proxy fallback
  }

  try {
    const res = await fetch(
      `/api/elevation?south=${bounds.south}&north=${bounds.north}&west=${bounds.west}&east=${bounds.east}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data: { elevation?: number[] | null } = await res.json();
      if (Array.isArray(data.elevation) && data.elevation.length === GRID_ROWS * GRID_COLS) {
        demClientCache.set(key, data.elevation);
        return data.elevation;
      }
    }
  } catch {
    // Use offline analytical DEM
  }
  return undefined;
}
