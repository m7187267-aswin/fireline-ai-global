'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import {
  FUEL_METADATA,
  isInsideBounds,
  latLngToCell,
} from '@/lib/nilgirisData';
import {
  CommanderOutput,
  TerrainGrid,
  WeatherState,
} from '@/lib/types';
import { Pause, Play, RotateCcw, Compass, Box } from 'lucide-react';
import { degToCompass } from '@/lib/agents/sentinelAgent';
import type { IoTSensorReading } from '@/app/api/iot/route';
import type { SatelliteHotspot } from '@/app/api/hotspots/route';

export type BaseMapStyle = 'satellite' | 'terrain' | 'dark';

export interface CitizenPin {
  id: string;
  lat: number;
  lng: number;
  type: string;
  note: string;
  time: string;
}

export interface LayerVisibility {
  riskHeatmap: boolean;
  fuelZones: boolean;
  activeFire: boolean;
  uncontainedGhost: boolean;
  fireline: boolean;
  units: boolean;
  landmarks: boolean;
  smokePlume: boolean;
  evacuation: boolean;
  iotSensors: boolean;
}

interface NilgirisMapProps {
  grid: TerrainGrid;
  weather: WeatherState;
  output: CommanderOutput;
  ignitions: { lat: number; lng: number }[];
  citizenPins: CitizenPin[];
  iotNodes: IoTSensorReading[];
  satelliteHotspots: SatelliteHotspot[];
  stepIndex: number;
  maxSteps: number;
  isPlaying: boolean;
  playbackSpeed: 1 | 2 | 4;
  baseMap: BaseMapStyle;
  is3D: boolean;
  testFireMode: boolean;
  evacRoute?: [number, number][];
  onToggle3D: () => void;
  onToggleTestFireMode: () => void;
  layers: LayerVisibility;
  onIgniteAt: (lat: number, lng: number) => void;
  onStepChange: (step: number) => void;
  onTogglePlay: () => void;
  onResetPlayback: () => void;
  onChangeSpeed: (s: 1 | 2 | 4) => void;
}

const TILE_URLS: Record<BaseMapStyle, { url: string; attribution: string }> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics',
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data &copy; OpenStreetMap, SRTM | Style &copy; OpenTopoMap',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
};

function interpolateRoute(
  route: [number, number][],
  t: number,
  fallback: [number, number]
): [number, number] {
  if (route.length === 0) return fallback;
  if (route.length === 1 || t <= 0) return route[0];
  if (t >= 1) return route[route.length - 1];
  const scaled = t * (route.length - 1);
  const i = Math.floor(scaled);
  const frac = scaled - i;
  const p0 = route[i];
  const p1 = route[Math.min(route.length - 1, i + 1)];
  return [p0[0] + (p1[0] - p0[0]) * frac, p0[1] + (p1[1] - p0[1]) * frac];
}

