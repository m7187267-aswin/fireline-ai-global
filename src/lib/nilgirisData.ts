import {
  ForestLocation,
  FuelType,
  GeoBounds,
  Landmark,
  ScenarioPreset,
  TerrainGrid,
  UnitStationConfig,
} from './types';

// Default Ooty & Nilgiris bounding box (~26.5 km x 23.3 km)
export const NILGIRIS_BOUNDS: GeoBounds = {
  south: 11.29,
  north: 11.5,
  west: 76.57,
  east: 76.81,
};

export const GRID_ROWS = 64;
export const GRID_COLS = 64;
export const NILGIRIS_CENTER: [number, number] = [11.405, 76.695];

export const GLOBAL_FOREST_PRESETS: ForestLocation[] = [
  {
    id: 'ooty-nilgiris',
    name: 'Ooty & Nilgiris Forest',
    region: 'Tamil Nadu',
    country: 'India',
    lat: 11.405,
    lng: 76.695,
    biome: 'montane',
    description: 'Shola-grassland montane plateau, Doddabetta Peak & Ooty Hacks 2026 region.',
  },
  {
    id: 'mudumalai',
    name: 'Mudumalai Tiger Reserve',
    region: 'Tamil Nadu',
    country: 'India',
    lat: 11.592,
    lng: 76.535,
    biome: 'savanna',
    description: 'Dry deciduous & bamboo forest prone to summer fires near Nilgiris foothills.',
  },
  {
    id: 'bandipur',
    name: 'Bandipur National Park',
    region: 'Karnataka',
    country: 'India',
    lat: 11.666,
    lng: 76.629,
    biome: 'savanna',
    description: 'Major Western Ghats tiger reserve with dry teak & scrub grassland zones.',
  },
  {
    id: 'jim-corbett',
    name: 'Jim Corbett National Park',
    region: 'Uttarakhand',
    country: 'India',
    lat: 29.53,
    lng: 78.774,
    biome: 'temperate',
    description: 'Himalayan foothill sal forests and dry pine ridges.',
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans Mangrove Forest',
    region: 'West Bengal',
    country: 'India',
    lat: 21.949,
    lng: 89.183,
    biome: 'mangrove',
    description: 'World’s largest tidal mangrove delta forest ecosystem.',
  },
  {
    id: 'amazon',
    name: 'Amazon Rainforest (Manaus)',
    region: 'Amazonas',
    country: 'Brazil',
    lat: -3.119,
    lng: -60.021,
    biome: 'tropical',
    description: 'World’s largest tropical rainforest basin & biodiversity lung.',
  },
  {
    id: 'sierra-nevada',
    name: 'Sierra Nevada Forest (CA)',
    region: 'California',
    country: 'USA',
    lat: 37.865,
    lng: -119.538,
    biome: 'boreal',
    description: 'Yosemite & conifer slopes prone to extreme dry wildfire winds.',
  },
  {
    id: 'blue-mountains',
    name: 'Blue Mountains Forest',
    region: 'New South Wales',
    country: 'Australia',
    lat: -33.715,
    lng: 150.312,
    biome: 'temperate',
    description: 'Dense oil-rich eucalyptus forest ridges facing severe bushfire seasons.',
  },
  {
    id: 'black-forest',
    name: 'Black Forest (Schwarzwald)',
    region: 'Baden-Württemberg',
    country: 'Germany',
    lat: 48.0,
    lng: 8.15,
    biome: 'boreal',
    description: 'Historic dense spruce & pine mountain forest in central Europe.',
  },
  {
    id: 'congo-basin',
    name: 'Congo Basin Rainforest',
    region: 'Équateur',
    country: 'DR Congo',
    lat: 0.048,
    lng: 18.26,
    biome: 'tropical',
    description: 'Second-largest tropical rainforest on Earth.',
  },
  {
    id: 'borneo',
    name: 'Borneo Rainforest (Sabah)',
    region: 'Sabah',
    country: 'Malaysia',
    lat: 5.5,
    lng: 117.1,
    biome: 'tropical',
    description: 'Ancient tropical lowland forest & peatland ecosystem.',
  },
];

