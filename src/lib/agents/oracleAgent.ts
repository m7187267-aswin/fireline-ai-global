import {
  FUEL_METADATA,
  cellToLatLng,
  findNearestLandmark,
} from '../nilgirisData';
import {
  OracleReport,
  RiskZone,
  SentinelReport,
  TerrainGrid,
  WeatherState,
} from '../types';

/**
 * Oracle Agent — Predictive AI & Spatial Ignition Risk Modelling
 * Scores every grid cell (0..100) using slope steepness, fuel flammability,
 * wind exposure, live dryness from Sentinel, and biotic/settlement proximity.
 */
export function runOracleAgent(
  grid: TerrainGrid,
  weather: WeatherState,
  sentinel: SentinelReport
): OracleReport {
  const { rows, cols, elevation, slopeDeg, fuel, bioticPressure } = grid;
  const total = rows * cols;
  const riskGrid = new Array<number>(total).fill(0);
  const candidates: RiskZone[] = [];

  const drynessNorm = sentinel.drynessIndex / 100;
  const windNorm = Math.min(1, weather.windSpeedKmh / 40);

  let sum = 0;
  let highCount = 0;
  let landCount = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const f = fuel[idx];
      const meta = FUEL_METADATA[f];

      if (f === 'water') {
        riskGrid[idx] = 0;
        continue;
      }

      landCount++;
      const slopeNorm = Math.min(1, slopeDeg[idx] / 35);
      // Higher elevation ridges slightly more wind-exposed in Nilgiris
      const elevNorm = Math.min(
        1,
        Math.max(0, (elevation[idx] - grid.elevationMin) / Math.max(1, grid.elevationMax - grid.elevationMin))
      );

      // Weighted spatial risk score (physics + biotic pressure + live weather)
      const raw =
        (meta.riskWeight * 0.42 +
          drynessNorm * 0.28 +
          slopeNorm * 0.14 +
          windNorm * (0.06 + elevNorm * 0.04) +
          bioticPressure[idx] * 0.06) *
        100;

      const score = Math.round(Math.max(4, Math.min(99, raw)));
      riskGrid[idx] = score;
      sum += score;
      if (score >= 65) highCount++;

      // Sample spaced candidate hotspots so top 5 are distinct regions
      if (r % 3 === 1 && c % 3 === 1 && f !== 'urban') {
        const [lat, lng] = cellToLatLng(r, c, grid.bounds);
        const lm = findNearestLandmark(lat, lng, grid.landmarks);
        candidates.push({
          rank: 0,
          row: r,
          col: c,
          lat,
          lng,
          score,
          nearestLandmark: lm.name,
          fuel: f,
          elevationM: elevation[idx],
          slopeDeg: slopeDeg[idx],
          reason: buildRiskReason(f, slopeDeg[idx], sentinel.drynessIndex, bioticPressure[idx]),
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const topZones: RiskZone[] = [];
  for (const cand of candidates) {
    if (topZones.length >= 5) break;
    const tooClose = topZones.some(
      (z) => Math.hypot(z.row - cand.row, z.col - cand.col) < 9
    );
    if (!tooClose) {
      topZones.push({ ...cand, rank: topZones.length + 1 });
    }
  }

  const meanRisk = landCount > 0 ? Math.round(sum / landCount) : 0;
  const highRiskPct = landCount > 0 ? Math.round((highCount / landCount) * 100) : 0;

  const summary =
    topZones.length > 0
      ? `Mapped ${landCount.toLocaleString()} terrain cells across ${grid.regionName}. Mean ignition risk ${meanRisk}/100 ` +
        `(${highRiskPct}% elevated). Peak hotspot near ${topZones[0].nearestLandmark} (${topZones[0].score}/100, ${FUEL_METADATA[topZones[0].fuel].label}).`
      : 'Risk grid initialized.';

  return {
    riskGrid,
    topZones,
    meanRisk,
    highRiskPct,
    summary,
  };
}

function buildRiskReason(
  fuel: TerrainGrid['fuel'][number],
  slopeDeg: number,
  dryness: number,
  biotic: number
): string {
  const parts: string[] = [];
  if (fuel === 'eucalyptus') parts.push('oil-rich eucalyptus fuel');
  else if (fuel === 'grassland') parts.push('fast-curing dry grass');
  else if (fuel === 'shola') parts.push('shola forest edge');
  if (slopeDeg >= 16) parts.push(`steep ${slopeDeg}° slope`);
  if (dryness >= 60) parts.push('high dryness');
  if (biotic >= 0.45) parts.push('near roads/settlement');
  return parts.length > 0 ? parts.join(' + ') : 'elevated terrain exposure';
}
