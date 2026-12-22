'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Bell,
  BellRing,
  Bot,
  CloudFog,
  Droplets,
  FileDown,
  Flame,
  Globe,
  Languages,
  Layers,
  Map as MapIcon,
  RefreshCw,
  Satellite,
  Search,
  Share2,
  SlidersHorizontal,
  Sunrise,
  Thermometer,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Wind,
  Zap,
} from 'lucide-react';
import {
  FUEL_METADATA,
  GLOBAL_FOREST_PRESETS,
  buildBoundsAround,
  buildRegionTerrainGrid,
  NILGIRIS_BOUNDS,
  findNearestLandmark,
} from '@/lib/nilgirisData';
import { runCommanderOrchestration } from '@/lib/agents/commanderAgent';
import { assessMultiHazards } from '@/lib/hazards';
import { exportIncidentReportPdf } from '@/lib/exportReport';
import { I18N, LANGUAGE_OPTIONS } from '@/lib/i18n';
import {
  playAlertChime,
  sendBrowserNotification,
  speakTextSafely,
  stopSpeaking,
} from '@/lib/audio';
import {
  AppLanguage,
  ForestLocation,
  FuelType,
  TerrainGrid,
  WeatherState,
} from '@/lib/types';
import type { AirQualityResponse } from '@/app/api/air-quality/route';
import type { SatelliteHotspot } from '@/app/api/hotspots/route';
import type { IoTSensorReading } from '@/app/api/iot/route';
import type { BaseMapStyle, CitizenPin, LayerVisibility } from './NilgirisMap';
import AgentCommsPanel from './AgentCommsPanel';
import TelemetryPanel from './TelemetryPanel';
import SunFireGuidePanel from './SunFireGuidePanel';
import MultiHazardPanel from './MultiHazardPanel';
import AirQualityIoTPanel from './AirQualityIoTPanel';
import ReportShareModal from './ReportShareModal';

const NilgirisMap = dynamic(() => import('./NilgirisMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full min-h-[480px] rounded-xl border border-[#1b273d] bg-[#0b1220] flex items-center justify-center text-xs text-slate-400">
      Initializing Global Satellite Forest Map...
    </div>
  ),
});

const INITIAL_FOREST = GLOBAL_FOREST_PRESETS[0];

const INITIAL_WEATHER: WeatherState = {
  temperatureC: 24,
  humidityPct: 42,
  windSpeedKmh: 19,
  windDirectionDeg: 240,
  precipitationMm: 0,
  visibilityPct: 88,
  cloudCoverPct: 28,
  source: 'simulated-override',
  locationLabel: `${INITIAL_FOREST.name} (${INITIAL_FOREST.lat.toFixed(2)}°, ${INITIAL_FOREST.lng.toFixed(2)}°)`,
  timezone: 'IST',
  sunrise: '06:28',
  sunset: '18:05',
  peakFireStart: '12:00',
  peakFireEnd: '16:00',
  peakFireScore: 56,
  safeWindow: '04:00 – 08:00',
  updatedAt: '',
};

