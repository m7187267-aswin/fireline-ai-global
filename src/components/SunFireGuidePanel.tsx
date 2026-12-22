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

const GUIDE_TEXT: Record<
  AppLanguage,
  {
    heading: string;
    subtitle: string;
    sunUp: string;
    sunUpSub: string;
    peak: string;
    sunDown: string;
    sunDownSub: string;
    safe: string;
    safeSub: string;
    chartTitle: string;
    noFire: string;
    smokeGoes: string;
    seeSmoke: string;
    call112: string;
    stopVoice: string;
    listenVoice: string;
  }
> = {
  en: {
    heading: "Today's Sun & Fire Time Guide",
    subtitle: 'Simple, easy-to-read guide — when the sun rises, when fire danger peaks, and how to stay safe.',
    sunUp: 'Sun Comes Up',
    sunUpSub: 'Sunlight starts warming & drying leaves',
    peak: 'Peak Fire Time',
    sunDown: 'Sun Goes Down',
    sunDownSub: 'Air cools and evening dew lowers risk',
    safe: 'Safest Window',
    safeSub: 'Coolest & most humid hours today',
    chartTitle: '24-Hour Fire Danger Timeline (0–100)',
    noFire: 'No Open Fire',
    smokeGoes: 'Smoke Goes',
    seeSmoke: 'See Smoke?',
    call112: 'Call Forest/112',
    stopVoice: 'Stop Voice',
    listenVoice: 'Listen (Audio Guide)',
  },
  ta: {
    heading: 'இன்றைய சூரியன் & தீ ஆபத்து வழிகாட்டி',
    subtitle: 'யாரும் எளிதாகப் புரிந்து கொள்ளும் எளிய வானிலை மற்றும் பாதுகாப்பு விளக்கம்.',
    sunUp: 'சூரியன் வரும் நேரம்',
    sunUpSub: 'வெயில் தொடங்கி இலைகள் காய ஆரம்பிக்கும்',
    peak: 'அதிக தீ ஆபத்து நேரம்',
    sunDown: 'சூரியன் மறையும் நேரம்',
    sunDownSub: 'குளிர்ச்சி & பனி ஆரம்பிக்கும் நேரம்',
    safe: 'பாதுகாப்பான நேரம்',
    safeSub: 'ஈரப்பதம் அதிகம் — தீ வாய்ப்பு குறைவு',
    chartTitle: '24-மணி நேர தீ ஆபத்து வரைபடம் (0–100)',
    noFire: 'தீ மூட்டாதீர்',
    smokeGoes: 'காற்று திசை',
    seeSmoke: 'புகை தெரிந்தால்',
    call112: 'உடனே 112',
    stopVoice: 'நிறுத்து (Stop)',
    listenVoice: 'குரலில் கேளுங்கள்',
  },
  hi: {
    heading: 'आज का सूरज और आग समय गाइड',
    subtitle: 'आसान भाषा में — सूर्योदय, सबसे ज़्यादा आग का समय और सुरक्षित समय।',
    sunUp: 'सूर्योदय',
    sunUpSub: 'धूप से सूखी पत्तियाँ गर्म होती हैं',
    peak: 'उच्च आग समय',
    sunDown: 'सूर्यास्त',
    sunDownSub: 'शाम की ठंडक से खतरा घटता है',
    safe: 'सबसे सुरक्षित समय',
    safeSub: 'सबसे ठंडे और नम घंटे',
    chartTitle: '24 घंटे आग का खतरा (0–100)',
    noFire: 'आग न जलाएं',
    smokeGoes: 'धुआँ दिशा',
    seeSmoke: 'धुआँ दिखे तो?',
    call112: 'कॉल 112',
    stopVoice: 'रोकें',
    listenVoice: 'आवाज़ में सुनें',
  },
  ml: {
    heading: 'ഇന്നത്തെ സൂര്യ & തീ സമയ ഗൈഡ്',
    subtitle: 'എല്ലാവർക്കും എളുപ്പത്തിൽ മനസ്സിലാകുന്ന സുരക്ഷാ വിവരങ്ങൾ.',
    sunUp: 'സൂര്യോദയം',
    sunUpSub: 'വെയിൽ കടുത്ത് ഇലകൾ ഉണങ്ങുന്നു',
    peak: 'ഉയർന്ന തീപിടുത്ത സമയം',
    sunDown: 'സൂര്യാസ്തമയം',
    sunDownSub: 'വൈകുന്നേരം തണുപ്പ് വർദ്ധിക്കുന്നു',
    safe: 'സുരക്ഷിത സമയം',
    safeSub: 'ഏറ്റവും കൂടുതൽ ഈർപ്പമുള്ള സമയം',
    chartTitle: '24 മണിക്കൂർ തീ സാധ്യത (0–100)',
    noFire: 'തീ കത്തിക്കരുത്',
    smokeGoes: 'പുക ദിശ',
    seeSmoke: 'പുക കണ്ടാൽ',
    call112: 'വിളിക്കൂ 112',
    stopVoice: 'നിർത്തുക',
    listenVoice: 'ശബ്ദത്തിൽ കേൾക്കാം',
  },
  kn: {
    heading: 'ಇಂದಿನ ಸೂರ್ಯ ಮತ್ತು ಬೆಂಕಿ ಸಮಯ ಮಾರ್ಗದರ್ಶಿ',
    subtitle: 'ಎಲ್ಲರಿಗೂ ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ಹವಾಮಾನ ಮತ್ತು ಸುರಕ್ಷತಾ ಮಾಹಿತಿ.',
    sunUp: 'ಸೂರ್ಯೋದಯ',
    sunUpSub: 'ಬಿಸಿಲಿನಿಂದ ಒಣ ಎಲೆಗಳು ಬಿಸಿಯಾಗುತ್ತವೆ',
    peak: 'ಹೆಚ್ಚಿನ ಬೆಂಕಿ ಸಮಯ',
    sunDown: 'ಸೂರ್ಯಾಸ್ತ',
    sunDownSub: 'ಸಂಜೆ ತಂಪು ಹೆಚ್ಚಿ ಅಪಾಯ ಕಡಿಮೆ',
    safe: 'ಸುರಕ್ಷಿತ ಸಮಯ',
    safeSub: 'ಹೆಚ್ಚು ತೇವಾಂಶ ಇರುವ ಸಮಯ',
    chartTitle: '24 ಗಂಟೆಗಳ ಬೆಂಕಿ ಅಪಾಯ (0–100)',
    noFire: 'ಬೆಂಕಿ ಹಚ್ಚಬೇಡಿ',
    smokeGoes: 'ಹೊಗೆ ದಿಕ್ಕು',
    seeSmoke: 'ಹೊಗೆ ಕಂಡರೆ?',
    call112: 'ಕರೆ 112',
    stopVoice: 'ನಿಲ್ಲಿಸಿ',
    listenVoice: 'ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ',
  },
};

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
  const g = GUIDE_TEXT[lang];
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
              {g.heading} — {grid.regionName}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">{g.subtitle}</p>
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
              {isSpeaking ? g.stopVoice : g.listenVoice}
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
              {g.sunUp}
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {sunrise}{' '}
              <span className="text-[10px] font-normal text-slate-400">
                {weather.timezone ?? 'Local'}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">{g.sunUpSub}</div>
          </div>

          <div className="rounded-xl p-3 bg-[#1a0d12] border border-rose-500/40">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
              <Flame className="w-4 h-4" />
              {g.peak}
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
              {g.sunDown}
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {sunset}{' '}
              <span className="text-[10px] font-normal text-slate-400">
                {weather.timezone ?? 'Local'}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">{g.sunDownSub}</div>
          </div>

          <div className="rounded-xl p-3 bg-[#071915] border border-emerald-500/35">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              {g.safe}
            </div>
            <div className="text-xl font-bold font-mono text-emerald-200 mt-1">
              {safeWindow}
            </div>
            <div className="text-[10.5px] text-emerald-300/80 mt-0.5">{g.safeSub}</div>
          </div>
        </div>

        {/* Chart + Simple Written Description */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <div className="lg:col-span-6 bg-[#070d18] border border-[#162238] rounded-xl p-3">
            <div className="text-[11px] font-semibold text-slate-200 mb-1.5 flex items-center justify-between">
              <span>{g.chartTitle}</span>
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
                <div className="font-semibold text-slate-100">{g.noFire}</div>
                <div className="text-slate-400">{peakStart}–{peakEnd}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1526] border border-[#1d2e4a] text-center">
                <Wind className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <div className="font-semibold text-slate-100">{g.smokeGoes}</div>
                <div className="text-amber-300 font-mono">
                  → {sentinel.windVector.label} ({weather.windSpeedKmh} km/h)
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1526] border border-[#1d2e4a] text-center">
                <PhoneCall className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <div className="font-semibold text-slate-100">{g.seeSmoke}</div>
                <div className="text-emerald-300">{g.call112}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
