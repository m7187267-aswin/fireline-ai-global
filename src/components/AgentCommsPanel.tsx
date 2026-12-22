'use client';

import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Flame,
  MapPin,
  MessageSquare,
  Send,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { AgentId, CommanderOutput, WeatherState } from '@/lib/types';
import { askCommander } from '@/lib/agents/commanderAgent';
import { FUEL_METADATA } from '@/lib/nilgirisData';

interface AgentCommsPanelProps {
  output: CommanderOutput;
  weather: WeatherState;
  onIgniteZone: (lat: number, lng: number) => void;
}

const AGENT_META: Record<
  AgentId,
  { label: string; color: string; dot: string; role: string }
> = {
  sentinel: {
    label: 'Sentinel',
    color: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
    dot: 'bg-sky-400',
    role: 'Weather & Sensors',
  },
  oracle: {
    label: 'Oracle',
    color: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    dot: 'bg-amber-400',
    role: 'Risk Prediction',
  },
  pyrosim: {
    label: 'PyroSim',
    color: 'text-orange-300 border-orange-500/40 bg-orange-500/10',
    dot: 'bg-orange-400',
    role: 'Physics Spread',
  },
  strategist: {
    label: 'Strategist',
    color: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
    dot: 'bg-cyan-400',
    role: 'Fireline & Dispatch',
  },
  commander: {
    label: 'Commander',
    color: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    dot: 'bg-emerald-400',
    role: 'Orchestrator',
  },
};