export const NILGIRIS_LANDMARKS: Landmark[] = [
  {
    id: 'ooty-town',
    name: 'Ooty Town (Charing Cross)',
    type: 'settlement',
    lat: 11.4102,
    lng: 76.695,
    elevationM: 2240,
    description: 'Primary urban hub & commercial center in the Nilgiris valley.',
    populationRisk: 88000,
  },
  {
    id: 'stone-house',
    name: 'Stone House Hill (Ooty Hacks)',
    type: 'venue',
    lat: 11.4125,
    lng: 76.701,
    elevationM: 2285,
    description: 'Historic hill ridge & Ooty Hacks 2026 Basecamp venue.',
    populationRisk: 4200,
  },
  {
    id: 'doddabetta',
    name: 'Doddabetta Peak',
    type: 'peak',
    lat: 11.4024,
    lng: 76.7367,
    elevationM: 2637,
    description: 'Highest peak in the Nilgiris; surrounded by reserve forest & steep dry slopes.',
  },
  {
    id: 'avalanche',
    name: 'Avalanche Reserve Forest',
    type: 'forest',
    lat: 11.322,
    lng: 76.611,
    elevationM: 2015,
    description: 'Sensitive montane shola-grassland reserve forest, SW of Ooty.',
  },
  {
    id: 'emerald',
    name: 'Emerald Lake & Village',
    type: 'settlement',
    lat: 11.328,
    lng: 76.619,
    elevationM: 1995,
    description: 'Reservoir catchment surrounded by tea estates & dry grass slopes.',
    populationRisk: 5600,
  },
  {
    id: 'pykara',
    name: 'Pykara & Wenlock Downs',
    type: 'forest',
    lat: 11.4729,
    lng: 76.6041,
    elevationM: 2045,
    description: 'Expansive open grasslands & pine/eucalyptus fringes along Ooty–Gudalur corridor.',
  },
  {
    id: 'coonoor',
    name: 'Coonoor Ghat Ridge',
    type: 'settlement',
    lat: 11.353,
    lng: 76.7959,
    elevationM: 1850,
    description: 'Steep eastern ridge town surrounded by eucalyptus & tea estates.',
    populationRisk: 45000,
  },
  {
    id: 'lovedale',
    name: 'Lovedale & Ketti Valley',
    type: 'settlement',
    lat: 11.378,
    lng: 76.712,
    elevationM: 2150,
    description: 'Populated school & agricultural valley directly south of Doddabetta.',
    populationRisk: 14000,
  },
  {
    id: 'glenmorgan',
    name: 'Glenmorgan Estate Ridge',
    type: 'forest',
    lat: 11.472,
    lng: 76.649,
    elevationM: 2120,
    description: 'High-wind grassland & invasive wattle slope on the northern plateau.',
  },
  {
    id: 'parsons-valley',
    name: 'Parsons Valley Reservoir',
    type: 'water',
    lat: 11.396,
    lng: 76.609,
    elevationM: 2180,
    description: 'Key drinking water catchment & natural firebreak barrier.',
  },
];

export const UNIT_STATIONS: UnitStationConfig[] = [
  {
    id: 'ranger-alpha',
    name: 'Ranger Alpha',
    type: 'ranger',
    homeLandmark: 'Ooty Forest HQ',
    lat: 11.414,
    lng: 76.688,
    capacityLabel: '12 personnel · Hand tools & backburn',
  },
  {
    id: 'ranger-bravo',
    name: 'Ranger Bravo',
    type: 'ranger',
    homeLandmark: 'Avalanche Checkpost',
    lat: 11.335,
    lng: 76.628,
    capacityLabel: '10 personnel · Shola fire crew',
  },
  {
    id: 'engine-01',
    name: 'Engine-01',
    type: 'engine',
    homeLandmark: 'Ooty Fire Station',
    lat: 11.408,
    lng: 76.704,
    capacityLabel: '4,500 L water tender · Rapid foam',
  },
  {
    id: 'engine-02',
    name: 'Engine-02',
    type: 'engine',
    homeLandmark: 'Coonoor Fire Station',
    lat: 11.356,
    lng: 76.788,
    capacityLabel: '4,000 L hill-climb tanker',
  },
  {
    id: 'drone-x',
    name: 'Drone-Recon-X',
    type: 'drone',
    homeLandmark: 'Doddabetta Relay Tower',
    lat: 11.403,
    lng: 76.736,
    capacityLabel: 'Thermal IR UAV · Aerial retardant guide',
  },
];

