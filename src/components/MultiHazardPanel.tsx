'use client';

import React from 'react';
import {
  AlertTriangle,
  CloudFog,
  CloudRain,
  Flame,
  Mountain,
  PhoneCall,
  ShieldAlert,
  Wind,
} from 'lucide-react';
import { HazardAssessment } from '@/lib/hazards';
import { AppLanguage, TerrainGrid } from '@/lib/types';

interface MultiHazardPanelProps {
  lang: AppLanguage;
  grid: TerrainGrid;
  hazards: HazardAssessment[];
}

function getHazardIcon(id: HazardAssessment['id']) {
  switch (id) {
    case 'fire':
      return <Flame className="w-4 h-4 text-orange-400" />;
    case 'landslide':
      return <Mountain className="w-4 h-4 text-amber-300" />;
    case 'fog':
      return <CloudFog className="w-4 h-4 text-slate-300" />;
    case 'wind':
      return <Wind className="w-4 h-4 text-sky-300" />;
    default:
      return <CloudRain className="w-4 h-4 text-cyan-300" />;
  }
}

function getBadgeStyle(level: HazardAssessment['level']) {
  switch (level) {
    case 'EXTREME':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/50';
    case 'HIGH':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/50';
    case 'MODERATE':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/45';
    default:
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }
}

export default function MultiHazardPanel({ lang, grid, hazards }: MultiHazardPanelProps) {
  const isTa = lang === 'ta';

  return (
    <section className="px-3 pb-3">
      <div className="bg-[#0b1220] border border-[#1b273d] rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              {isTa
                ? `முழுப் பேரிடர் எச்சரிக்கை & பாதுகாப்பு வழிகாட்டி — ${grid.regionName}`
                : `All Possible Hazards & Safety Guide — ${grid.regionName}`}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isTa
                ? 'காட்டுத்தீ, மண் சரிவு, அடர் மூடுபனி, பலத்த காற்று மற்றும் கனமழை — எப்போது வரலாம் & வந்தால் என்ன செய்ய வேண்டும்.'
                : 'Live real-world risks for Fire, Landslide, Dense Fog, Strong Wind & Flash Flood — when they may occur and exactly what to do.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/35 text-rose-200">
            <PhoneCall className="w-3.5 h-3.5" />
            {isTa
              ? 'அவசரம்: 112 · தீ: 101 · பேரிடர்: 1077 · ஆம்புலன்ஸ்: 108'
              : 'Emergency: 112 · Fire: 101 · Disaster: 1077 · Ambulance: 108'}
          </div>
        </div>

        {/* 5 Hazard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {hazards.map((h) => (
            <div
              key={h.id}
              className="rounded-xl bg-[#070d18] border border-[#182640] p-3 flex flex-col gap-2 hover:border-[#2e4773] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="p-1.5 rounded-lg bg-[#0f1a2e] border border-[#1e2f4b] shrink-0">
                    {getHazardIcon(h.id)}
                  </div>
                  <h3 className="text-xs font-bold text-slate-100 leading-tight">
                    {isTa ? h.titleTa : h.titleEn}
                  </h3>
                </div>
                <span
                  className={`shrink-0 text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${getBadgeStyle(
                    h.level
                  )}`}
                >
                  {h.score} · {h.level}
                </span>
              </div>

              {/* Risk Bar */}
              <div className="w-full h-1.5 rounded-full bg-[#131f35] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    h.level === 'EXTREME'
                      ? 'bg-rose-500'
                      : h.level === 'HIGH'
                      ? 'bg-orange-500'
                      : h.level === 'MODERATE'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(4, h.score)}%` }}
                />
              </div>

              <div className="text-[10.5px] leading-snug text-slate-300">
                <span className="font-semibold text-amber-300">
                  {isTa ? 'எப்போது வரலாம்: ' : 'When: '}
                </span>
                {isTa ? h.whenTa : h.whenEn}
              </div>

              <div className="text-[10px] leading-snug text-slate-400">
                <span className="font-semibold text-slate-200">
                  {isTa ? 'அறிகுறிகள்: ' : 'Signs: '}
                </span>
                {isTa ? h.signsTa : h.signsEn}
              </div>

              <div className="pt-1.5 border-t border-[#162238] space-y-1 flex-1">
                <div className="text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  {isTa ? 'வந்தால் என்ன செய்யணும்:' : 'What to Do:'}
                </div>
                <ul className="space-y-1 text-[10px] text-slate-300 list-disc pl-3.5 leading-snug">
                  {(isTa ? h.actionsTa : h.actionsEn).map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Simple Forest Helpline Footer */}
        <div className="px-3 py-2 rounded-lg bg-[#07131e] border border-[#1a2f46] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-300">
          <span>
            {isTa
              ? '🇮🇳 தமிழ்நாடு வனத்துறை கட்டுப்பாட்டு அறை: 1800-425-4484 (24×7 இலவச அழைப்பு)'
              : '🇮🇳 Tamil Nadu Forest Dept Control Room: 1800-425-4484 (24×7 Toll-Free)'}
          </span>
          <span className="text-slate-400">
            {isTa
              ? 'உலக அளவில் எங்கு வேண்டுமானாலும் உங்கள் நாட்டின் அவசர எண்ணை (112 / 911 / 000) அழைக்கவும்.'
              : 'Outside India, call your local emergency number (112 / 911 / 000) immediately.'}
          </span>
        </div>
      </div>
    </section>
  );
}
