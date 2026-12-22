import {
  cellToLatLng,
  haversineKm,
  latLngToCell,
} from '../nilgirisData';
import {
  DispatchUnit,
  FirelinePlan,
  GridPoint,
  SentinelReport,
  SimulationStep,
  TerrainGrid,
  WeatherState,
} from '../types';

/**
 * Strategist Agent — Resource Optimization, Fireline Placement & Autonomous Routing
 * 1) Inspects PyroSim's predicted uncontained front and constructs a curved
 *    AI Fireline perpendicular to the dominant spread vector (wind + settlement side).
 * 2) Runs terrain-aware A* shortest-path routing for Rangers, Fire Engines, and Drones.
 */
export function runStrategistAgent(
  grid: TerrainGrid,
  weather: WeatherState,
  sentinel: SentinelReport,
  ignitions: { lat: number; lng: number }[],
  uncontainedSteps: SimulationStep[]
): { fireline: FirelinePlan | null; firelineIndices: Set<number>; units: DispatchUnit[] } {
  if (ignitions.length === 0 || uncontainedSteps.length === 0) {
    return {
      fireline: null,
      firelineIndices: new Set(),
      units: buildStandbyUnits(grid),
    };
  }

  const { rows, cols, fuel } = grid;
  const firelineIndices = new Set<number>();

  // Target the predicted uncontained perimeter around t+45m to t+75m
  const earlyStep = uncontainedSteps[Math.min(2, uncontainedSteps.length - 1)];
  const midStep = uncontainedSteps[Math.min(4, uncontainedSteps.length - 1)];

  // Compute centroid of active fire & dominant wind push vector
  let sumR = 0;
  let sumC = 0;
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (earlyStep.burnState[r * cols + c] === 1 || earlyStep.burnState[r * cols + c] === 2) {
        sumR += r;
        sumC += c;
        count++;
      }
    }
  }

  const origin = latLngToCell(ignitions[0].lat, ignitions[0].lng, grid.bounds);
  const centerR = count > 0 ? sumR / count : origin.row;
  const centerC = count > 0 ? sumC / count : origin.col;

  const wLen = Math.hypot(sentinel.windVector.dx, sentinel.windVector.dy) || 1;
  const fx = sentinel.windVector.dx / wLen; // downwind x (+col)
  const fy = sentinel.windVector.dy / wLen; // downwind y (+row)
  // Perpendicular vector for containment arc
  const px = -fy;
  const py = fx;

  // Place a double-reinforced curved containment arc ahead of the fire front
  const cells: GridPoint[] = [];
  const polyline: [number, number][] = [];
  const arcCellsForward = 4.6;
  const halfSpan = 10;

  // Build ordered arc polyline
  for (let t = -halfSpan; t <= halfSpan; t++) {
    // Curve slightly backward on flanks to pinch the fire envelope
    const curveBack = (t * t) / (halfSpan * 1.45);
    const rr = Math.round(centerR + fy * (arcCellsForward - curveBack) + py * t);
    const cc = Math.round(centerC + fx * (arcCellsForward - curveBack) + px * t);

    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
      const idx = rr * cols + cc;
      if (fuel[idx] !== 'water' && !firelineIndices.has(idx)) {
        // Keep fireline outside already burning cells at step 1
        if (uncontainedSteps[1].burnState[idx] === 0) {
          firelineIndices.add(idx);
          const [lat, lng] = cellToLatLng(rr, cc, grid.bounds);
          cells.push({ row: rr, col: cc, lat, lng });
          polyline.push([lat, lng]);
        }
      }
    }
  }

  // Also reinforce 1 cell thick adjacent to each arc cell to prevent diagonal leaks
  const baseIndices = Array.from(firelineIndices);
  for (const idx of baseIndices) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const nr = Math.round(r + fy);
    const nc = Math.round(c + fx);
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      const nIdx = nr * cols + nc;
      if (fuel[nIdx] !== 'water' && uncontainedSteps[1].burnState[nIdx] === 0) {
        firelineIndices.add(nIdx);
      }
    }
  }

  // Compute polyline length in km
  let totalLengthKm = 0;
  for (let i = 1; i < polyline.length; i++) {
    totalLengthKm += haversineKm(
      polyline[i - 1][0],
      polyline[i - 1][1],
      polyline[i][0],
      polyline[i][1]
    );
  }

  const shielded = midStep.threatenedSettlements;
  const fireline: FirelinePlan | null =
    cells.length > 0
      ? {
          cells,
          polyline,
          totalLengthKm: +totalLengthKm.toFixed(1),
          anchorNote: `Curved ${totalLengthKm.toFixed(1)} km double-break perpendicular to ${sentinel.windVector.label} wind front`,
          shieldedSettlements: shielded,
        }
      : null;

  // Dispatch autonomous response units with terrain-aware A* paths
  const fogSlowFactor = weather.visibilityPct < 45 ? 0.52 : 1.0;
  const units: DispatchUnit[] = grid.stations.map((station, i) => {
    // Pick distinct target points along the AI fireline (or near ignition)
    let targetLat = ignitions[0].lat;
    let targetLng = ignitions[0].lng;
    if (cells.length > 0) {
      const frac = Math.min(1, Math.max(0, (i + 0.5) / grid.stations.length));
      const pick = cells[Math.floor(frac * (cells.length - 1))];
      targetLat = pick.lat;
      targetLng = pick.lng;
    }

    const startCell = latLngToCell(station.lat, station.lng, grid.bounds);
    const goalCell = latLngToCell(targetLat, targetLng, grid.bounds);

    const route: [number, number][] =
      station.type === 'drone'
        ? [
            [station.lat, station.lng],
            [(station.lat + targetLat) / 2, (station.lng + targetLng) / 2],
            [targetLat, targetLng],
          ]
        : computeTerrainAStar(grid, startCell, goalCell);

    let distanceKm = 0;
    for (let k = 1; k < route.length; k++) {
      distanceKm += haversineKm(route[k - 1][0], route[k - 1][1], route[k][0], route[k][1]);
    }
    distanceKm = +distanceKm.toFixed(1);

    // Base speed km/h adjusted by terrain & dense fog
    const baseSpeedKmh =
      station.type === 'drone' ? 58 : station.type === 'engine' ? 32 : 18;
    const effectiveSpeed = baseSpeedKmh * (station.type === 'drone' && fogSlowFactor < 1 ? 0.45 : fogSlowFactor);
    const etaMin = Math.max(2, Math.round((distanceKm / Math.max(4, effectiveSpeed)) * 60));

    let status: DispatchUnit['status'] = 'EN_ROUTE';
    if (sentinel.fogAdvisory && (station.type === 'drone' || etaMin > 25)) {
      status = 'DELAYED_FOG';
    } else if (etaMin <= 14) {
      status = 'DEPLOYED';
    }

    return {
      id: station.id,
      name: station.name,
      type: station.type,
      homeLandmark: station.homeLandmark,
      startLat: station.lat,
      startLng: station.lng,
      targetLat,
      targetLng,
      route,
      distanceKm,
      etaMin,
      status,
      capacityLabel: station.capacityLabel,
    };
  });

  return { fireline, firelineIndices, units };
}

