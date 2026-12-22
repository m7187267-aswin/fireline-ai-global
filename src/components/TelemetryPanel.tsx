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
import { DispatchUnit, TimeSeriesPoint } from '@/lib/types';
import { Flame, Navigation, Radio, ShieldCheck, Truck, Users } from 'lucide-react';

interface TelemetryPanelProps {
  timeSeries: TimeSeriesPoint[];
  units: DispatchUnit[];
  currentMinute: number;
  pctAreaSaved: number;
}

function getUnitIcon(type: DispatchUnit['type']) {
  if (type === 'drone') return <Radio className="w-3.5 h-3.5 text-cyan-400" />;
  if (type === 'engine') return <Truck className="w-3.5 h-3.5 text-amber-400" />;
  return <Users className="w-3.5 h-3.5 text-emerald-400" />;
}

function getStatusBadge(status: DispatchUnit['status']) {
  switch (status) {
    case 'DEPLOYED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    case 'EN_ROUTE':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/40';
    case 'DELAYED_FOG':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
    default:
      return 'bg-slate-700/30 text-slate-300 border-slate-600/40';
  }
}

export default function TelemetryPanel({
  timeSeries,
  units,
  currentMinute,
  pctAreaSaved,
}: TelemetryPanelProps) {
  const hasData = timeSeries.length > 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 px-3 pb-3">
      {/* Burned Area Comparison Chart */}
      <div className="xl:col-span-7 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Burned Area Projection (ha) &mdash; Uncontained vs. Fireline AI
            </h3>
          </div>
          {hasData && (
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-orange-300">
                <span className="w-2.5 h-1 rounded bg-orange-500 inline-block" />
                No AI
              </span>
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-1 rounded bg-emerald-400 inline-block" />
                Fireline AI ({pctAreaSaved}% saved)
              </span>
              <span className="font-mono text-slate-400">Cursor: t+{currentMinute}m</span>
            </div>
          )}
        </div>

        <div className="h-[145px] w-full">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries} margin={{ top: 4, right: 12, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradUncontained" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradContained" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#18243a" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={{ stroke: '#1b273d' }}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={{ stroke: '#1b273d' }}
                />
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
                  dataKey="uncontainedHa"
                  name="Uncontained (No AI) ha"
                  stroke="#f97316"
                  strokeWidth={2}
                  fill="url(#gradUncontained)"
                />
                <Area
                  type="monotone"
                  dataKey="containedHa"
                  name="Fireline AI Contained ha"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  fill="url(#gradContained)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-[#1b273d] rounded-lg">
              Click anywhere on the Ooty/Nilgiris map to ignite a fire and generate 3-hour comparative physics curves.
            </div>
          )}
        </div>
      </div>

      {/* Autonomous Units Dispatch Matrix */}
      <div className="xl:col-span-5 bg-[#0b1220] border border-[#1b273d] rounded-xl p-3 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Autonomous Unit Dispatch (A* Terrain Routing)
            </h3>
          </div>
          <span className="flex items-center gap-1 text-[10px] text-emerald-300 font-mono">
            <ShieldCheck className="w-3.5 h-3.5" />
            {units.length} ASSETS
          </span>
        </div>

        <div className="space-y-1.5 overflow-y-auto max-h-[145px] pr-1">
          {units.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#070d18] border border-[#162238] hover:border-[#2a3f63] transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 rounded-md bg-[#0f1a2e] border border-[#1e2f4b]">
                  {getUnitIcon(u.type)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">{u.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{u.homeLandmark}</div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="text-right font-mono">
                  <div className="text-[11px] font-semibold text-slate-200">
                    {u.status === 'STANDBY' ? 'READY' : `ETA ${u.etaMin}m`}
                  </div>
                  <div className="text-[9.5px] text-slate-400">
                    {u.distanceKm > 0 ? `${u.distanceKm} km` : 'At base'}
                  </div>
                </div>
                <span
                  className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${getStatusBadge(
                    u.status
                  )}`}
                >
                  {u.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
