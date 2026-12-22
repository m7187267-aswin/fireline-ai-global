'use client';

import React from 'react';
import { Radio, Satellite, Wind, Activity } from 'lucide-react';
import type { AirQualityResponse } from '@/app/api/air-quality/route';
import type { SatelliteHotspot } from '@/app/api/hotspots/route';
import type { IoTSensorReading } from '@/app/api/iot/route';
import { AppLanguage } from '@/lib/types';

interface AirQualityIoTPanelProps {
  lang: AppLanguage;
  airQuality: AirQualityResponse | null;
  hotspotsInfo: { configured: boolean; hotspots: SatelliteHotspot[]; message?: string };
  iotMode: 'demo-simulated' | 'live-hardware';
  iotNodes: IoTSensorReading[];
  windLabel: string;
}

const AQI_LABELS: Record<AppLanguage, { aqi: string; iot: string; watch: string }> = {
  en: { aqi: 'Live Air Quality & Smoke', iot: 'IoT Sensor Feed (ESP32 / Arduino)', watch: '30s Auto-Watch' },
  ta: { aqi: 'காற்றின் தரம் & புகை (AQI)', iot: 'IoT சென்சார் வலைப்பின்னல்', watch: '30s தானியங்கி கண்காணிப்பு' },
  hi: { aqi: 'वायु गुणवत्ता और धुआँ (AQI)', iot: 'IoT सेंसर नेटवर्क', watch: '30s लाइव निगरानी' },
  ml: { aqi: 'വായു ഗുണനിലവാരവും പുകയും', iot: 'IoT സെൻസർ ശൃംഖല', watch: '30s തത്സമയ നിരീക്ഷണം' },
  kn: { aqi: 'ಗಾಳಿಯ ಗುಣಮಟ್ಟ & ಹೊಗೆ (AQI)', iot: 'IoT ಸೆನ್ಸರ್ ಜಾಲ', watch: '30s ಲೈವ್ ಮೇಲ್ವಿಚಾರಣೆ' },
};

export default function AirQualityIoTPanel({
  lang,
  airQuality,
  hotspotsInfo,
  iotMode,
  iotNodes,
  windLabel,
}: AirQualityIoTPanelProps) {
  const isTa = lang === 'ta';
  const labels = AQI_LABELS[lang];
  const aqiStatusColor =
    airQuality?.status === 'GOOD'
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
      : airQuality?.status === 'MODERATE'
      ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
      : 'text-rose-300 border-rose-500/40 bg-rose-500/15';

  return (
    <section className="px-3 pb-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Live Air Quality & Smoke Drift */}
        <div className="lg:col-span-4 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
              <Wind className="w-4 h-4 text-sky-400" />
              {labels.aqi}
            </h3>
            <span className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${aqiStatusColor}`}>
              {airQuality?.status ?? 'LOADING'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono">
            <div className="p-2 rounded-lg bg-[#070d18] border border-[#162238] text-center">
              <div className="text-[9.5px] text-slate-400">US AQI</div>
              <div className="text-lg font-bold text-white">{airQuality?.usAqi ?? '--'}</div>
            </div>
            <div className="p-2 rounded-lg bg-[#070d18] border border-[#162238] text-center">
              <div className="text-[9.5px] text-slate-400">PM2.5</div>
              <div className="text-base font-bold text-sky-300">
                {airQuality?.pm25 ?? '--'} <span className="text-[9px] font-normal">µg</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#070d18] border border-[#162238] text-center">
              <div className="text-[9.5px] text-slate-400">CO</div>
              <div className="text-base font-bold text-amber-300">{airQuality?.co ?? '--'}</div>
            </div>
          </div>

          <p className="text-[10.5px] text-slate-400 leading-snug">
            {isTa
              ? `புகை & சாம்பல் காற்றில் ${windLabel} திசையில் நகரும். (${airQuality?.source === 'live-open-meteo-aqi' ? 'Live Open-Meteo' : 'Baseline'})`
              : `Active smoke plumes drift downwind toward ${windLabel}. Source: ${
                  airQuality?.source === 'live-open-meteo-aqi'
                    ? 'Live Open-Meteo Air Quality'
                    : 'Offline Baseline'
                }.`}
          </p>
        </div>

        {/* NASA FIRMS Satellite Watch */}
        <div className="lg:col-span-3 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
              <Satellite className="w-4 h-4 text-orange-400" />
              NASA FIRMS Watch
            </h3>
            <span
              className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                hotspotsInfo.configured
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-700/40 text-slate-300 border-slate-600/50'
              }`}
            >
              {hotspotsInfo.configured ? 'CONNECTED' : 'KEY READY'}
            </span>
          </div>

          {hotspotsInfo.configured ? (
            <div className="text-[11px] text-slate-300 space-y-1">
              <div>
                Active VIIRS satellite hotspots in sector:{' '}
                <strong className="text-orange-300">{hotspotsInfo.hotspots.length}</strong>
              </div>
              <div className="text-[10px] text-slate-400">
                Real-time thermal anomalies plotted directly on the map.
              </div>
            </div>
          ) : (
            <div className="text-[10.5px] text-slate-400 leading-relaxed">
              Add a free <code className="text-orange-300">NASA_FIRMS_MAP_KEY</code> env variable in
              Render to stream live VIIRS satellite thermal detections onto the map. No fake hits are
              shown while unconfigured.
            </div>
          )}
        </div>

        {/* IoT Sensor Grid (ESP32 / Arduino Webhook Ready) */}
        <div className="lg:col-span-5 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-400" />
              {labels.iot}
            </h3>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/35">
                {labels.watch}
              </span>
              <span
                className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                  iotMode === 'live-hardware'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {iotMode === 'live-hardware' ? 'LIVE HARDWARE' : 'DEMO NODES'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {iotNodes.slice(0, 4).map((n) => (
              <div
                key={n.nodeId}
                className={`p-2 rounded-lg border text-[10px] font-mono ${
                  n.alert
                    ? 'bg-rose-500/15 border-rose-500/60 text-rose-100'
                    : 'bg-[#070d18] border-[#162238] text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-bold text-white truncate">{n.nodeId}</span>
                  <span className="text-[9px] text-emerald-400 flex items-center gap-0.5">
                    <Activity className="w-2.5 h-2.5" /> {n.batteryPct}%
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400 truncate mb-0.5">{n.label}</div>
                <div>
                  {n.tempC}°C · {n.humidityPct}% · Smoke{' '}
                  <span className={n.smokePpm >= 300 ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                    {n.smokePpm} ppm
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="text-[9.5px] text-slate-500 font-mono truncate">
            Hardware webhook: POST /api/iot → {'{ nodeId, lat, lng, tempC, smokePpm, soilMoisturePct }'}
          </div>
        </div>
      </div>
    </section>
  );
}