export default function AgentCommsPanel({
  output,
  weather,
  onIgniteZone,
}: AgentCommsPanelProps) {
  const [tab, setTab] = useState<'comms' | 'risks' | 'ask'>('comms');
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<
    { role: 'user' | 'commander'; text: string }[]
  >([
    {
      role: 'commander',
      text: 'Commander online. Ask me about our AI fireline rationale, top risk zones, live weather impacts, or unit ETAs.',
    },
  ]);

  const handleAsk = (text?: string) => {
    const q = (text ?? question).trim();
    if (!q) return;
    const answer = askCommander(q, output, weather);
    setChatHistory((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'commander', text: answer },
    ]);
    if (!text) setQuestion('');
  };

  const { impact } = output;

  return (
    <aside className="flex flex-col h-full bg-[#0b1220] border border-[#1b273d] rounded-xl overflow-hidden">
      {/* Impact Scorecard Header */}
      <div className="p-3 border-b border-[#1b273d] bg-gradient-to-br from-[#0e182c] to-[#0b1220]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              AI Impact Scorecard
            </span>
          </div>
          <span
            suppressHydrationWarning
            className="text-[9.5px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded"
          >
            {impact.computeTimeMs} ms re-plan
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#070d18] border border-[#162238] rounded-lg p-2">
            <div className="text-[10px] text-slate-400">Hectares Saved (3h)</div>
            <div className="text-lg font-bold font-mono text-emerald-400 leading-tight">
              {impact.hectaresSaved.toLocaleString()} <span className="text-xs font-normal">ha</span>
            </div>
            <div className="text-[10px] text-emerald-300/80 font-mono">
              {impact.pctAreaSaved}% burn reduction
            </div>
          </div>
          <div className="bg-[#070d18] border border-[#162238] rounded-lg p-2">
            <div className="text-[10px] text-slate-400">No AI vs. Fireline AI</div>
            <div className="text-xs font-mono text-orange-300 mt-0.5">
              No AI: {impact.uncontainedBurnedHa.toLocaleString()} ha
            </div>
            <div className="text-xs font-mono text-cyan-300">
              AI: {impact.containedBurnedHa.toLocaleString()} ha
            </div>
            <div className="text-[9.5px] text-slate-400 mt-0.5">
              Fastest ETA: {impact.estimatedResponseMin || '—'} min
            </div>
          </div>
        </div>

        {impact.settlementsProtected.length > 0 && (
          <div className="mt-2 px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] text-emerald-200 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 shrink-0 text-emerald-400" />
            <span>
              Shielded: <strong>{impact.settlementsProtected.join(', ')}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Live 5-Agent Status Strip */}
      <div className="px-2.5 py-2 border-b border-[#1b273d] flex flex-wrap gap-1.5 bg-[#080f1d]">
        {(Object.keys(AGENT_META) as AgentId[]).map((id) => {
          const m = AGENT_META[id];
          return (
            <span
              key={id}
              title={m.role}
              className={`inline-flex items-center gap-1 text-[9.5px] font-mono px-1.5 py-0.5 rounded border ${m.color}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${m.dot} animate-pulse`} />
              {m.label}
            </span>
          );
        })}
      </div>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-3 border-b border-[#1b273d] text-[11px] font-medium">
        <button
          onClick={() => setTab('comms')}
          className={`py-2 flex items-center justify-center gap-1 transition-colors ${
            tab === 'comms'
              ? 'bg-[#121f36] text-white border-b-2 border-orange-500'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Agents
        </button>
        <button
          onClick={() => setTab('risks')}
          className={`py-2 flex items-center justify-center gap-1 transition-colors ${
            tab === 'risks'
              ? 'bg-[#121f36] text-white border-b-2 border-orange-500'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          Top 5 Risk
        </button>
        <button
          onClick={() => setTab('ask')}
          className={`py-2 flex items-center justify-center gap-1 transition-colors ${
            tab === 'ask'
              ? 'bg-[#121f36] text-white border-b-2 border-orange-500'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Ask AI
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2 min-h-[260px]">
        {tab === 'comms' &&
          output.messages.map((msg) => {
            const fromMeta = AGENT_META[msg.from];
            const severityBorder =
              msg.severity === 'critical'
                ? 'border-l-rose-500'
                : msg.severity === 'warn'
                ? 'border-l-amber-400'
                : msg.severity === 'success'
                ? 'border-l-emerald-400'
                : 'border-l-sky-400';

            return (
              <div
                key={msg.id}
                className={`p-2 rounded-lg bg-[#070d18] border border-[#162238] border-l-[3px] ${severityBorder}`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1 text-[9.5px] font-mono">
                    <span className={`font-bold ${fromMeta.color.split(' ')[0]}`}>
                      [{fromMeta.label.toUpperCase()}]
                    </span>
                    <span className="text-slate-500">→</span>
                    <span className="text-slate-300 uppercase">{msg.to}</span>
                  </div>
                  <span
                    suppressHydrationWarning
                    className="text-[9px] font-mono text-slate-500"
                  >
                    {msg.timestamp}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-slate-100 mb-0.5">
                  {msg.title}
                </div>
                <p
                  suppressHydrationWarning
                  className="text-[10.5px] text-slate-300 leading-relaxed"
                >
                  {msg.body}
                </p>
              </div>
            );
          })}

        {tab === 'risks' && (
          <div className="space-y-2">
            <div className="text-[10px] text-slate-400 px-0.5">
              Oracle Agent scanned the Nilgiris DEM grid. Click any hotspot to simulate ignition there.
            </div>
            {output.oracle.topZones.map((z) => (
              <div
                key={z.rank}
                className="p-2.5 rounded-lg bg-[#070d18] border border-[#162238] hover:border-orange-500/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-amber-300">
                        #{z.rank}
                      </span>
                      <span className="text-xs font-semibold text-slate-100">
                        {z.nearestLandmark}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {z.elevationM} m · {z.slopeDeg}° slope ·{' '}
                      <span style={{ color: FUEL_METADATA[z.fuel].color }}>
                        {FUEL_METADATA[z.fuel].label}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/40">
                    {z.score}/100
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 mt-1">{z.reason}</div>
                <button
                  onClick={() => onIgniteZone(z.lat, z.lng)}
                  className="mt-1.5 w-full flex items-center justify-center gap-1 py-1 text-[10px] font-semibold rounded bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/40 transition-colors"
                >
                  <Flame className="w-3 h-3" />
                  Test Ignition Here
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'ask' && (
          <div className="flex flex-col h-full">
            <div className="flex flex-wrap gap-1 mb-2">
              {[
                'Why this fireline?',
                'Top risk zones?',
                'Unit ETAs?',
                'Weather impact?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleAsk(prompt)}
                  className="text-[9.5px] px-2 py-1 rounded bg-[#101c33] hover:bg-[#192b4d] text-slate-300 border border-[#223454] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
              {chatHistory.map((item, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-lg text-[10.5px] leading-relaxed ${
                    item.role === 'user'
                      ? 'bg-orange-500/15 border border-orange-500/35 text-orange-100 ml-4'
                      : 'bg-[#070d18] border border-[#162238] text-slate-200 mr-2'
                  }`}
                >
                  {item.role === 'commander' && (
                    <div className="flex items-center gap-1 text-[9px] font-mono text-emerald-400 mb-0.5">
                      <Bot className="w-3 h-3" /> COMMANDER
                    </div>
                  )}
                  {item.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk();
              }}
              className="mt-2 flex gap-1.5"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask Commander about live plan..."
                className="flex-1 bg-[#070d18] border border-[#1f304d] rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white transition-colors"
                title="Ask Commander"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