export const FUEL_METADATA: Record<
  FuelType,
  {
    label: string;
    color: string;
    flammability: number;
    fuelLoad: number;
    riskWeight: number;
    description: string;
  }
> = {
  water: {
    label: 'Water Body',
    color: '#0ea5e9',
    flammability: 0,
    fuelLoad: 0,
    riskWeight: 0,
    description: 'Natural non-flammable barrier (rivers, lakes, reservoirs)',
  },
  urban: {
    label: 'Village / Settlement',
    color: '#f43f5e',
    flammability: 0.35,
    fuelLoad: 0.45,
    riskWeight: 0.25,
    description: 'Homes & community assets to shield',
  },
  tea: {
    label: 'Farmland / Buffer',
    color: '#84cc16',
    flammability: 0.42,
    fuelLoad: 0.38,
    riskWeight: 0.32,
    description: 'Managed green farms / plantations; slower fire spread',
  },
  shola: {
    label: 'Dense Forest / Canopy',
    color: '#10b981',
    flammability: 0.65,
    fuelLoad: 0.62,
    riskWeight: 0.48,
    description: 'Moisture-rich native forest canopy & wildlife habitat',
  },
  grassland: {
    label: 'Dry Grassland / Scrub',
    color: '#eab308',
    flammability: 1.25,
    fuelLoad: 0.78,
    riskWeight: 0.85,
    description: 'Fast-burning open dry grass; spreads quickly with wind',
  },
  eucalyptus: {
    label: 'High-Fuel Pine / Eucalyptus',
    color: '#f97316',
    flammability: 1.48,
    fuelLoad: 0.98,
    riskWeight: 0.96,
    description: 'Resin/oil-rich trees; extreme fire & ember risk',
  },
};

export const DEMO_SCENARIOS: ScenarioPreset[] = [
  {
    id: 'live-ooty-ridge',
    name: 'Live Forest Check',
    subtitle: 'Active live weather at selected forest',
    badge: 'LIVE',
    ignitions: [{ lat: 11.391, lng: 76.742 }],
    useLiveWeather: true,
  },
  {
    id: 'avalanche-gale',
    name: 'Dry Wind Gale',
    subtitle: '34 km/h wind · 24% humidity dry spell',
    badge: 'EXTREME',
    ignitions: [{ lat: 11.345, lng: 76.642 }],
    weatherOverride: {
      temperatureC: 31,
      humidityPct: 24,
      windSpeedKmh: 34,
      windDirectionDeg: 225,
      visibilityPct: 92,
      precipitationMm: 0,
      source: 'simulated-override',
    },
  },
  {
    id: 'wind-shift',
    name: 'Sudden Wind Shift',
    subtitle: '32 km/h ESE gust toward town',
    badge: 'RE-PLAN',
    ignitions: [{ lat: 11.398, lng: 76.749 }],
    weatherOverride: {
      temperatureC: 28,
      humidityPct: 28,
      windSpeedKmh: 32,
      windDirectionDeg: 110,
      visibilityPct: 88,
      precipitationMm: 0,
      source: 'simulated-override',
    },
    replanEvent: 'Sudden gale wind shift threatens nearby settlements!',
  },
  {
    id: 'fog-descends',
    name: 'The Fog Descends',
    subtitle: 'Hour 12 bonus · 22% visibility',
    badge: 'BONUS',
    ignitions: [{ lat: 11.454, lng: 76.631 }],
    weatherOverride: {
      temperatureC: 14,
      humidityPct: 68,
      windSpeedKmh: 22,
      windDirectionDeg: 270,
      visibilityPct: 22,
      precipitationMm: 0.2,
      source: 'simulated-override',
    },
    replanEvent: 'Dense mountain fog — drones & rescue trucks operating at reduced speed!',
  },
];