export default function FirelineDashboard() {
  const [lang, setLang] = useState<AppLanguage>('en');
  const [mobileTab, setMobileTab] = useState<'map' | 'controls' | 'agents' | 'guide'>('map');
  const [activeForest, setActiveForest] = useState<ForestLocation>(INITIAL_FOREST);
  const [grid, setGrid] = useState<TerrainGrid>(() => buildRegionTerrainGrid(INITIAL_FOREST));
  const [weather, setWeather] = useState<WeatherState>(INITIAL_WEATHER);
  const [liveWeatherCache, setLiveWeatherCache] = useState<WeatherState | null>(null);
  const prevWeatherRef = useRef<WeatherState | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ForestLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [ignitions, setIgnitions] = useState<{ lat: number; lng: number }[]>([
    { lat: 11.391, lng: 76.742 },
  ]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('live');
  const [replanEvent, setReplanEvent] = useState<string | undefined>(undefined);

  const [loadingLive, setLoadingLive] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [notifEnabled, setNotifEnabled] = useState<boolean>(false);
  const [liveAlert, setLiveAlert] = useState<{
    id: string;
    title: string;
    detail: string;
    severity: 'fire' | 'hazard';
    time: string;
  } | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(6);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);
  const [baseMap, setBaseMap] = useState<BaseMapStyle>('satellite');
  const [is3D, setIs3D] = useState<boolean>(false);
  const [reportOpen, setReportOpen] = useState<boolean>(false);
  const [citizenPins, setCitizenPins] = useState<CitizenPin[]>([]);
  const [airQuality, setAirQuality] = useState<AirQualityResponse | null>(null);
  const [hotspotsInfo, setHotspotsInfo] = useState<{
    configured: boolean;
    hotspots: SatelliteHotspot[];
    message?: string;
  }>({ configured: false, hotspots: [] });
  const [iotMode, setIotMode] = useState<'demo-simulated' | 'live-hardware'>('demo-simulated');
  const [iotNodes, setIotNodes] = useState<IoTSensorReading[]>([]);
  const [evacRoute, setEvacRoute] = useState<[number, number][]>([]);
  const alertedIoTNodesRef = useRef<Set<string>>(new Set());
  const [layers, setLayers] = useState<LayerVisibility>({
    riskHeatmap: true,
    fuelZones: false,
    activeFire: true,
    uncontainedGhost: true,
    fireline: true,
    units: true,
    landmarks: true,
    smokePlume: true,
    evacuation: true,
    iotSensors: true,
  });

  const triggerInstantAlert = useCallback(
    (title: string, detail: string, severity: 'fire' | 'hazard' = 'fire') => {
      const time = new Date().toLocaleTimeString('en-IN', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLiveAlert({ id: `${Date.now()}`, title, detail, severity, time });
      if (soundEnabled) playAlertChime(severity === 'fire' ? 'fire' : 'info');
      void sendBrowserNotification(title, detail);
    },
    [soundEnabled]
  );

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifEnabled(perm === 'granted');
      if (perm === 'granted') {
        triggerInstantAlert(
          lang === 'ta' ? 'அறிவிப்பு இயக்கப்பட்டது!' : 'Live Alerts Enabled!',
          lang === 'ta'
            ? 'எந்தக் காட்டிலும் தீ அல்லது மண் சரிவு அபாயம் வந்தால் உடனே அறிவிப்பு வரும்.'
            : 'You will get instant alerts whenever fire or landslide danger rises.',
          'hazard'
        );
      }
    } catch {
      // noop
    }
  };

  const isTa = lang === 'ta';
  const t = I18N[lang];

  // Fetch REAL live weather + sun times + 24h forecast + real elevation DEM + AQI + NASA FIRMS + IoT
  const fetchForestEnvironment = useCallback(async (forest: ForestLocation) => {
    setLoadingLive(true);
    const bounds =
      forest.id === 'ooty-nilgiris'
        ? NILGIRIS_BOUNDS
        : buildBoundsAround(forest.lat, forest.lng, 12);

    try {
      const [wRes, eRes, aRes, hRes, iRes] = await Promise.all([
        fetch(
          `/api/weather?lat=${forest.lat}&lng=${forest.lng}&name=${encodeURIComponent(
            forest.name
          )}`,
          { cache: 'no-store' }
        ),
        fetch(
          `/api/elevation?south=${bounds.south}&north=${bounds.north}&west=${bounds.west}&east=${bounds.east}`,
          { cache: 'no-store' }
        ),
        fetch(`/api/air-quality?lat=${forest.lat}&lng=${forest.lng}`, { cache: 'no-store' }),
        fetch(
          `/api/hotspots?south=${bounds.south}&north=${bounds.north}&west=${bounds.west}&east=${bounds.east}`,
          { cache: 'no-store' }
        ),
        fetch(`/api/iot?lat=${forest.lat}&lng=${forest.lng}`, { cache: 'no-store' }),
      ]);

      if (wRes.ok) {
        const wData: WeatherState = await wRes.json();
        setLiveWeatherCache(wData);
        setWeather(wData);
      }

      if (eRes.ok) {
        const eData: { source: string; elevation: number[] | null } = await eRes.json();
        if (Array.isArray(eData.elevation) && eData.elevation.length > 0) {
          setGrid(buildRegionTerrainGrid(forest, eData.elevation));
        } else {
          setGrid(buildRegionTerrainGrid(forest));
        }
      } else {
        setGrid(buildRegionTerrainGrid(forest));
      }

      if (aRes.ok) {
        setAirQuality(await aRes.json());
      }
      if (hRes.ok) {
        setHotspotsInfo(await hRes.json());
      }
      if (iRes.ok) {
        const iData: { mode: 'demo-simulated' | 'live-hardware'; nodes: IoTSensorReading[] } =
          await iRes.json();
        setIotMode(iData.mode);
        setIotNodes(iData.nodes ?? []);
      }
    } catch {
      setGrid(buildRegionTerrainGrid(forest));
    } finally {
      setLoadingLive(false);
    }
  }, []);

  // Load initial forest on mount
  useEffect(() => {
    void fetchForestEnvironment(INITIAL_FOREST);
  }, [fetchForestEnvironment]);

  // Real-Time 30s Auto-Watch for live IoT hardware spikes & NASA FIRMS satellite hotspots
  useEffect(() => {
    const interval = setInterval(async () => {
      const bounds =
        activeForest.id === 'ooty-nilgiris'
          ? NILGIRIS_BOUNDS
          : buildBoundsAround(activeForest.lat, activeForest.lng, 12);
      try {
        const [iRes, hRes] = await Promise.all([
          fetch(`/api/iot?lat=${activeForest.lat}&lng=${activeForest.lng}`, { cache: 'no-store' }),
          fetch(
            `/api/hotspots?south=${bounds.south}&north=${bounds.north}&west=${bounds.west}&east=${bounds.east}`,
            { cache: 'no-store' }
          ),
        ]);
        if (iRes.ok) {
          const iData: { mode: 'demo-simulated' | 'live-hardware'; nodes: IoTSensorReading[] } =
            await iRes.json();
          setIotMode(iData.mode);
          setIotNodes(iData.nodes ?? []);
          for (const node of iData.nodes ?? []) {
            if (node.alert && !alertedIoTNodesRef.current.has(`${node.nodeId}-${node.updatedAt}`)) {
              alertedIoTNodesRef.current.add(`${node.nodeId}-${node.updatedAt}`);
              setIgnitions((prev) => [...prev.slice(-3), { lat: node.lat, lng: node.lng }]);
              triggerInstantAlert(
                `📡 IoT FIRE ALERT — ${node.nodeId}`,
                `Smoke ${node.smokePpm} ppm / Temp ${node.tempC}°C detected at ${node.label}. Auto-response triggered!`,
                'fire'
              );
            }
          }
        }
        if (hRes.ok) {
          setHotspotsInfo(await hRes.json());
        }
      } catch {
        // Silent retry next tick
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [activeForest, triggerInstantAlert]);

  // Fetch REAL road-network evacuation route (OSRM) from active fire to safest upwind landmark
  useEffect(() => {
    if (ignitions.length === 0 || grid.landmarks.length === 0) {
      setEvacRoute([]);
      return;
    }
    const ig = ignitions[0];
    const pushRad = (((weather.windDirectionDeg + 180) % 360) * Math.PI) / 180;
    const upwindLat = ig.lat - Math.cos(pushRad) * 0.048;
    const upwindLng = ig.lng - Math.sin(pushRad) * 0.048;

    let safeLm = grid.landmarks[0];
    let bestDist = Infinity;
    for (const lm of grid.landmarks) {
      const d = Math.hypot(lm.lat - upwindLat, lm.lng - upwindLng);
      if (d < bestDist) {
        bestDist = d;
        safeLm = lm;
      }
    }

    let cancelled = false;
    fetch(
      `/api/route?fromLat=${ig.lat}&fromLng=${ig.lng}&toLat=${safeLm.lat}&toLng=${safeLm.lng}`,
      { cache: 'no-store' }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { coords?: [number, number][] } | null) => {
        if (!cancelled && Array.isArray(d?.coords) && d.coords.length >= 2) {
          setEvacRoute(d.coords);
        }
      })
      .catch(() => {
        if (!cancelled) setEvacRoute([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ignitions, grid.landmarks, weather.windDirectionDeg]);

  // Switch active forest cleanly (works for ANY location worldwide!)
  const handleSelectForest = useCallback(
    (forest: ForestLocation) => {
      setDropdownOpen(false);
      setSearchQuery('');
      setActiveForest(forest);
      setActiveScenarioId('live');
      setReplanEvent(undefined);
      prevWeatherRef.current = null;
      // Place default demo ignition slightly offset from center
      setGrid(buildRegionTerrainGrid(forest));
      const ignLat = forest.id === 'ooty-nilgiris' ? 11.391 : +(forest.lat - 0.015).toFixed(4);
      const ignLng = forest.id === 'ooty-nilgiris' ? 76.742 : +(forest.lng + 0.018).toFixed(4);
      setIgnitions([{ lat: ignLat, lng: ignLng }]);
      setStepIndex(4);
      setIsPlaying(false);
      void fetchForestEnvironment(forest);
    },
    [fetchForestEnvironment]
  );

  // Live global geocoding search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(GLOBAL_FOREST_PRESETS.slice(0, 7));
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
        if (res.ok) {
          const data: { results: ForestLocation[] } = await res.json();
          setSearchResults(data.results ?? []);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Closed-loop 5-agent Commander orchestration
  const output = useMemo(() => {
    return runCommanderOrchestration(
      grid,
      weather,
      ignitions,
      prevWeatherRef.current,
      replanEvent
    );
  }, [grid, weather, ignitions, replanEvent]);

  // Multi-hazard real-world risk assessments (Fire, Landslide, Fog, Wind, Flash Flood)
  const hazards = useMemo(() => {
    return assessMultiHazards(grid, weather, output.sentinel);
  }, [grid, weather, output.sentinel]);

  const maxSteps = Math.max(0, output.containedSteps.length - 1);

  // Playback timer
  useEffect(() => {
    if (!isPlaying || maxSteps === 0) return;
    const intervalMs = Math.round(900 / playbackSpeed);
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= maxSteps) {
          setIsPlaying(false);
          return maxSteps;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, maxSteps, playbackSpeed]);

  // Stop speech on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Accessible Voice Read-Aloud (cross-browser safe, works even if Tamil voice isn't installed!)
  const handleSpeakSummary = useCallback(() => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      setVoiceStatus('');
      return;
    }

    const sunrise = weather.sunrise ?? '06:20';
    const sunset = weather.sunset ?? '18:10';
    const peakStart = weather.peakFireStart ?? '12:00';
    const peakEnd = weather.peakFireEnd ?? '16:00';
    const landslide = hazards.find((h) => h.id === 'landslide');

    const text = isTa
      ? `${activeForest.name} வானிலை தகவல். தற்போதைய தீ அபாய நிலை ${output.sentinel.riskLevel}. ` +
        `இன்று சூரியன் ${sunrise} மணிக்கு உதித்து ${sunset} மணிக்கு மறையும். ` +
        `அதிக தீ ஆபத்து நேரம் ${peakStart} முதல் ${peakEnd} வரை. ` +
        `மண் சரிவு அபாயம் ${landslide?.level ?? 'LOW'}. ` +
        `காற்று ${weather.windSpeedKmh} கிலோமீட்டர் வேகத்தில் தீயை ${output.sentinel.windVector.label} திசையில் தள்ளும்.`
      : `Fireline AI alert report for ${activeForest.name}. Current fire risk is ${output.sentinel.riskLevel}. ` +
        `Sunrise is at ${sunrise} and sunset is at ${sunset}. ` +
        `Peak fire danger today is between ${peakStart} and ${peakEnd}. ` +
        `Landslide risk is ${landslide?.level ?? 'LOW'}. ` +
        `Wind is ${weather.windSpeedKmh} kilometers per hour, pushing smoke toward ${output.sentinel.windVector.label}. ` +
        `Our AI fireline plan saves approximately ${output.impact.hectaresSaved} hectares of forest.`;

    speakTextSafely(
      text,
      lang,
      (info) => {
        setIsSpeaking(true);
        setVoiceStatus(info);
      },
      () => {
        setIsSpeaking(false);
      },
      (err) => {
        setIsSpeaking(false);
        setVoiceStatus(err);
      }
    );
  }, [isSpeaking, isTa, lang, activeForest.name, weather, output, hazards]);

  const updateWeatherField = <K extends keyof WeatherState>(key: K, value: WeatherState[K]) => {
    prevWeatherRef.current = weather;
    setReplanEvent(undefined);
    setActiveScenarioId('custom');
    setWeather((prev) => ({
      ...prev,
      [key]: value,
      source: 'simulated-override',
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleIgniteAt = useCallback(
    (lat: number, lng: number) => {
      setReplanEvent(undefined);
      setIgnitions((prev) => [...prev.slice(-3), { lat, lng }]);
      setStepIndex(0);
      setIsPlaying(true);
      const lm = findNearestLandmark(lat, lng, grid.landmarks);
      triggerInstantAlert(
        isTa
          ? `🚨 தீ எச்சரிக்கை — ${grid.regionName}`
          : `🚨 FIRE ALERT — ${grid.regionName}`,
        isTa
          ? `${lm.name} அருகே தீ கண்டறியப்பட்டது (${lat.toFixed(3)}°, ${lng.toFixed(3)}°). 5 AI Agents உடனே Fireline & மீட்புக் குழுக்களை அனுப்பியுள்ளன!`
          : `Fire detected near ${lm.name} (${lat.toFixed(3)}°, ${lng.toFixed(3)}°). 5 AI Agents deployed Fireline & rescue routes!`,
        'fire'
      );
    },
    [grid.landmarks, grid.regionName, isTa, triggerInstantAlert]
  );

  const handleRunScenario = (id: 'live' | 'gale' | 'shift' | 'fog') => {
    setActiveScenarioId(id);
    prevWeatherRef.current = weather;
    const baseLat = activeForest.lat;
    const baseLng = activeForest.lng;

    if (id === 'live') {
      if (liveWeatherCache) setWeather(liveWeatherCache);
      else void fetchForestEnvironment(activeForest);
      setReplanEvent(undefined);
    } else if (id === 'gale') {
      setWeather((prev) => ({
        ...prev,
        temperatureC: 32,
        humidityPct: 24,
        windSpeedKmh: 34,
        windDirectionDeg: 225,
        visibilityPct: 92,
        precipitationMm: 0,
        source: 'simulated-override',
      }));
      setIgnitions([{ lat: +(baseLat - 0.02).toFixed(4), lng: +(baseLng - 0.02).toFixed(4) }]);
      setReplanEvent(undefined);
    } else if (id === 'shift') {
      setWeather((prev) => ({
        ...prev,
        temperatureC: 28,
        humidityPct: 28,
        windSpeedKmh: 32,
        windDirectionDeg: 110,
        visibilityPct: 88,
        precipitationMm: 0,
        source: 'simulated-override',
      }));
      setIgnitions([{ lat: +(baseLat - 0.008).toFixed(4), lng: +(baseLng + 0.03).toFixed(4) }]);
      setReplanEvent(`Sudden wind shift toward ${activeForest.name} settlements — AI re-routed!`);
    } else {
      setWeather((prev) => ({
        ...prev,
        temperatureC: 14,
        humidityPct: 68,
        windSpeedKmh: 22,
        windDirectionDeg: 270,
        visibilityPct: 22,
        precipitationMm: 0.2,
        source: 'simulated-override',
      }));
      setIgnitions([{ lat: +(baseLat + 0.022).toFixed(4), lng: +(baseLng - 0.02).toFixed(4) }]);
      setReplanEvent('Dense fog (22% visibility) — UAV & rescue units slowed!');
    }
    setStepIndex(0);
    setIsPlaying(true);
  };

  const handleInjectWindShift = () => {
    prevWeatherRef.current = weather;
    setWeather((prev) => ({
      ...prev,
      windSpeedKmh: Math.min(45, prev.windSpeedKmh + 18),
      windDirectionDeg: (prev.windDirectionDeg + 115) % 360,
      source: 'simulated-override',
      updatedAt: new Date().toISOString(),
    }));
    setReplanEvent(`Sudden wind shift (+18 km/h, 115° swing) in ${activeForest.name} — fireline re-optimized!`);
    triggerInstantAlert(
      isTa ? '⚡ காற்று திசை மாற்ற எச்சரிக்கை!' : '⚡ WIND SHIFT ALERT!',
      isTa
        ? `${activeForest.name} பகுதியில் காற்று திசை 115° மாறியுள்ளது. AI Fireline உடனே புதுப்பிக்கப்பட்டது!`
        : `Wind swung 115° in ${activeForest.name} (+18 km/h). AI Fireline automatically re-planned!`,
      'fire'
    );
    if (ignitions.length > 0) setStepIndex(Math.min(maxSteps, Math.max(2, stepIndex)));
  };

  const handleTriggerFog = () => {
    prevWeatherRef.current = weather;
    setWeather((prev) => ({
      ...prev,
      visibilityPct: 20,
      humidityPct: Math.max(prev.humidityPct, 74),
      cloudCoverPct: 95,
      source: 'simulated-override',
      updatedAt: new Date().toISOString(),
    }));
    setReplanEvent('Dense fog (20% visibility) — UAV & ground units throttled!');
    triggerInstantAlert(
      isTa ? '🌫️ அடர் மூடுபனி எச்சரிக்கை!' : '🌫️ DENSE FOG ADVISORY!',
      isTa
        ? `${activeForest.name} பகுதியில் பார்வைத் திறன் 20% ஆகக் குறைந்துள்ளது. வாகனங்கள் & ட்ரோன் வேகம் குறைக்கப்பட்டது.`
        : `Visibility dropped to 20% in ${activeForest.name}. UAV drones & ground units slowed.`,
      'hazard'
    );
  };

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Big traffic-light safety banner style (translated across all 5 languages!)
  const safetyBanner =
    output.sentinel.riskLevel === 'EXTREME'
      ? {
          bg: 'bg-rose-500/15 border-rose-500/50 text-rose-100',
          dot: 'bg-rose-500',
          label: t.extTitle,
          sub: t.extSub,
        }
      : output.sentinel.riskLevel === 'HIGH'
      ? {
          bg: 'bg-orange-500/15 border-orange-500/50 text-orange-100',
          dot: 'bg-orange-500',
          label: t.highTitle,
          sub: t.highSub,
        }
      : output.sentinel.riskLevel === 'MODERATE'
      ? {
          bg: 'bg-amber-500/15 border-amber-500/45 text-amber-100',
          dot: 'bg-amber-400',
          label: t.modTitle,
          sub: t.modSub,
        }
      : {
          bg: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-100',
          dot: 'bg-emerald-400',
          label: t.safeTitle,
          sub: t.safeSub,
        };

  return (
    <div className="min-h-screen flex flex-col bg-[#060b14] text-slate-100 pb-20 lg:pb-0">
      {/* TOP COMMAND HEADER WITH GLOBAL FOREST SEARCH */}
      <header className="px-3 py-2.5 border-b border-[#1b273d] bg-[#080f1c]/95 backdrop-blur sticky top-0 z-[650]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center shadow-lg shadow-orange-950/50">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  FIRELINE AI
                </h1>
                <span className="text-[9.5px] font-mono font-semibold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/40 flex items-center gap-1">
                  <Globe className="w-3 h-3" /> GLOBAL
                </span>
                <span
                  className={`text-[9.5px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                    weather.source === 'live-open-meteo'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {weather.source === 'live-open-meteo' ? t.liveWeather : t.simOverride}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-400">
                {activeForest.name} · {activeForest.country}
                {grid.source === 'live-open-meteo-dem' ? ' · Real DEM' : ' · Auto DEM'}
              </p>
            </div>
          </div>

          {/* GLOBAL FOREST SEARCH BAR */}
          <div className="relative flex-1 min-w-[230px] max-w-md">
            <div className="flex items-center bg-[#0d1628] border border-[#243757] focus-within:border-orange-500 rounded-xl px-2.5 py-1.5 gap-2">
              <Search className="w-4 h-4 text-orange-400 shrink-0" />
              <input
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder={t.searchPlaceholder}
                className="w-full bg-transparent text-sm sm:text-xs text-white placeholder:text-slate-400 focus:outline-none"
              />
              {searching && <RefreshCw className="w-3.5 h-3.5 text-slate-400 animate-spin" />}
            </div>

            {dropdownOpen && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#0b1220] border border-[#2a3f63] shadow-2xl overflow-hidden z-[700] max-h-72 overflow-y-auto">
                {searchResults.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onMouseDown={() => handleSelectForest(f)}
                    className="w-full text-left px-3 py-2 hover:bg-[#14223a] border-b border-[#162238] last:border-0 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{f.name}</span>
                      <span className="text-[9.5px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                        {f.country}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {f.description || `${f.region} · ${f.lat.toFixed(2)}°, ${f.lng.toFixed(2)}°`}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions: 5-Language selector + Report/WhatsApp + PDF + Voice + Alerts + Sync */}
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-orange-500/15 border border-orange-500/40 text-[11px] font-bold text-orange-200">
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as AppLanguage)}
                className="bg-transparent focus:outline-none cursor-pointer text-orange-100"
                aria-label="Language"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-[#0b1220] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/50 text-[11px] font-semibold text-emerald-200 transition-colors"
              title="Report smoke/hazard with GPS or share via WhatsApp/SMS"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.reportSmoke}</span>
            </button>

            <button
              type="button"
              onClick={() => exportIncidentReportPdf(grid, weather, output, hazards, airQuality)}
              className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/40 text-[11px] font-semibold text-indigo-200 transition-colors"
              title="Download / print official PDF Incident Brief"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{t.exportReport}</span>
            </button>

            <button
              onClick={handleSpeakSummary}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                isSpeaking
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/40 text-sky-200'
              }`}
              title="Hear safety report read aloud"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isSpeaking ? t.stop : t.listen}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                soundEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#0d1628] border-[#1b273d] text-slate-400'
              }`}
              title={soundEnabled ? 'Mute alert chime' : 'Unmute alert chime'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className={`hidden sm:flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                notifEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200'
              }`}
              title="Enable instant desktop fire & landslide notifications"
            >
              {notifEnabled ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{notifEnabled ? t.alertsOn : t.alerts}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchForestEnvironment(activeForest)}
              disabled={loadingLive}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#101c33] hover:bg-[#192b4d] border border-[#223454] text-[11px] font-medium text-sky-200 transition-colors"
              title="Refresh live weather & elevation"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">{t.syncLive}</span>
            </button>
          </div>
        </div>

        {/* GLOBAL FOREST QUICK-JUMP STRIP */}
        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <span className="text-[10px] font-mono uppercase text-slate-500 mr-1 shrink-0">
            {t.forests}
          </span>
          {GLOBAL_FOREST_PRESETS.map((f) => {
            const active = activeForest.id === f.id;
            return (
              <button
                key={f.id}
                onClick={() => handleSelectForest(f)}
                className={`shrink-0 px-2.5 py-1 rounded-lg border text-[10.5px] font-medium transition-colors ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#0b1220] border-[#1b273d] text-slate-300 hover:border-[#30466b]'
                }`}
              >
                {f.name.split(' (')[0]}
              </button>
            );
          })}
        </div>
      </header>

      {/* INSTANT FIRE / HAZARD ALERT BANNER (Appears immediately whenever fire/shift/fog happens!) */}
      {liveAlert && (
        <div className="px-3 pt-2.5">
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-lg ${
              liveAlert.severity === 'fire'
                ? 'bg-rose-600/25 border-rose-500 text-rose-100 animate-pulse'
                : 'bg-amber-500/20 border-amber-400 text-amber-100'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BellRing className="w-5 h-5 shrink-0 text-white" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold flex items-center gap-2 flex-wrap">
                  <span>{liveAlert.title}</span>
                  <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-black/40">
                    {liveAlert.time}
                  </span>
                </div>
                <div className="text-[11px] opacity-95">{liveAlert.detail}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveAlert(null)}
              className="p-1 rounded-lg bg-black/30 hover:bg-black/50 text-white shrink-0"
              title="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SIMPLE TRAFFIC-LIGHT SAFETY BANNER (EASY FOR EVERYONE!) */}
      <div className="px-3 pt-2.5">
        <div
          className={`rounded-xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 ${safetyBanner.bg}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-3 h-3 rounded-full shrink-0 animate-pulse ${safetyBanner.dot}`} />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold leading-tight">{safetyBanner.label}</div>
              <div className="text-[11px] opacity-90">{safetyBanner.sub}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono shrink-0">
            <span className="px-2 py-0.5 rounded bg-black/30 flex items-center gap-1">
              <Thermometer className="w-3 h-3" /> {weather.temperatureC}°C
            </span>
            <span className="px-2 py-0.5 rounded bg-black/30 flex items-center gap-1">
              <Droplets className="w-3 h-3" /> {weather.humidityPct}%
            </span>
            <span className="px-2 py-0.5 rounded bg-black/30 flex items-center gap-1">
              <Wind className="w-3 h-3" /> {weather.windSpeedKmh} km/h
            </span>
            <span className="px-2 py-0.5 rounded bg-black/40 font-bold">
              FWI {output.sentinel.fwi}
            </span>
          </div>
        </div>
      </div>

      {/* MAIN 3-COLUMN COMMAND CENTER (Desktop/Laptop: all 3 side-by-side; Mobile/Tablet: clean tab view) */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-2.5 sm:p-3">
        {/* LEFT PANEL — Environmental & What-If Controls */}
        <aside
          className={`${
            mobileTab === 'controls' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 xl:col-span-2 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3 flex-col gap-3 overflow-y-auto lg:h-[620px]`}
        >
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                {isTa ? 'வானிலை சோதனை' : 'What-If Environment'}
              </h2>
            </div>

            <div className="space-y-2.5 text-[10.5px]">
              <div>
                <div className="flex justify-between font-mono mb-1">
                  <span className="text-slate-400">{isTa ? 'காற்று வேகம்' : 'Wind Speed'}</span>
                  <span className="text-amber-300 font-semibold">{weather.windSpeedKmh} km/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  value={weather.windSpeedKmh}
                  onChange={(e) => updateWeatherField('windSpeedKmh', Number(e.target.value))}
                  className="tactical-slider"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1">
                  <span className="text-slate-400">{isTa ? 'காற்று திசை' : 'Wind From (°)'}</span>
                  <span className="text-amber-300 font-semibold">{weather.windDirectionDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={weather.windDirectionDeg}
                  onChange={(e) => updateWeatherField('windDirectionDeg', Number(e.target.value))}
                  className="tactical-slider"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1">
                  <span className="text-slate-400">{isTa ? 'ஈரப்பதம்' : 'Humidity'}</span>
                  <span className="text-sky-300 font-semibold">{weather.humidityPct}% RH</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={98}
                  value={weather.humidityPct}
                  onChange={(e) => updateWeatherField('humidityPct', Number(e.target.value))}
                  className="tactical-slider"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1">
                  <span className="text-slate-400">{isTa ? 'வெப்பம்' : 'Temperature'}</span>
                  <span className="text-rose-300 font-semibold">{weather.temperatureC}°C</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={46}
                  step={0.5}
                  value={weather.temperatureC}
                  onChange={(e) => updateWeatherField('temperatureC', Number(e.target.value))}
                  className="tactical-slider"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1">
                  <span className="text-slate-400">{isTa ? 'பார்வை (மூடுபனி)' : 'Visibility (Fog)'}</span>
                  <span className="text-slate-200 font-semibold">{weather.visibilityPct}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={weather.visibilityPct}
                  onChange={(e) => updateWeatherField('visibilityPct', Number(e.target.value))}
                  className="tactical-slider"
                />
              </div>
            </div>
          </div>

          {/* Scenarios & Stress Tests */}
          <div className="space-y-1.5 pt-2 border-t border-[#1b273d]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              {isTa ? 'சோதனை நிலைகள்' : 'Quick Scenarios'}
            </div>
            <div className="grid grid-cols-2 gap-1 text-[9.5px]">
              {(
                [
                  ['live', isTa ? 'நேரடி' : 'Live'],
                  ['gale', isTa ? 'அதிக காற்று' : 'Dry Gale'],
                  ['shift', isTa ? 'திசை மாற்றம்' : 'Wind Shift'],
                  ['fog', isTa ? 'மூடுபனி' : 'Fog Bonus'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => handleRunScenario(id)}
                  className={`py-1 rounded border font-semibold transition-colors ${
                    activeScenarioId === id
                      ? 'bg-orange-500/20 border-orange-500 text-orange-200'
                      : 'bg-[#070d18] border-[#1b273d] text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={handleInjectWindShift}
              className="w-full py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              {isTa ? 'காற்று திசை மாற்று' : 'Inject Wind Shift'}
            </button>
            <button
              onClick={handleTriggerFog}
              className="w-full py-1.5 px-2 rounded-lg bg-slate-500/20 hover:bg-slate-500/30 border border-slate-400/40 text-slate-200 text-[10.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <CloudFog className="w-3.5 h-3.5" />
              {isTa ? 'அடர் மூடுபனி' : 'The Fog Descends'}
            </button>
            <button
              onClick={() => {
                setIgnitions([]);
                setReplanEvent(undefined);
                setStepIndex(0);
                setIsPlaying(false);
              }}
              className="w-full py-1.5 px-2 rounded-lg bg-[#0d1628] hover:bg-rose-500/15 border border-[#1b273d] hover:border-rose-500/40 text-slate-300 hover:text-rose-200 text-[10.5px] font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {isTa ? `தீ நீக்கு (${ignitions.length})` : `Clear Ignitions (${ignitions.length})`}
            </button>
          </div>

          {/* Base Map Switcher */}
          <div className="pt-2 border-t border-[#1b273d]">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              <Satellite className="w-3 h-3" /> {isTa ? 'வரைபட வகை' : 'Base Imagery'}
            </div>
            <div className="grid grid-cols-3 gap-1 text-[9.5px] font-medium">
              {(['satellite', 'terrain', 'dark'] as BaseMapStyle[]).map((style) => (
                <button
                  key={style}
                  onClick={() => setBaseMap(style)}
                  className={`py-1 rounded border capitalize transition-colors ${
                    baseMap === style
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-[#070d18] border-[#1b273d] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Overlay Layer Toggles */}
          <div className="pt-2 border-t border-[#1b273d]">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              <Layers className="w-3 h-3" /> {isTa ? 'வரைபட அடுக்குகள்' : 'Map Layers'}
            </div>
            <div className="space-y-1 text-[10.5px]">
              {(
                [
                  ['riskHeatmap', isTa ? 'ஆபத்து நிறம் (Risk)' : 'Oracle Risk Heatmap'],
                  ['activeFire', isTa ? 'தீ பரவல்' : 'Active Fire & Scars'],
                  ['uncontainedGhost', isTa ? 'AI இல்லாத தீ' : 'Compare: No AI Spread'],
                  ['fireline', isTa ? 'AI தடுப்புக் கோடு' : 'AI Fireline Break'],
                  ['units', isTa ? 'மீட்புக் குழுக்கள்' : 'Autonomous Units (A*)'],
                  ['fuelZones', isTa ? 'மரங்கள் / தாவரம்' : 'Fuel Ecosystems'],
                  ['smokePlume', isTa ? 'புகை பரவும் திசை' : 'Smoke Drift Plume'],
                  ['evacuation', isTa ? 'பாதுகாப்பு வழி' : 'Safe Evacuation Path'],
                  ['iotSensors', isTa ? 'IoT சென்சார்கள்' : 'IoT Sensor Nodes'],
                  ['landmarks', isTa ? 'இடப் பெயர்கள்' : 'Landmarks'],
                ] as [keyof LayerVisibility, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleLayer(key)}
                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-md border text-left transition-colors cursor-pointer ${
                    layers[key]
                      ? 'bg-orange-500/15 border-orange-500/40 text-white font-medium'
                      : 'bg-[#070d18] border-[#162238] text-slate-400 hover:text-slate-200 hover:border-[#2a3f63]'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] font-bold shrink-0 border ${
                      layers[key]
                        ? 'bg-orange-500 border-orange-400 text-slate-950'
                        : 'bg-slate-900 border-slate-600 text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {layers.fuelZones && (
            <div className="pt-2 border-t border-[#1b273d] space-y-1">
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase text-slate-400">
                <MapIcon className="w-3 h-3" /> Fuel Key
              </div>
              {(Object.keys(FUEL_METADATA) as FuelType[]).map((f) => (
                <div key={f} className="flex items-center gap-1.5 text-[10px] text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: FUEL_METADATA[f].color }}
                  />
                  <span className="truncate">{FUEL_METADATA[f].label}</span>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* CENTERPIECE — Real-World Global Forest Map */}
        <section
          className={`${
            mobileTab === 'map' ? 'block' : 'hidden'
          } lg:block lg:col-span-5 xl:col-span-7 h-[64vh] min-h-[400px] sm:h-[540px] lg:h-[620px]`}
        >
          <NilgirisMap
            grid={grid}
            weather={weather}
            output={output}
            ignitions={ignitions}
            citizenPins={citizenPins}
            iotNodes={iotNodes}
            satelliteHotspots={hotspotsInfo.hotspots}
            stepIndex={stepIndex}
            maxSteps={maxSteps}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            baseMap={baseMap}
            is3D={is3D}
            evacRoute={evacRoute}
            onToggle3D={() => setIs3D((v) => !v)}
            layers={layers}
            onIgniteAt={handleIgniteAt}
            onStepChange={(s) => {
              setIsPlaying(false);
              setStepIndex(s);
            }}
            onTogglePlay={() => {
              if (!isPlaying && stepIndex >= maxSteps) setStepIndex(0);
              setIsPlaying((p) => !p);
            }}
            onResetPlayback={() => {
              setIsPlaying(false);
              setStepIndex(0);
            }}
            onChangeSpeed={setPlaybackSpeed}
          />
        </section>

        {/* RIGHT PANEL — Multi-Agent Comms, Impact Scorecard, Top Risks & Ask AI */}
        <section
          className={`${
            mobileTab === 'agents' ? 'block' : 'hidden'
          } lg:block lg:col-span-4 xl:col-span-3 lg:h-[620px]`}
        >
          <AgentCommsPanel
            output={output}
            weather={weather}
            onIgniteZone={handleIgniteAt}
          />
        </section>
      </main>

      {/* GUIDE & TELEMETRY SECTIONS (Always visible on Desktop/Laptop; clean Guide tab on Mobile/Tablet) */}
      <div className={`${mobileTab === 'guide' ? 'block' : 'hidden'} lg:block`}>
        {/* SIMPLE SUNRISE / SUNSET / PEAK FIRE TIME GUIDE + 24H CHART + DESCRIPTION */}
        <SunFireGuidePanel
          lang={lang}
          grid={grid}
          weather={weather}
          sentinel={output.sentinel}
          hectaresSaved={output.impact.hectaresSaved}
          onSpeak={handleSpeakSummary}
          isSpeaking={isSpeaking}
          voiceStatus={voiceStatus}
        />

        {/* ALL POSSIBLE HAZARDS (FIRE, LANDSLIDE, FOG, WIND, FLASH FLOOD) + SAFETY GUIDE */}
        <MultiHazardPanel lang={lang} grid={grid} hazards={hazards} />

        {/* LIVE AIR QUALITY (PM2.5/AQI), NASA FIRMS SATELLITE WATCH & IOT SENSOR FEED */}
        <AirQualityIoTPanel
          lang={lang}
          airQuality={airQuality}
          hotspotsInfo={hotspotsInfo}
          iotMode={iotMode}
          iotNodes={iotNodes}
          windLabel={output.sentinel.windVector.label}
        />

        {/* BOTTOM PANEL — Comparative Burned Area Chart & Unit Dispatch Matrix */}
        <TelemetryPanel
          timeSeries={output.timeSeries}
          units={output.units}
          currentMinute={stepIndex * 15}
          pctAreaSaved={output.impact.pctAreaSaved}
        />
      </div>

      {/* CITIZEN HAZARD REPORT & WHATSAPP/SMS SHARE MODAL */}
      <ReportShareModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        grid={grid}
        weather={weather}
        output={output}
        onSubmitPin={(rep) => {
          const time = new Date().toLocaleTimeString('en-IN', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
          });
          setCitizenPins((prev) => [
            ...prev.slice(-9),
            { id: `pin-${Date.now()}`, ...rep, time },
          ]);
          if (rep.type === 'Smoke / Fire') {
            setIgnitions((prev) => [...prev.slice(-3), { lat: rep.lat, lng: rep.lng }]);
            setStepIndex(0);
            setIsPlaying(true);
          }
          triggerInstantAlert(
            `Citizen Report: ${rep.type}`,
            `${rep.note} (${rep.lat.toFixed(3)}, ${rep.lng.toFixed(3)})`,
            rep.type === 'Smoke / Fire' ? 'fire' : 'hazard'
          );
          setMobileTab('map');
        }}
      />

      {/* MOBILE / TABLET APP BOTTOM NAVIGATION BAR (hidden on laptop/desktop) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[800] bg-[#080f1c]/95 backdrop-blur-md border-t border-[#1e2e4a] safe-bottom"
      >
        <div className="grid grid-cols-4 h-16">
          {(
            [
              ['map', t.tabMap, MapIcon],
              ['controls', t.tabControls, SlidersHorizontal],
              ['agents', t.tabAgents, Bot],
              ['guide', t.tabGuide, Sunrise],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMobileTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-semibold transition-colors ${
                  active ? 'text-orange-400 bg-orange-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
