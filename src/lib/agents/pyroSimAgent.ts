import {
  FUEL_METADATA,
  cellToLatLng,
  haversineKm,
  latLngToCell,
} from '../nilgirisData';
import {
  SentinelReport,
  SimulationStep,
  TerrainGrid,
  WeatherState,
} from '../types';

export const SIMULATION_STEPS = 12; // 12 * 15 min = 180 min (3 hours)
export const STEP_MINUTES = 15;

// 8-connected neighbor offsets: [dRow, dCol, distFactor]
const NEIGHBORS: [number, number, number][] = [
  [-1, 0, 1.0],
  [1, 0, 1.0],
  [0, -1, 1.0],
  [0, 1, 1.0],
  [-1, -1, 1.414],
  [-1, 1, 1.414],
  [1, -1, 1.414],
  [1, 1, 1.414],
];

// Deterministic hash so uncontained & contained simulations are directly comparable
function detRand(step: number, row: number, col: number, seed = 1): number {
  const n = Math.sin(step * 91.7 + row * 127.1 + col * 311.7 + seed * 53.3) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * PyroSim Agent — Physics-Based 2D Cellular Automata Fire Spread Engine
 * Models Rothermel-inspired spread dynamics:
 *   - Wind vector alignment (exponential boost downwind)
 *   - Uphill terrain slope factor (fire races uphill, slows downhill)
 *   - Nilgiris fuel flammability & live moisture/fog damping
 *   - Natural barriers (water bodies) & AI-placed Fireline breaks
 */
export function runPyroSimAgent(
  grid: TerrainGrid,
  weather: WeatherState,
  sentinel: SentinelReport,
  ignitions: { lat: number; lng: number }[],
  firelineIndices?: Set<number>,
  firelineActivateStep = 2 // fireline completes building by t+30m (step 2)
): SimulationStep[] {
  const { rows, cols, elevation, fuel, cellAreaHa } = grid;
  const total = rows * cols;
  const steps: SimulationStep[] = [];

  const burnState = new Uint8Array(total); // 0=unburned, 1=burning, 2=burned, 3=fireline
  const burnAge = new Uint8Array(total);
  const intensity = new Float32Array(total);

  // Seed initial ignition cells
  for (const ig of ignitions) {
    const { row, col } = latLngToCell(ig.lat, ig.lng, grid.bounds);
    const idx = row * cols + col;
    if (fuel[idx] !== 'water') {
      burnState[idx] = 1;
      burnAge[idx] = 0;
      intensity[idx] = Math.min(1, 0.72 + FUEL_METADATA[fuel[idx]].fuelLoad * 0.25);
    }
  }

  // Normalized wind push direction vector
  const wdx = sentinel.windVector.dx;
  const wdy = sentinel.windVector.dy;
  const windFactorBase = 0.045 * weather.windSpeedKmh; // exponential scaling
  const moistureDamp = Math.max(0.32, 1.25 - weather.humidityPct / 115);
  const rainDamp = Math.max(0.18, 1 - weather.precipitationMm * 0.14);
  const fogDamp = weather.visibilityPct < 45 ? 0.84 : 1.0;

  // Approximate horizontal step in meters per cell
  const cellDistM = 400;

  for (let s = 0; s <= SIMULATION_STEPS; s++) {
    // Activate AI fireline barrier once response crew arrives & cuts break
    if (firelineIndices && s >= firelineActivateStep) {
      firelineIndices.forEach((fIdx) => {
        if (burnState[fIdx] === 0) {
          burnState[fIdx] = 3; // reinforced firebreak
        }
      });
    }

    // Tally stats & threatened settlements for this step
    let activeCells = 0;
    let burnedCells = 0;
    let lineCells = 0;
    const threatenedSet = new Set<string>();

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const st = burnState[idx];
        if (st === 1) {
          activeCells++;
          burnedCells++;
        } else if (st === 2) {
          burnedCells++;
        } else if (st === 3) {
          lineCells++;
        }

        if (st === 1 || st === 2) {
          const [lat, lng] = cellToLatLng(r, c, grid.bounds);
          for (const lm of grid.landmarks) {
            if (lm.type === 'settlement' || lm.type === 'venue') {
              if (haversineKm(lat, lng, lm.lat, lm.lng) <= 2.4) {
                threatenedSet.add(lm.name);
              }
            }
          }
        }
      }
    }

    steps.push({
      step: s,
      minute: s * STEP_MINUTES,
      burnState: new Uint8Array(burnState),
      intensity: new Float32Array(intensity),
      burnedHa: Math.round(burnedCells * cellAreaHa),
      activeHa: Math.round(activeCells * cellAreaHa),
      containedHa: Math.round(lineCells * cellAreaHa),
      threatenedSettlements: Array.from(threatenedSet),
    });

    if (s === SIMULATION_STEPS) break;

    // Advance Cellular Automata one 15-min physics step
    const nextState = new Uint8Array(burnState);
    const nextAge = new Uint8Array(burnAge);
    const nextIntensity = new Float32Array(intensity);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (burnState[idx] !== 1) continue;

        const srcElev = elevation[idx];
        const srcFuel = FUEL_METADATA[fuel[idx]];

        // Cool down & transition active cells to burned-out scar after ~3 steps
        nextAge[idx] = burnAge[idx] + 1;
        if (nextAge[idx] >= 3) {
          nextState[idx] = 2;
          nextIntensity[idx] = Math.max(0.18, intensity[idx] * 0.4);
        } else {
          nextIntensity[idx] = Math.max(0.45, intensity[idx] * 0.9);
        }

        // Propagate heat/embers to 8 neighbors
        for (const [dr, dc, distFactor] of NEIGHBORS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

          const nIdx = nr * cols + nc;
          const targetFuelType = fuel[nIdx];
          if (targetFuelType === 'water') continue;

          // If target is already burning/burned, skip
          if (burnState[nIdx] === 1 || burnState[nIdx] === 2) continue;

          // Fireline breaks block 90-95% of spread (unless extreme wind spotting)
          const isFireline = burnState[nIdx] === 3;
          if (isFireline) {
            const spotChance = weather.windSpeedKmh > 35 ? 0.08 : 0.01;
            if (detRand(s, nr, nc, 7) > spotChance) continue;
          }

          // Direction unit vector from src -> neighbor
          const mag = Math.hypot(dc, dr);
          const ux = dc / mag;
          const uy = dr / mag;

          // Wind alignment dot product (-1 upwind .. +1 downwind)
          const windAlign = ux * wdx + uy * wdy;
          const windBoost = Math.exp(windFactorBase * (windAlign - 0.15));

          // Uphill slope boost (Rothermel-inspired)
          const dz = elevation[nIdx] - srcElev;
          const slopeTan = dz / (cellDistM * distFactor);
          const slopeBoost = Math.exp(Math.max(-0.9, Math.min(1.5, slopeTan * 3.1)));

          // Base spread probability
          const targetFuel = FUEL_METADATA[targetFuelType];
          const baseProb =
            0.29 *
            targetFuel.flammability *
            (0.65 + srcFuel.fuelLoad * 0.35) *
            moistureDamp *
            rainDamp *
            fogDamp;

          const prob = Math.min(
            0.98,
            (baseProb * windBoost * slopeBoost) / (distFactor === 1 ? 1 : 1.32)
          );

          if (detRand(s, nr, nc, 1) < prob) {
            nextState[nIdx] = 1;
            nextAge[nIdx] = 0;
            nextIntensity[nIdx] = Math.min(
              1,
              0.45 + 0.35 * targetFuel.fuelLoad + 0.2 * Math.min(1, prob)
            );
          }
        }
      }
    }

    burnState.set(nextState);
    burnAge.set(nextAge);
    intensity.set(nextIntensity);
  }

  return steps;
}