function buildStandbyUnits(grid: TerrainGrid): DispatchUnit[] {
  return grid.stations.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    homeLandmark: s.homeLandmark,
    startLat: s.lat,
    startLng: s.lng,
    targetLat: s.lat,
    targetLng: s.lng,
    route: [[s.lat, s.lng]],
    distanceKm: 0,
    etaMin: 0,
    status: 'STANDBY',
    capacityLabel: s.capacityLabel,
  }));
}

/**
 * Lightweight A* shortest path over the Nilgiris elevation grid,
 * penalizing steep slopes and avoiding water bodies.
 */
function computeTerrainAStar(
  grid: TerrainGrid,
  start: { row: number; col: number },
  goal: { row: number; col: number }
): [number, number][] {
  const { rows, cols, slopeDeg, fuel } = grid;
  const total = rows * cols;
  const startIdx = start.row * cols + start.col;
  const goalIdx = goal.row * cols + goal.col;

  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const inOpen = new Uint8Array(total);
  const closed = new Uint8Array(total);

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.row - start.row, goal.col - start.col);
  const open: number[] = [startIdx];
  inOpen[startIdx] = 1;

  const dirs = [
    [-1, 0, 1],
    [1, 0, 1],
    [0, -1, 1],
    [0, 1, 1],
    [-1, -1, 1.41],
    [-1, 1, 1.41],
    [1, -1, 1.41],
    [1, 1, 1.41],
  ];

  let iterations = 0;
  while (open.length > 0 && iterations < 2500) {
    iterations++;
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
    }
    const current = open[bestPos];
    open.splice(bestPos, 1);
    inOpen[current] = 0;
    closed[current] = 1;

    if (current === goalIdx) break;

    const r = Math.floor(current / cols);
    const c = current % cols;
    for (const [dr, dc, dist] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx]) continue;
      if (fuel[nIdx] === 'water') continue;

      const slopePenalty = 1 + slopeDeg[nIdx] / 35;
      const tentativeG = gScore[current] + dist * slopePenalty;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goal.row - nr, goal.col - nc);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  // Reconstruct route
  const path: [number, number][] = [];
  let cur = goalIdx;
  let guard = 0;
  while (cur !== -1 && guard < 300) {
    guard++;
    const r = Math.floor(cur / cols);
    const c = cur % cols;
    path.push(cellToLatLng(r, c, grid.bounds));
    if (cur === startIdx) break;
    cur = cameFrom[cur];
  }

  if (path.length < 2) {
    return [cellToLatLng(start.row, start.col, grid.bounds), cellToLatLng(goal.row, goal.col, grid.bounds)];
  }
  path.reverse();
  return path;
}
