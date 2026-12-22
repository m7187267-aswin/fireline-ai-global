'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Flame,
  PhoneCall,
  ShieldCheck,
  Sunrise,
  Sunset,
  Volume2,
  Wind,
} from 'lucide-react';
import { AppLanguage, SentinelReport, TerrainGrid, WeatherState } from '@/lib/types';

interface SunFireGuidePanelProps {
  lang: AppLanguage;
  grid: TerrainGrid;
  weather: WeatherState;
  sentinel: SentinelReport;
  hectaresSaved: number;
  onSpeak: () => void;
  isSpeaking: boolean;
  voiceStatus?: string;
}

export default function SunFireGuidePanel({
  lang,
  grid,
  weather,
  sentinel,
  hectaresSaved,
  onSpeak,
  isSpeaking,
  voiceStatus,
}: SunFireGuidePanelProps) {
  const isTa = lang === 'ta';
  const sunrise = weather.sunrise ?? '06:20';
  const sunset = weather.sunset ?? '18:10';
  const peakStart = weather.peakFireStart ?? '12:00';
  const peakEnd = weather.peakFireEnd ?? '16:00';
  const peakScore = weather.peakFireScore ?? sentinel.fwi;
  const safeWindow = weather.safeWindow ?? '04:00 – 08:00';
  const forecast = weather.forecast24h ?? [];

  const riskWord =
    sentinel.riskLevel === 'EXTREME'
      ? isTa
        ? 'மிக அதிக ஆபத்து (EXTREME)'
        : 'EXTREME DANGER'
      : sentinel.riskLevel === 'HIGH'
      ? isTa
        ? 'அதிக ஆபத்து (HIGH)'
        : 'HIGH DANGER'
      : sentinel.riskLevel === 'MODERATE'
      ? isTa
        ? 'நடுத்தர ஆபத்து (MODERATE)'
        : 'BE CAREFUL'
      : isTa
      ? 'குறைந்த ஆபத்து (SAFE)'
      : 'LOW RISK (SAFE)';

  return (
    <section className="px-3 pb-3">
      <div className="bg-[#0b1220] border border-[#1b273d] rounded-xl p-3.5 space-y-3">
        {/* Top Row: Simple Title + Voice Button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sunrise className="w-4 h-4 text-amber-400" />
              {isTa
                ? `இன்றைய சூரியன் & தீ ஆபத்து வழிகாட்டி — ${grid.regionName}`
                : `Today's Sun & Fire Time Guide — ${grid.regionName}`}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isTa
                ? 'யாரும் எளிதாகப் புரிந்து கொள்ளும் எளிய வானிலை மற்றும் பாதுகாப்பு விளக்கம்.'
                : 'Simple, easy-to-read guide for everyone — when the sun rises, when fire danger peaks, and how to stay safe.'}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={onSpeak}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSpeaking
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border-sky-500/40'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              {isSpeaking
                ? isTa
                  ? 'நிறுத்து (Stop)'
                  : 'Stop Voice'
                : isTa
                ? 'குரலில் கேளுங்கள்'
                : 'Listen (Audio Guide)'}
            </button>
            {voiceStatus && (
              <span className="text-[10px] text-sky-300 font-mono">{voiceStatus}</span>
            )}
          </div>
        </div>

        {/* 4 Big Visual Icon Cards (Easy for Everyone!) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl p-3 bg-[#081224] border border-amber-500/30">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
              <Sunrise className="w-4 h-4" />
              {isTa ? 'சூரியன் வரும் நேரம்' : 'Sun Comes Up'}
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {sunrise}{' '}
              <span className="text-[10px] font-normal text-slate-400">
                {weather.timezone ?? 'Local'}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              {isTa
                ? 'வெயில் தொடங்கி இலைகள் காய ஆரம்பிக்கும்'
                : 'Sunlight starts warming & drying dry leaves'}
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[#1a0d12] border border-rose-500/40">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
              <Flame className="w-4 h-4" />
              {isTa ? 'அதிக தீ ஆபத்து நேரம்' : 'Peak Fire Time'}
            </div>
            <div className="text-xl font-bold font-mono text-rose-200 mt-1">
              {peakStart} – {peakEnd}
            </div>
            <div className="text-[10.5px] text-rose-300/80 mt-0.5">
              {isTa
                ? `இன்றைய அதிகபட்ச அபாயம்: ${peakScore}/100`
                : `Highest heat & dryness today (${peakScore}/100)`}
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[#081224] border border-orange-500/30">
            <div className="flex items-center gap-2 text-orange-300 text-xs font-semibold">
              <Sunset className="w-4 h-4" />
              {isTa ? 'சூரியன் மறையும் நேரம்' : 'Sun Goes Down'}
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {sunset}{' '}
              <span className="text-[10px] font-normal text-slate-400">
                {weather.timezone ?? 'Local'}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              {isTa
                ? 'குளிர்ச்சி & பனி ஆரம்பிக்கும் நேரம்'
                : 'Air cools down and evening dew lowers risk'}
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[#071915] border border-emerald-500/35">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              {isTa ? 'பாதுகாப்பான நேரம்' : 'Safest Window'}
            </div>
            <div className="text-xl font-bold font-mono text-emerald-200 mt-1">
              {safeWindow}
            </div>
            <div className="text-[10.5px] text-emerald-300/80 mt-0.5">
              {isTa
                ? 'ஈரப்பதம் அதிகம் — தீப் பரவும் வாய்ப்பு குறைவு'
                : 'Coolest & most humid hours today'}
            </div>
          </div>
        </div>

        {/* Chart + Simple Written Description */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <div className="lg:col-span-6 bg-[#070d18] border border-[#162238] rounded-xl p-3">
            <div className="text-[11px] font-semibold text-slate-200 mb-1.5 flex items-center justify-between">
              <span>
                {isTa
                  ? '24-மணி நேர தீ ஆபத்து வரைபடம் (0–100)'
                  : '24-Hour Fire Danger Timeline (0–100)'}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {weather.timezone ?? 'Local Time'}
              </span>
            </div>
            <div className="h-[135px] w-full">
              {forecast.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast} margin={{ top: 4, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fireRiskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#18243a" />
                    <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b1220',
                        border: '1px solid #263653',
                        borderRadius: '8px',
                        fontSize: '11px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="fireRisk"
                      name={isTa ? 'தீ ஆபத்து (0-100)' : 'Fire Risk (0-100)'}
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fill="url(#fireRiskGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  {isTa ? 'நேரடி வானிலை தரவு ஏற்றப்படுகிறது...' : 'Loading live 24-hour forecast...'}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#070d18] border border-[#162238] rounded-xl p-3 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
              <div className="font-bold text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                {isTa
                  ? `தற்போதைய நிலை: ${riskWord}`
                  : `Right Now: ${riskWord}`}
              </div>
              {isTa ? (
                <p className="text-[11.5px] text-slate-300">
                  <strong>{grid.regionName}</strong> பகுதியில் இன்று{' '}
                  <strong>{sunrise}</strong> மணிக்கு சூரியன் உதிக்கிறது,{' '}
                  <strong>{sunset}</strong> மணிக்கு மறைகிறது. வெப்பமும் வறட்சியும் அதிகம்
                  இருப்பதால் <strong>{peakStart} முதல் {peakEnd} வரை</strong> தீ பிடிக்கவும்
                  வேகமாகப் பரவவும் அதிக வாய்ப்பு உள்ளது. காற்று{' '}
                  <strong>{weather.windSpeedKmh} km/h</strong> வேகத்தில் தீயை{' '}
                  <strong>{sentinel.windVector.label}</strong> திசையில் தள்ளும். நமது AI
                  தீத்தடுப்புக் கோடு (Fireline) மூலம் சுமார்{' '}
                  <strong className="text-emerald-300">{hectaresSaved.toLocaleString()} ஹெக்டேர்</strong>{' '}
                  காட்டைக் காப்பாற்ற முடியும்.
                </p>
              ) : (
                <p className="text-[11.5px] text-slate-300">
                  In <strong>{grid.regionName}</strong>, the sun rises at{' '}
                  <strong>{sunrise}</strong> and sets at <strong>{sunset}</strong>. Fire
                  danger is highest between <strong>{peakStart} and {peakEnd}</strong> when
                  heat peaks and vegetation is driest. Current wind ({weather.windSpeedKmh}{' '}
                  km/h) pushes fire and smoke toward <strong>{sentinel.windVector.label}</strong>.
                  Our 5-agent AI Fireline plan protects approximately{' '}
                  <strong className="text-emerald-300">{hectaresSaved.toLocaleString()} hectares</strong>{' '}
                  of forest.
                </p>
              )}
            </div>

            {/* 3 Simple Icon Action Rules */}
            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div className="p-2 rounded-lg bg-[#0b1526] border border-[#1d2e4a] text-center">
                <Flame className="w-4 h-4 text-rose-400 mx-auto mb-1" />
                <div className="font-semibold text-slate-100">
                  {isTa ? 'தீ மூட்டாதீர்' : 'No Open Fire'}
                </div>
                <div className="text-slate-400">
                  {isTa ? `${peakStart}–${peakEnd}` : `${peakStart}–${peakEnd}`}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1526] border border-[#1d2e4a] text-center">
                <Wind className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <div className="font-semibold text-slate-100">
                  {isTa ? 'காற்று திசை' : 'Smoke Goes'}
                </div>
                <div className="text-amber-300 font-mono">
                  → {sentinel.windVector.label} ({weather.windSpeedKmh} km/h)
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1526] border border-[#1d2e4a] text-center">
                <PhoneCall className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <div className="font-semibold text-slate-100">
                  {isTa ? 'புகை தெரிந்தால்' : 'See Smoke?'}
                </div>
                <div className="text-emerald-300">
                  {isTa ? 'உடனே தகவல்' : 'Call Forest/112'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