export function inferBiomeFromLat(lat: number): ForestLocation['biome'] {
  const abs = Math.abs(lat);
  if (abs < 12) return 'tropical';
  if (abs < 23) return 'savanna';
  if (abs < 46) return 'temperate';
  return 'boreal';
}

export function buildBoundsAround(lat: number, lng: number, halfKm = 12): GeoBounds {
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLat = halfKm / 110.6;
  const dLng = halfKm / (109.1 * cosLat);
  return {
    south: +(lat - dLat).toFixed(4),
    north: +(lat + dLat).toFixed(4),
    west: +(lng - dLng).toFixed(4),
    east: +(lng + dLng).toFixed(4),
  };
}

export function cellToLatLng(
  row: number,
  col: number,
  bounds: GeoBounds = NILGIRIS_BOUNDS
): [number, number] {
  const lat = bounds.north - ((row + 0.5) / GRID_ROWS) * (bounds.north - bounds.south);
  const lng = bounds.west + ((col + 0.5) / GRID_COLS) * (bounds.east - bounds.west);
  return [lat, lng];
}

export function latLngToCell(
  lat: number,
  lng: number,
  bounds: GeoBounds = NILGIRIS_BOUNDS
): { row: number; col: number } {
  const r = Math.floor(((bounds.north - lat) / (bounds.north - bounds.south)) * GRID_ROWS);
  const c = Math.floor(((lng - bounds.west) / (bounds.east - bounds.west)) * GRID_COLS);
  return {
    row: Math.max(0, Math.min(GRID_ROWS - 1, r)),
    col: Math.max(0, Math.min(GRID_COLS - 1, c)),
  };
}

export function isInsideBounds(
  lat: number,
  lng: number,
  bounds: GeoBounds = NILGIRIS_BOUNDS
): boolean {
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestLandmark(
  lat: number,
  lng: number,
  landmarks: Landmark[] = NILGIRIS_LANDMARKS
): Landmark {
  let best = landmarks[0];
  let bestD = Infinity;
  for (const lm of landmarks) {
    const d = haversineKm(lat, lng, lm.lat, lm.lng);
    if (d < bestD) {
      bestD = d;
      best = lm;
    }
  }
  return best;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  return (
    valueNoise(x, y) * 0.55 +
    valueNoise(x * 2.1, y * 2.1) * 0.3 +
    valueNoise(x * 4.3, y * 4.3) * 0.15
  );
}

const OOTY_WATER_BODIES = [
  { lat: 11.406, lng: 76.685, rx: 0.008, ry: 0.004 },
  { lat: 11.325, lng: 76.615, rx: 0.015, ry: 0.011 },
  { lat: 11.396, lng: 76.609, rx: 0.012, ry: 0.008 },
  { lat: 11.466, lng: 76.602, rx: 0.012, ry: 0.007 },
];

const OOTY_URBAN_CLUSTERS = [
  { lat: 11.4102, lng: 76.695, r: 0.016 },
  { lat: 11.353, lng: 76.7959, r: 0.014 },
  { lat: 11.378, lng: 76.712, r: 0.009 },
  { lat: 11.33, lng: 76.625, r: 0.007 },
];

export function computeSlopeGrid(
  elevation: number[],
  rows: number,
  cols: number,
  cellWidthM = 400,
  cellHeightM = 400
): number[] {
  const slope = new Array<number>(rows * cols).fill(0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const eLeft = elevation[r * cols + Math.max(0, c - 1)];
      const eRight = elevation[r * cols + Math.min(cols - 1, c + 1)];
      const eUp = elevation[Math.max(0, r - 1) * cols + c];
      const eDown = elevation[Math.min(rows - 1, r + 1) * cols + c];
      const dzdx = (eRight - eLeft) / (2 * cellWidthM);
      const dzdy = (eDown - eUp) / (2 * cellHeightM);
      slope[idx] = +(Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy)) * (180 / Math.PI)).toFixed(1);
    }
  }
  return slope;
}