function buildOverlayDataUrl(
  grid: TerrainGrid,
  output: CommanderOutput,
  stepIndex: number,
  layers: LayerVisibility
): string {
  const { rows, cols, fuel } = grid;
  const scale = 6; // crisp 384x384 offscreen canvas
  const canvas = document.createElement('canvas');
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const riskGrid = output.oracle.riskGrid;
  const uncontained =
    output.uncontainedSteps.length > 0
      ? output.uncontainedSteps[Math.min(stepIndex, output.uncontainedSteps.length - 1)]
      : null;
  const contained =
    output.containedSteps.length > 0
      ? output.containedSteps[Math.min(stepIndex, output.containedSteps.length - 1)]
      : null;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = c * scale;
      const y = r * scale;

      // 1) Optional Fuel Ecosystem layer (vivid so colors pop immediately when toggled)
      if (layers.fuelZones) {
        ctx.fillStyle = FUEL_METADATA[fuel[idx]].color;
        ctx.globalAlpha = fuel[idx] === 'water' ? 0.72 : 0.56;
        ctx.fillRect(x, y, scale, scale);
      }

      // 2) Oracle Ignition Risk Heatmap (slightly softer if Fuel Zones is also enabled)
      if (layers.riskHeatmap && fuel[idx] !== 'water') {
        const risk = riskGrid[idx] ?? 0;
        if (risk >= 45) {
          const alphaScale = layers.fuelZones ? 0.5 : 1;
          let color = `rgba(250, 204, 21, ${(0.24 * alphaScale).toFixed(2)})`;
          if (risk >= 78) color = `rgba(225, 29, 72, ${(0.44 * alphaScale).toFixed(2)})`;
          else if (risk >= 62) color = `rgba(249, 115, 22, ${(0.34 * alphaScale).toFixed(2)})`;
          ctx.globalAlpha = 1;
          ctx.fillStyle = color;
          ctx.fillRect(x, y, scale, scale);
        }
      }

      // 3) Uncontained (No AI) Ghost Comparison Overlay
      if (layers.uncontainedGhost && uncontained) {
        const ust = uncontained.burnState[idx];
        const cst = contained?.burnState[idx] ?? 0;
        if ((ust === 1 || ust === 2) && cst !== 1 && cst !== 2) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(251, 146, 60, 0.34)';
          ctx.fillRect(x, y, scale, scale);
          // Subtle diagonal hatch border
          ctx.strokeStyle = 'rgba(253, 186, 116, 0.55)';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(x + 0.5, y + 0.5, scale - 1, scale - 1);
        }
      }

      // 4) Active Fire & Burned Scars (Fireline AI Contained simulation)
      if (layers.activeFire && contained) {
        const st = contained.burnState[idx];
        const inten = contained.intensity[idx] ?? 0.6;
        if (st === 2) {
          // Burned-out scar
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
          ctx.fillRect(x, y, scale, scale);
        } else if (st === 1) {
          // Vivid active flame front
          ctx.globalAlpha = 1;
          ctx.fillStyle =
            inten > 0.78
              ? 'rgba(254, 240, 138, 0.92)'
              : inten > 0.56
              ? 'rgba(249, 115, 22, 0.88)'
              : 'rgba(220, 38, 38, 0.84)';
          ctx.fillRect(x, y, scale, scale);
        }
      }

      // 5) Reinforced AI Fireline cells
      if (layers.fireline && contained && contained.burnState[idx] === 3) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.88)';
        ctx.fillRect(x, y, scale, scale);
      }
    }
  }

  ctx.globalAlpha = 1;
  return canvas.toDataURL('image/png');
}

