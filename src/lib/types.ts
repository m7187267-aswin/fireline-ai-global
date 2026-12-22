export type FuelType =
  | 'water'
  | 'urban'
  | 'tea'
  | 'shola'
  | 'grassland'
  | 'eucalyptus';

export type AgentId =
  | 'sentinel'
  | 'oracle'
  | 'pyrosim'
  | 'strategist'
  | 'commander';

export type AppLanguage = 'en' | 'ta' | 'hi' | 'ml' | 'kn';

export interface GeoBounds {
  south: number;
  north: number;
  west: number;
  east: number;
}

export interface ForestLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  biome: 'montane' | 'tropical' | 'temperate' | 'boreal' | 'savanna' | 'mangrove';
  description?: string;
}

export interface Landmark {
  id: string;
  name: string;
  type: 'peak' | 'settlement' | 'forest' | 'water' | 'venue' | 'station';
  lat: number;
  lng: number;
  elevationM: number;
  description: string;
  populationRisk?: number;
}

export interface UnitStationConfig {
  id: string;
  name: string;
  type: 'ranger' | 'engine' | 'drone';
  homeLandmark: string;
  lat: number;
  lng: number;
  capacityLabel: string;
}

export interface TerrainGrid {
  rows: number;
  cols: number;
  bounds: GeoBounds;
  center: [number, number];
  regionName: string;
  biome: ForestLocation['biome'];
  cellAreaHa: number;
  elevation: number[]; // meters (row-major)
  slopeDeg: number[]; // degrees
  fuel: FuelType[];
  bioticPressure: number[]; // 0..1 proximity to roads/settlements
  landmarks: Landmark[];
  stations: UnitStationConfig[];
  source: 'live-open-meteo-dem' | 'offline-nilgiris-dem';
  elevationMin: number;
  elevationMax: number;
}

export interface HourlyForecastPoint {
  time: string; // "HH:MM"
  tempC: number;
  windKmh: number;
  humidityPct: number;
  rainMm: number;
  solarWm2: number;
  fireRisk: number; // 0..100
}

export interface WeatherState {
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number; // meteorological: blowing FROM (0=N, 90=E, 180=S, 270=W)
  precipitationMm: number;
  visibilityPct: number; // 100 = clear, 20 = dense fog
  cloudCoverPct: number;
  source: 'live-open-meteo' | 'simulated-override';
  locationLabel: string;
  timezone?: string;
  sunrise?: string; // "06:28"
  sunset?: string; // "18:04"
  peakFireStart?: string; // "13:00"
  peakFireEnd?: string; // "16:00"
  peakFireScore?: number; // 0..100
  safeWindow?: string; // "05:00 – 08:00"
  updatedAt: string;
  forecast24h?: HourlyForecastPoint[];
}

export interface SentinelReport {
  fwi: number; // Fire Weather Index 0..100
  drynessIndex: number; // 0..100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';
  anomalies: string[];
  windVector: { dx: number; dy: number; label: string }; // direction fire is pushed TO
  fogAdvisory: boolean;
  summary: string;
}

export interface RiskZone {
  rank: number;
  row: number;
  col: number;
  lat: number;
  lng: number;
  score: number;
  nearestLandmark: string;
  fuel: FuelType;
  elevationM: number;
  slopeDeg: number;
  reason: string;
}

export interface OracleReport {
  riskGrid: number[]; // 0..100
  topZones: RiskZone[];
  meanRisk: number;
  highRiskPct: number;
  summary: string;
}

export interface GridPoint {
  row: number;
  col: number;
  lat: number;
  lng: number;
}

export interface SimulationStep {
  step: number;
  minute: number; // 0, 15, 30, ... 180
  burnState: Uint8Array; // 0=unburned, 1=burning, 2=burned, 3=fireline
  intensity: Float32Array; // 0..1
  burnedHa: number;
  activeHa: number;
  containedHa: number;
  threatenedSettlements: string[];
}

export interface DispatchUnit {
  id: string;
  name: string;
  type: 'ranger' | 'engine' | 'drone';
  homeLandmark: string;
  startLat: number;
  startLng: number;
  targetLat: number;
  targetLng: number;
  route: [number, number][]; // [lat, lng][]
  distanceKm: number;
  etaMin: number;
  status: 'STANDBY' | 'EN_ROUTE' | 'DEPLOYED' | 'DELAYED_FOG';
  capacityLabel: string;
}

export interface FirelinePlan {
  cells: GridPoint[];
  polyline: [number, number][];
  totalLengthKm: number;
  anchorNote: string;
  shieldedSettlements: string[];
}

export interface AgentMessage {
  id: string;
  timestamp: string;
  from: AgentId;
  to: AgentId | 'all' | 'operator';
  severity: 'info' | 'warn' | 'critical' | 'success';
  title: string;
  body: string;
}

export interface ImpactMetrics {
  uncontainedBurnedHa: number;
  containedBurnedHa: number;
  hectaresSaved: number;
  pctAreaSaved: number;
  containmentPct: number;
  uncontainedThreatened: string[];
  containedThreatened: string[];
  settlementsProtected: string[];
  estimatedResponseMin: number;
  computeTimeMs: number;
  summary: string;
}

export interface TimeSeriesPoint {
  minute: number;
  label: string;
  uncontainedHa: number;
  containedHa: number;
  activeCells: number;
}

export interface CommanderOutput {
  sentinel: SentinelReport;
  oracle: OracleReport;
  fireline: FirelinePlan | null;
  units: DispatchUnit[];
  uncontainedSteps: SimulationStep[];
  containedSteps: SimulationStep[];
  timeSeries: TimeSeriesPoint[];
  impact: ImpactMetrics;
  messages: AgentMessage[];
  briefing: string;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  ignitions: { lat: number; lng: number }[];
  weatherOverride?: Partial<WeatherState>;
  useLiveWeather?: boolean;
  replanEvent?: string;
}
