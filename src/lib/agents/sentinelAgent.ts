import { SentinelReport, WeatherState } from '../types';

const COMPASS_LABELS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
];

export function degToCompass(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  return COMPASS_LABELS[Math.round(norm / 22.5) % 16];
}

/**
 * Sentinel Agent — Environmental Intelligence & Real-Time Monitoring
 * Analyzes real-world Open-Meteo telemetry (or operator overrides) to compute
 * Fire Weather Index (FWI), Fuel Dryness Index, wind push vector, and anomalies.
 */
export function runSentinelAgent(
  weather: WeatherState,
  previousWeather?: WeatherState | null
): SentinelReport {
  // Meteorological wind direction = direction blowing FROM.
  // Fire is pushed toward the OPPOSITE direction (+180 deg).
  const pushDeg = (weather.windDirectionDeg + 180) % 360;
  const pushRad = (pushDeg * Math.PI) / 180;
  // Grid coords: +dx = East (+col), +dy = South (+row)
  const dx = Math.sin(pushRad);
  const dy = -Math.cos(pushRad);

  // Fuel Dryness Index (0..100) from humidity, temperature, precipitation, and fog
  const humidityFactor = Math.max(0, Math.min(100, (100 - weather.humidityPct) * 1.15));
  const tempFactor = Math.max(0, Math.min(100, ((weather.temperatureC - 8) / 28) * 100));
  const rainDamp = Math.min(45, weather.precipitationMm * 14);
  const fogDamp = weather.visibilityPct < 45 ? (45 - weather.visibilityPct) * 0.35 : 0;
  const drynessIndex = Math.round(
    Math.max(4, Math.min(99, humidityFactor * 0.62 + tempFactor * 0.38 - rainDamp - fogDamp))
  );

  // Fire Weather Index (0..100) combining dryness + wind speed
  const windFactor = Math.min(100, (weather.windSpeedKmh / 45) * 100);
  const fwi = Math.round(Math.max(5, Math.min(100, drynessIndex * 0.64 + windFactor * 0.36)));

  let riskLevel: SentinelReport['riskLevel'] = 'LOW';
  if (fwi >= 72) riskLevel = 'EXTREME';
  else if (fwi >= 52) riskLevel = 'HIGH';
  else if (fwi >= 32) riskLevel = 'MODERATE';

  const anomalies: string[] = [];
  if (weather.windSpeedKmh >= 26) {
    anomalies.push(`High wind alert (${weather.windSpeedKmh} km/h pushing ${degToCompass(pushDeg)})`);
  }
  if (weather.humidityPct <= 35) {
    anomalies.push(`Critical low humidity (${weather.humidityPct}% RH) — rapid fine-fuel curing`);
  }
  if (weather.temperatureC >= 26) {
    anomalies.push(`Elevated Nilgiris plateau temp (${weather.temperatureC}°C)`);
  }
  const fogAdvisory = weather.visibilityPct <= 45;
  if (fogAdvisory) {
    anomalies.push(`Dense Fog Advisory (${weather.visibilityPct}% visibility) — UAV & road slowdown`);
  }

  if (previousWeather) {
    const dWind = weather.windSpeedKmh - previousWeather.windSpeedKmh;
    const rawDirDiff = Math.abs(weather.windDirectionDeg - previousWeather.windDirectionDeg);
    const dirDiff = Math.min(rawDirDiff, 360 - rawDirDiff);
    if (dWind >= 8) {
      anomalies.push(`Wind surge detected: +${Math.round(dWind)} km/h`);
    }
    if (dirDiff >= 30) {
      anomalies.push(`Wind direction shift: ${Math.round(dirDiff)}° swing detected`);
    }
    if (weather.humidityPct - previousWeather.humidityPct <= -12) {
      anomalies.push(`Sudden humidity drop: ${Math.round(weather.humidityPct - previousWeather.humidityPct)}% RH`);
    }
  }

  const sourceTag =
    weather.source === 'live-open-meteo' ? 'Live Open-Meteo feed' : 'Simulated override';
  const summary =
    `${sourceTag} for ${weather.locationLabel}: ${weather.temperatureC}°C, ${weather.humidityPct}% RH, ` +
    `wind ${weather.windSpeedKmh} km/h from ${degToCompass(weather.windDirectionDeg)} ` +
    `(pushing ${degToCompass(pushDeg)}). FWI ${fwi}/100 (${riskLevel}), Dryness ${drynessIndex}/100.`;

  return {
    fwi,
    drynessIndex,
    riskLevel,
    anomalies,
    windVector: { dx, dy, label: degToCompass(pushDeg) },
    fogAdvisory,
    summary,
  };
}