function buildGenericLandmarks(forest: ForestLocation, bounds: GeoBounds): Landmark[] {
  const latSpan = bounds.north - bounds.south;
  const lngSpan = bounds.east - bounds.west;
  return [
    {
      id: `${forest.id}-center`,
      name: `${forest.name} Core`,
      type: 'forest',
      lat: forest.lat,
      lng: forest.lng,
      elevationM: 0,
      description: forest.description || `Core forest monitoring zone in ${forest.country}.`,
    },
    {
      id: `${forest.id}-north`,
      name: `North Watch Sector`,
      type: 'peak',
      lat: +(forest.lat + latSpan * 0.28).toFixed(4),
      lng: +(forest.lng + lngSpan * 0.14).toFixed(4),
      elevationM: 0,
      description: 'Elevated northern ridge fire-watch lookout.',
    },
    {
      id: `${forest.id}-west`,
      name: `West Community Buffer`,
      type: 'settlement',
      lat: +(forest.lat - latSpan * 0.08).toFixed(4),
      lng: +(forest.lng - lngSpan * 0.28).toFixed(4),
      elevationM: 0,
      description: 'Nearest community/village buffer to protect.',
      populationRisk: 12000,
    },
    {
      id: `${forest.id}-east`,
      name: `East Corridor Town`,
      type: 'settlement',
      lat: +(forest.lat + latSpan * 0.06).toFixed(4),
      lng: +(forest.lng + lngSpan * 0.3).toFixed(4),
      elevationM: 0,
      description: 'Eastern access road & settlement hub.',
      populationRisk: 18500,
    },
    {
      id: `${forest.id}-south`,
      name: `South River / Watershed`,
      type: 'water',
      lat: +(forest.lat - latSpan * 0.28).toFixed(4),
      lng: +(forest.lng - lngSpan * 0.08).toFixed(4),
      elevationM: 0,
      description: 'Natural watershed & firebreak barrier.',
    },
  ];
}

function buildGenericStations(forest: ForestLocation, bounds: GeoBounds): UnitStationConfig[] {
  const latSpan = bounds.north - bounds.south;
  const lngSpan = bounds.east - bounds.west;
  return [
    {
      id: 'ranger-alpha',
      name: 'Ranger Alpha',
      type: 'ranger',
      homeLandmark: `${forest.name} North HQ`,
      lat: +(forest.lat + latSpan * 0.22).toFixed(4),
      lng: +(forest.lng - lngSpan * 0.16).toFixed(4),
      capacityLabel: '12 personnel · Hand tools & backburn',
    },
    {
      id: 'ranger-bravo',
      name: 'Ranger Bravo',
      type: 'ranger',
      homeLandmark: 'South Checkpost',
      lat: +(forest.lat - latSpan * 0.24).toFixed(4),
      lng: +(forest.lng - lngSpan * 0.2).toFixed(4),
      capacityLabel: '10 personnel · Forest containment crew',
    },
    {
      id: 'engine-01',
      name: 'Engine-01',
      type: 'engine',
      homeLandmark: 'West Fire Station',
      lat: +(forest.lat - latSpan * 0.04).toFixed(4),
      lng: +(forest.lng - lngSpan * 0.28).toFixed(4),
      capacityLabel: '4,500 L water tender · Rapid foam',
    },
    {
      id: 'engine-02',
      name: 'Engine-02',
      type: 'engine',
      homeLandmark: 'East Fire Station',
      lat: +(forest.lat + latSpan * 0.08).toFixed(4),
      lng: +(forest.lng + lngSpan * 0.28).toFixed(4),
      capacityLabel: '4,000 L terrain tanker',
    },
    {
      id: 'drone-x',
      name: 'Drone-Recon-X',
      type: 'drone',
      homeLandmark: 'Local Relay Helipad',
      lat: +(forest.lat + latSpan * 0.26).toFixed(4),
      lng: +(forest.lng + lngSpan * 0.18).toFixed(4),
      capacityLabel: 'Thermal IR UAV · Aerial hotspot scout',
    },
  ];
}