export default function NilgirisMap({
  grid,
  weather,
  output,
  ignitions,
  citizenPins,
  iotNodes,
  satelliteHotspots,
  stepIndex,
  maxSteps,
  isPlaying,
  playbackSpeed,
  baseMap,
  is3D,
  testFireMode,
  evacRoute,
  onToggle3D,
  onToggleTestFireMode,
  layers,
  onIgniteAt,
  onStepChange,
  onTogglePlay,
  onResetPlayback,
  onChangeSpeed,
}: NilgirisMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayRef = useRef<L.ImageOverlay | null>(null);
  const boxRef = useRef<L.Rectangle | null>(null);
  const vectorGroupRef = useRef<L.LayerGroup | null>(null);
  const landmarkGroupRef = useRef<L.LayerGroup | null>(null);
  const igniteCallbackRef = useRef(onIgniteAt);
  igniteCallbackRef.current = onIgniteAt;
  const boundsRef = useRef(grid.bounds);
  boundsRef.current = grid.bounds;
  const testModeRef = useRef(testFireMode);
  testModeRef.current = testFireMode;
  const gridRef = useRef(grid);
  gridRef.current = grid;
  const riskRef = useRef(output.oracle.riskGrid);
  riskRef.current = output.oracle.riskGrid;

  const boundsTuple = useMemo(
    () =>
      L.latLngBounds(
        [grid.bounds.south, grid.bounds.west],
        [grid.bounds.north, grid.bounds.east]
      ),
    [grid.bounds]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: grid.center,
      zoom: 12,
      minZoom: 3,
      maxZoom: 17,
      zoomControl: true,
    });

    vectorGroupRef.current = L.layerGroup().addTo(map);
    landmarkGroupRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!isInsideBounds(e.latlng.lat, e.latlng.lng, boundsRef.current)) return;
      if (testModeRef.current) {
        igniteCallbackRef.current(e.latlng.lat, e.latlng.lng);
      } else {
        // Safe Inspect mode: show real terrain info popup (NO accidental fire alert!)
        const g = gridRef.current;
        const { row, col } = latLngToCell(e.latlng.lat, e.latlng.lng, g.bounds);
        const idx = row * g.cols + col;
        const elev = g.elevation[idx] ?? 0;
        const slope = g.slopeDeg[idx] ?? 0;
        const fuelLabel = FUEL_METADATA[g.fuel[idx]]?.label ?? 'Forest';
        const risk = riskRef.current[idx] ?? 0;
        L.popup()
          .setLatLng(e.latlng)
          .setContent(
            `<div style="font-size:11px;min-width:170px">
              <strong style="color:#38bdf8">${g.regionName}</strong><br/>
              <span style="color:#94a3b8">${e.latlng.lat.toFixed(4)}°, ${e.latlng.lng.toFixed(4)}°</span><br/>
              Elev: <strong>${elev} m</strong> · Slope: <strong>${slope}°</strong><br/>
              Fuel: <strong>${fuelLabel}</strong><br/>
              Ignition Risk: <strong style="color:${risk >= 65 ? '#fb7185' : risk >= 45 ? '#fbbf24' : '#4ade80'}">${risk}/100</strong><br/>
              <span style="color:#94a3b8;font-size:9.5px">Turn on <b>Test Fire Mode</b> above to simulate a fire here.</span>
            </div>`
          )
          .openOn(map);
      }
    });

    map.fitBounds(boundsTuple, { padding: [18, 18] });
    mapRef.current = map;

    // Auto-resize map cleanly when switching mobile tabs or rotating phone/tablet
    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            setTimeout(() => map.invalidateSize(), 60);
          })
        : null;
    if (resizeObs && containerRef.current) {
      resizeObs.observe(containerRef.current);
    }

    return () => {
      resizeObs?.disconnect();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
      boxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamically fly to & frame ANY selected global forest
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (boxRef.current) {
      boxRef.current.setBounds(boundsTuple);
    } else {
      boxRef.current = L.rectangle(boundsTuple, {
        color: '#38bdf8',
        weight: 1.4,
        dashArray: '6 5',
        fill: false,
        opacity: 0.6,
        interactive: false,
      }).addTo(map);
    }

    if (overlayRef.current) {
      overlayRef.current.setBounds(boundsTuple);
    }

    map.fitBounds(boundsTuple, { padding: [18, 18], animate: true, duration: 0.9 });
  }, [boundsTuple]);

  // Swap base tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_URLS[baseMap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 17,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [baseMap]);

  // Render landmarks
  useEffect(() => {
    const group = landmarkGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!layers.landmarks) return;

    for (const lm of grid.landmarks) {
      const cls =
        lm.type === 'venue'
          ? 'landmark-label venue'
          : lm.type === 'settlement'
          ? 'landmark-label settlement'
          : 'landmark-label';

      const dotColor =
        lm.type === 'venue'
          ? '#f97316'
          : lm.type === 'settlement'
          ? '#38bdf8'
          : lm.type === 'peak'
          ? '#eab308'
          : lm.type === 'water'
          ? '#0ea5e9'
          : '#10b981';

      L.circleMarker([lm.lat, lm.lng], {
        radius: lm.type === 'venue' ? 5 : 3.5,
        color: '#0f172a',
        weight: 1.2,
        fillColor: dotColor,
        fillOpacity: 1,
      })
        .bindPopup(
          `<div style="font-size:11px;min-width:170px">
            <strong style="color:#f8fafc">${lm.name}</strong><br/>
            <span style="color:#94a3b8">Elev: ${lm.elevationM} m · ${lm.type.toUpperCase()}</span><br/>
            <span style="color:#cbd5e1;font-size:10px">${lm.description}</span>
          </div>`
        )
        .addTo(group);

      L.marker([lm.lat, lm.lng], {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<div class="${cls}" style="transform:translate(8px,-10px)">${lm.name.split(' (')[0]}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(group);
    }
  }, [layers.landmarks, grid.landmarks]);

  // Update raster heatmap / fire spread / fireline overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const url = buildOverlayDataUrl(grid, output, stepIndex, layers);
    if (!url) return;
    if (overlayRef.current) {
      overlayRef.current.setUrl(url);
    } else {
      overlayRef.current = L.imageOverlay(url, boundsTuple, {
        opacity: 0.9,
        interactive: false,
      }).addTo(map);
    }
  }, [grid, output, stepIndex, layers, boundsTuple]);

  // Update vector overlays: ignition markers, AI fireline polyline, A* unit routes & animated units
  useEffect(() => {
    const group = vectorGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Ignition origin pulses
    ignitions.forEach((ig, idx) => {
      L.marker([ig.lat, ig.lng], {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: `<div style="width:16px;height:16px;border-radius:50%;background:rgba(249,115,22,0.9);border:2px solid #fef08a;box-shadow:0 0 14px #f97316;transform:translate(-8px,-8px);display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:#0f172a">${idx + 1}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(group);

      // Animated Downwind Smoke Drift Plume Cone
      if (layers.smokePlume) {
        const pushRad = (((weather.windDirectionDeg + 180) % 360) * Math.PI) / 180;
        const lengthDeg = 0.04 + Math.min(0.08, (weather.windSpeedKmh / 40) * 0.07);
        const spreadRad = 0.28; // ~16 deg half-angle cone
        const p1: [number, number] = [ig.lat, ig.lng];
        const p2: [number, number] = [
          ig.lat + Math.cos(pushRad - spreadRad) * lengthDeg,
          ig.lng + Math.sin(pushRad - spreadRad) * lengthDeg,
        ];
        const p3: [number, number] = [
          ig.lat + Math.cos(pushRad + spreadRad) * lengthDeg,
          ig.lng + Math.sin(pushRad + spreadRad) * lengthDeg,
        ];
        L.polygon([p1, p2, p3], {
          color: '#cbd5e1',
          weight: 1,
          opacity: 0.35,
          fillColor: '#94a3b8',
          fillOpacity: 0.26,
          interactive: false,
        }).addTo(group);
      }
    });

    // Safe Evacuation Route (upwind away from active fire toward safest zone)
    if (layers.evacuation && ignitions.length > 0 && grid.landmarks.length > 0) {
      const ig = ignitions[0];
      const pushRad = (((weather.windDirectionDeg + 180) % 360) * Math.PI) / 180;
      const upwindLat = ig.lat - Math.cos(pushRad) * 0.048;
      const upwindLng = ig.lng - Math.sin(pushRad) * 0.048;

      // Pick landmark farthest from downwind smoke & closest to upwind vector
      let safeLm = grid.landmarks[0];
      let bestDist = Infinity;
      for (const lm of grid.landmarks) {
        const d = Math.hypot(lm.lat - upwindLat, lm.lng - upwindLng);
        if (d < bestDist) {
          bestDist = d;
          safeLm = lm;
        }
      }

      const evacMidLat = (ig.lat + safeLm.lat) / 2 - Math.cos(pushRad) * 0.01;
      const evacMidLng = (ig.lng + safeLm.lng) / 2 - Math.sin(pushRad) * 0.01;

      const routeCoords: [number, number][] =
        evacRoute && evacRoute.length >= 2
          ? evacRoute
          : [
              [ig.lat, ig.lng],
              [evacMidLat, evacMidLng],
              [safeLm.lat, safeLm.lng],
            ];

      L.polyline(routeCoords, {
        color: '#4ade80',
        weight: 3.5,
        opacity: 0.92,
        dashArray: evacRoute && evacRoute.length >= 2 ? undefined : '7 7',
        interactive: false,
      }).addTo(group);

      L.marker([safeLm.lat, safeLm.lng], {
        icon: L.divIcon({
          className: '',
          html: `<div style="transform:translate(-26px,8px);background:#15803d;color:#fff;font-size:8.5px;font-weight:800;padding:1.5px 5px;border-radius:4px;border:1px solid #86efac;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.6)">SAFE ZONE</div>`,
          iconSize: [0, 0],
        }),
      })
        .bindPopup(
          `<div style="font-size:11px"><strong>Recommended Evacuation Zone</strong><br/>${safeLm.name}<br/><span style="color:#4ade80">Upwind away from fire &amp; smoke drift</span></div>`
        )
        .addTo(group);
    }

    // IoT Forest Sensor Nodes (ESP32 / Arduino)
    if (layers.iotSensors) {
      iotNodes.forEach((n) => {
        L.circleMarker([n.lat, n.lng], {
          radius: n.alert ? 7 : 5,
          color: '#0f172a',
          weight: 1.5,
          fillColor: n.alert ? '#f43f5e' : '#34d399',
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:11px">
              <strong>${n.nodeId} — ${n.label}</strong><br/>
              Temp: ${n.tempC}°C · RH: ${n.humidityPct}%<br/>
              Smoke: <strong>${n.smokePpm} ppm</strong> · Soil: ${n.soilMoisturePct}%<br/>
              <span style="color:#94a3b8;font-size:9.5px">${n.source === 'live-hardware' ? 'Live Hardware POST' : 'Demo Node'} · Battery ${n.batteryPct}%</span>
            </div>`
          )
          .addTo(group);
      });
    }

    // Real NASA FIRMS Satellite Hotspots (only populated when API key is configured)
    satelliteHotspots.forEach((hs) => {
      L.circleMarker([hs.lat, hs.lng], {
        radius: 6,
        color: '#fef08a',
        weight: 1.8,
        fillColor: '#dc2626',
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<div style="font-size:11px">
            <strong>NASA FIRMS Detection</strong><br/>
            Brightness: ${hs.brightness} K · Confidence: ${hs.confidence}<br/>
            Time: ${hs.acqTime}<br/>
            Source: ${hs.source}
          </div>`
        )
        .addTo(group);
    });

    // Citizen Hazard Report Pins
    citizenPins.forEach((p) => {
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          className: '',
          html: `<div style="transform:translate(-10px,-10px);width:20px;height:20px;border-radius:50%;background:#e11d48;border:2px solid #fff;box-shadow:0 0 12px #e11d48;display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;font-weight:900">!</div>`,
          iconSize: [0, 0],
        }),
      })
        .bindPopup(
          `<div style="font-size:11px">
            <strong>Citizen Report: ${p.type}</strong><br/>
            ${p.note}<br/>
            <span style="color:#94a3b8;font-size:9.5px">Reported at ${p.time}</span>
          </div>`
        )
        .addTo(group);
    });

    // AI Fireline glowing polyline
    if (layers.fireline && output.fireline && output.fireline.polyline.length > 1) {
      L.polyline(output.fireline.polyline, {
        color: '#22d3ee',
        weight: 4,
        opacity: 0.9,
        dashArray: '8 4',
        interactive: false,
      }).addTo(group);
    }

    // Autonomous unit routes & animated markers
    if (layers.units) {
      const progress = maxSteps > 0 ? Math.min(1, stepIndex / Math.max(1, maxSteps * 0.45)) : 0;

      output.units.forEach((u) => {
        if (u.route.length > 1) {
          L.polyline(u.route, {
            color: u.type === 'drone' ? '#38bdf8' : u.type === 'engine' ? '#fbbf24' : '#34d399',
            weight: u.type === 'drone' ? 2 : 2.5,
            opacity: 0.72,
            dashArray: u.type === 'drone' ? '4 5' : undefined,
            interactive: false,
          }).addTo(group);
        }

        const pos = interpolateRoute(u.route, u.status === 'STANDBY' ? 0 : progress, grid.center);
        const bg =
          u.type === 'drone' ? '#0ea5e9' : u.type === 'engine' ? '#f59e0b' : '#10b981';
        const glyph = u.type === 'drone' ? 'DR' : u.type === 'engine' ? 'FE' : 'RG';

        L.marker(pos, {
          icon: L.divIcon({
            className: '',
            html: `<div style="transform:translate(-11px,-11px);width:22px;height:22px;border-radius:6px;background:${bg};border:1.8px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:800;color:#020617;font-family:monospace">${glyph}</div>`,
            iconSize: [0, 0],
          }),
        })
          .bindPopup(
            `<div style="font-size:11px">
              <strong>${u.name}</strong> (${u.status})<br/>
              Base: ${u.homeLandmark}<br/>
              ETA: ${u.etaMin} min · Distance: ${u.distanceKm} km<br/>
              <span style="color:#94a3b8;font-size:10px">${u.capacityLabel}</span>
            </div>`
          )
          .addTo(group);
      });
    }
  }, [
    output,
    ignitions,
    citizenPins,
    iotNodes,
    satelliteHotspots,
    stepIndex,
    maxSteps,
    layers.fireline,
    layers.units,
    layers.smokePlume,
    layers.evacuation,
    layers.iotSensors,
    grid.center,
    grid.landmarks,
    evacRoute,
    weather.windDirectionDeg,
    weather.windSpeedKmh,
  ]);

  const currentStepData =
    output.containedSteps[Math.min(stepIndex, Math.max(0, output.containedSteps.length - 1))];
  const pushDeg = (weather.windDirectionDeg + 180) % 360;
  const fogOpacity = weather.visibilityPct < 50 ? Math.min(0.85, (55 - weather.visibilityPct) / 45) : 0;

  return (
    <div
      className="relative h-full min-h-[380px] sm:min-h-[480px] rounded-xl overflow-hidden border border-[#1b273d] bg-[#060b14]"
      style={{ perspective: is3D ? '1100px' : 'none' }}
    >
      <div
        ref={containerRef}
        className="w-full h-full z-0 cursor-crosshair transition-transform duration-700 ease-out"
        style={
          is3D
            ? {
                transform: 'rotateX(46deg) scale(1.18)',
                transformOrigin: '50% 62%',
                filter: 'contrast(1.06) saturate(1.12)',
              }
            : undefined
        }
      />

      {/* Atmospheric Dense Fog Overlay (Hour 12: The Fog Descends) */}
      {fogOpacity > 0 && (
        <div className="absolute inset-0 fog-veil z-[400]" style={{ opacity: fogOpacity }} />
      )}

      {/* Top-left Map Mode Toggle: Safe Inspect vs Test Fire */}
      <div className="absolute top-2.5 left-12 sm:top-3 sm:left-14 z-[500] flex flex-wrap items-center gap-1.5 max-w-[58%] sm:max-w-none">
        <button
          type="button"
          onClick={onToggleTestFireMode}
          className={`px-2.5 py-1 rounded-lg backdrop-blur border text-[9.5px] sm:text-[10.5px] font-bold flex items-center gap-1.5 shadow-lg transition-colors cursor-pointer ${
            testFireMode
              ? 'bg-orange-500 border-orange-300 text-slate-950'
              : 'bg-[#060b14]/90 border-[#1f304d] text-slate-100 hover:border-orange-400'
          }`}
          title="Toggle between safe Inspect mode and Test Fire simulation mode"
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              testFireMode ? 'bg-slate-950 animate-pulse' : 'bg-emerald-400'
            }`}
          />
          <span>{testFireMode ? 'TEST FIRE ON (Tap Map)' : 'Inspect Mode · Test Fire'}</span>
        </button>
        {fogOpacity > 0 && (
          <div className="px-2 py-0.5 rounded-lg bg-slate-200/90 text-slate-900 text-[9.5px] font-bold uppercase tracking-wide shadow pointer-events-none">
            Fog · {weather.visibilityPct}%
          </div>
        )}
      </div>

      {/* Top-right Wind Compass + 3D Mountain Tilt Button */}
      <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-[500] flex flex-col items-end gap-1.5">
        <div className="bg-[#060b14]/90 backdrop-blur border border-[#1f304d] rounded-xl p-1.5 sm:p-2.5 flex items-center gap-1.5 sm:gap-2.5 shadow-lg">
          <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-slate-600 flex items-center justify-center bg-[#0b1220]">
            <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
            <div
              className="absolute inset-0 flex items-start justify-center"
              style={{ transform: `rotate(${pushDeg}deg)` }}
            >
              <div className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[8px] sm:border-l-[4px] sm:border-r-[4px] sm:border-b-[9px] border-l-transparent border-r-transparent border-b-orange-400 -mt-0.5" />
            </div>
          </div>
          <div className="text-[9px] sm:text-[10px] leading-tight">
            <div className="text-slate-400 uppercase font-mono">Wind</div>
            <div className="text-[10.5px] sm:text-xs font-bold font-mono text-orange-300">
              {weather.windSpeedKmh} → {degToCompass(pushDeg)}
            </div>
            <div className="hidden sm:block text-[9.5px] text-slate-400 font-mono">
              Elev {grid.elevationMin}–{grid.elevationMax}m
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle3D}
          className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold font-mono flex items-center gap-1 shadow-lg transition-colors cursor-pointer ${
            is3D
              ? 'bg-orange-500 border-orange-300 text-slate-950'
              : 'bg-[#060b14]/90 border-[#1f304d] text-slate-200 hover:border-orange-400'
          }`}
          title="Toggle 3D tilted mountain relief view"
        >
          <Box className="w-3.5 h-3.5" />
          {is3D ? '3D VIEW ON' : '3D TILT'}
        </button>
      </div>

      {/* Bottom Compact Map Legend */}
      <div className="hidden md:flex absolute bottom-[68px] left-3 z-[500] bg-[#060b14]/86 backdrop-blur border border-[#1f304d] rounded-lg px-2.5 py-1.5 items-center gap-3 text-[10px] text-slate-300">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-yellow-300" /> Active Fire
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-orange-400/50 border border-orange-300/70" /> No AI Spread
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" /> AI Fireline
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-600/60" /> High Risk
        </span>
      </div>

      {/* Floating Simulation Time Scrubber Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-[500] bg-[#060b14]/92 backdrop-blur-md border border-[#1f304d] rounded-xl px-3 py-2 flex items-center gap-3 shadow-xl">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onTogglePlay}
            disabled={maxSteps === 0}
            className="w-8 h-8 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
            title={isPlaying ? 'Pause simulation' : 'Play 3-hour spread'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            onClick={onResetPlayback}
            disabled={maxSteps === 0}
            className="w-8 h-8 rounded-lg bg-[#101c33] hover:bg-[#192b4d] disabled:opacity-40 text-slate-300 flex items-center justify-center border border-[#223454] transition-colors"
            title="Reset timeline to t+0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[10px] font-mono mb-1">
            <span className="text-orange-300 font-semibold">
              SIM TIME: t+{stepIndex * 15} min / t+{maxSteps * 15} min
            </span>
            <span className="text-slate-300 hidden sm:inline">
              {currentStepData
                ? `Active: ${currentStepData.activeHa} ha · Total: ${currentStepData.burnedHa} ha`
                : 'Monitoring Standby'}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, maxSteps)}
            value={Math.min(stepIndex, maxSteps)}
            onChange={(e) => onStepChange(Number(e.target.value))}
            className="tactical-slider"
            disabled={maxSteps === 0}
          />
        </div>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          {([1, 2, 4] as const).map((s) => (
            <button
              key={s}
              onClick={() => onChangeSpeed(s)}
              className={`px-1.5 py-1 rounded text-[10px] font-mono font-semibold border transition-colors ${
                playbackSpeed === s
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-[#0b1220] border-[#1b273d] text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