/**
 * Generates a real-world simulation terrain grid for ANY forest on Earth.
 * Uses high-precision landmarks/fuel rules for Ooty/Nilgiris and biome-adaptive
 * modeling + real Open-Meteo DEM elevations for every other global forest.
 */
export function buildRegionTerrainGrid(
  forest: ForestLocation = GLOBAL_FOREST_PRESETS[0],
  externalElevation?: number[]
): TerrainGrid {
  const isOoty = forest.id === 'ooty-nilgiris';
  const bounds = isOoty ? NILGIRIS_BOUNDS : buildBoundsAround(forest.lat, forest.lng, 12);
  const cosLat = Math.max(0.2, Math.cos((forest.lat * Math.PI) / 180));
  const latSpanKm = (bounds.north - bounds.south) * 110.6;
  const lngSpanKm = (bounds.east - bounds.west) * 109.1 * cosLat;
  const cellHeightKm = latSpanKm / GRID_ROWS;
  const cellWidthKm = lngSpanKm / GRID_COLS;
  const cellAreaHa = +(cellHeightKm * cellWidthKm * 100).toFixed(2);

  const landmarks = isOoty ? NILGIRIS_LANDMARKS : buildGenericLandmarks(forest, bounds);
  const stations = isOoty ? UNIT_STATIONS : buildGenericStations(forest, bounds);

  const seedX = (forest.lng + 180) * 0.37;
  const seedY = (forest.lat + 90) * 0.41;

  const elevation: number[] = [];
  const fuel: FuelType[] = [];
  const bioticPressure: number[] = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const [lat, lng] = cellToLatLng(r, c, bounds);
      const idx = r * GRID_COLS + c;

      let elev: number;
      if (externalElevation && externalElevation.length === GRID_ROWS * GRID_COLS) {
        elev = externalElevation[idx];
      } else if (isOoty) {
        const dDodda = Math.hypot((lat - 11.4024) * 1.1, lng - 76.7367);
        const dSnowdon = Math.hypot((lat - 11.425) * 1.1, lng - 76.715);
        const dCoonoorDrop = Math.max(0, lng - 76.74) * 4200;
        const ridge = 2050 + 585 * Math.exp(-(dDodda * dDodda) / 0.0028);
        const peak2 = 240 * Math.exp(-(dSnowdon * dSnowdon) / 0.0018);
        const detail = (fbm(c * 0.14, r * 0.14) - 0.5) * 260;
        elev = Math.round(Math.max(1680, Math.min(2637, ridge + peak2 + detail - dCoonoorDrop)));
      } else {
        // Fallback undulating relief until real Open-Meteo DEM finishes loading
        const baseElev = forest.biome === 'mangrove' ? 4 : forest.biome === 'tropical' ? 85 : 650;
        const amp = forest.biome === 'mangrove' ? 6 : forest.biome === 'tropical' ? 120 : 480;
        elev = Math.round(Math.max(1, baseElev + fbm(c * 0.1 + seedX, r * 0.1 + seedY) * amp));
      }
      elevation.push(elev);

      // Urban/settlement clusters for biotic pressure
      let minUrbanDist = Infinity;
      let inUrban = false;
      if (isOoty) {
        for (const u of OOTY_URBAN_CLUSTERS) {
          const d = Math.hypot(lat - u.lat, lng - u.lng);
          if (d < minUrbanDist) minUrbanDist = d;
          if (d <= u.r) inUrban = true;
        }
      } else {
        for (const lm of landmarks) {
          if (lm.type === 'settlement') {
            const d = Math.hypot(lat - lm.lat, lng - lm.lng);
            if (d < minUrbanDist) minUrbanDist = d;
            if (d <= (bounds.north - bounds.south) * 0.055) inUrban = true;
          }
        }
      }
      const spanScale = Math.max(0.06, bounds.north - bounds.south);
      bioticPressure.push(+Math.max(0, Math.min(1, 1 - minUrbanDist / (spanScale * 0.45))).toFixed(2));

      // Landcover / Fuel ecosystem
      let cellFuel: FuelType;
      if (isOoty) {
        const inWater = OOTY_WATER_BODIES.some(
          (w) => ((lat - w.lat) / w.ry) ** 2 + ((lng - w.lng) / w.rx) ** 2 <= 1
        );
        if (inWater) cellFuel = 'water';
        else if (inUrban) cellFuel = 'urban';
        else {
          const n = fbm(c * 0.11 + 3.2, r * 0.11 + 1.7);
          if (lat < 11.36 && lng < 76.67) cellFuel = n > 0.62 ? 'grassland' : 'shola';
          else if (lat > 11.445 && lng < 76.68) cellFuel = n > 0.58 ? 'eucalyptus' : 'grassland';
          else if (lng > 76.725 && lat > 11.36 && lat < 11.44) cellFuel = n > 0.42 ? 'eucalyptus' : 'shola';
          else if (lng > 76.75 && lat <= 11.38) cellFuel = n > 0.52 ? 'tea' : 'eucalyptus';
          else cellFuel = n < 0.34 ? 'tea' : n < 0.56 ? 'shola' : n < 0.78 ? 'grassland' : 'eucalyptus';
        }
      } else {
        const n = fbm(c * 0.11 + seedX, r * 0.11 + seedY);
        const riverBand = Math.abs(r - (GRID_ROWS * 0.76 + Math.sin(c * 0.16 + seedX) * 4)) < 1.25;
        if (riverBand) cellFuel = 'water';
        else if (inUrban) cellFuel = 'urban';
        else if (forest.biome === 'mangrove') {
          cellFuel = n < 0.38 ? 'water' : n < 0.78 ? 'shola' : 'grassland';
        } else if (forest.biome === 'tropical') {
          cellFuel = n < 0.62 ? 'shola' : n < 0.8 ? 'tea' : 'grassland';
        } else if (forest.biome === 'boreal') {
          cellFuel = n < 0.56 ? 'eucalyptus' : n < 0.78 ? 'shola' : 'grassland';
        } else if (forest.biome === 'savanna') {
          cellFuel = n < 0.52 ? 'grassland' : n < 0.76 ? 'eucalyptus' : 'shola';
        } else {
          // temperate / mixed forest
          cellFuel = n < 0.25 ? 'tea' : n < 0.55 ? 'shola' : n < 0.78 ? 'grassland' : 'eucalyptus';
        }
      }
      fuel.push(cellFuel);
    }
  }

  const slopeDeg = computeSlopeGrid(
    elevation,
    GRID_ROWS,
    GRID_COLS,
    cellWidthKm * 1000,
    cellHeightKm * 1000
  );
  let elevationMin = Infinity;
  let elevationMax = -Infinity;
  for (const e of elevation) {
    if (e < elevationMin) elevationMin = e;
    if (e > elevationMax) elevationMax = e;
  }

  // Fill elevation onto generic landmarks from the real DEM
  const hydratedLandmarks = isOoty
    ? landmarks
    : landmarks.map((lm) => {
        const cell = latLngToCell(lm.lat, lm.lng, bounds);
        return { ...lm, elevationM: elevation[cell.row * GRID_COLS + cell.col] };
      });

  return {
    rows: GRID_ROWS,
    cols: GRID_COLS,
    bounds,
    center: [forest.lat, forest.lng],
    regionName: forest.name,
    biome: forest.biome,
    cellAreaHa,
    elevation,
    slopeDeg,
    fuel,
    bioticPressure,
    landmarks: hydratedLandmarks,
    stations,
    source:
      externalElevation && externalElevation.length === GRID_ROWS * GRID_COLS
        ? 'live-open-meteo-dem'
        : 'offline-nilgiris-dem',
    elevationMin,
    elevationMax,
  };
}

export function buildNilgirisTerrainGrid(externalElevation?: number[]): TerrainGrid {
  return buildRegionTerrainGrid(GLOBAL_FOREST_PRESETS[0], externalElevation);
}
