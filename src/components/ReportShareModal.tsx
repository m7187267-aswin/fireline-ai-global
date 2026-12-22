'use client';

import React, { useState } from 'react';
import {
  Camera,
  LocateFixed,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { CommanderOutput, TerrainGrid, WeatherState } from '@/lib/types';

interface ReportShareModalProps {
  open: boolean;
  onClose: () => void;
  grid: TerrainGrid;
  weather: WeatherState;
  output: CommanderOutput;
  onSubmitPin: (report: { lat: number; lng: number; type: string; note: string }) => void;
}

export default function ReportShareModal({
  open,
  onClose,
  grid,
  weather,
  output,
  onSubmitPin,
}: ReportShareModalProps) {
  const [reportType, setReportType] = useState<'Smoke / Fire' | 'Landslide' | 'Fallen Tree' | 'Flash Flood'>('Smoke / Fire');
  const [lat, setLat] = useState(grid.center[0]);
  const [lng, setLng] = useState(grid.center[1]);
  const [note, setNote] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  if (!open) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS not supported in this browser.');
      return;
    }
    setGpsStatus('Fetching GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        setGpsStatus('Live GPS locked!');
      },
      () => setGpsStatus('Location denied — using selected forest center.')
    );
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;
  const shareText =
    `🚨 FIRELINE AI ALERT (${reportType})\n` +
    `Forest: ${grid.regionName}\n` +
    `Risk Level: ${output.sentinel.riskLevel} (FWI ${output.sentinel.fwi}/100)\n` +
    `Weather: ${weather.temperatureC}°C, ${weather.humidityPct}% RH, Wind ${weather.windSpeedKmh} km/h → ${output.sentinel.windVector.label}\n` +
    `Peak Fire Time: ${weather.peakFireStart ?? '12:00'}–${weather.peakFireEnd ?? '16:00'}\n` +
    `Note: ${note || 'Spotted smoke / hazard nearby.'}\n` +
    `Map Pin: ${mapsLink}\n` +
    `Emergency: 112 / Fire 101 / Forest 1800-425-4484`;

  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const smsUrl = `sms:?body=${encodeURIComponent(shareText)}`;

  return (
    <div className="fixed inset-0 z-[1000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md bg-[#0b1220] border border-[#243757] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1b273d] flex items-center justify-between bg-[#0e182c]">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-orange-400" />
            <h3 className="text-sm font-bold text-white">Citizen Hazard Report &amp; Share</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs max-h-[80vh] overflow-y-auto">
          <div>
            <label className="text-[11px] font-semibold text-slate-300 mb-1 block">
              What did you see?
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Smoke / Fire', 'Landslide', 'Fallen Tree', 'Flash Flood'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setReportType(t)}
                  className={`py-2 px-2 rounded-lg border font-semibold transition-colors ${
                    reportType === t
                      ? 'bg-orange-500/20 border-orange-500 text-orange-200'
                      : 'bg-[#070d18] border-[#1b273d] text-slate-300 hover:border-[#30466b]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#070d18] border border-[#1b273d] rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div className="font-mono text-[10.5px] text-slate-300">
              Pin: <span className="text-sky-300">{lat}, {lng}</span>
              {gpsStatus && <div className="text-[10px] text-emerald-300 mt-0.5">{gpsStatus}</div>}
            </div>
            <button
              type="button"
              onClick={handleUseGps}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-semibold flex items-center gap-1 shrink-0"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              Use My GPS
            </button>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-300 mb-1 block">
              Short Note (optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Heavy white smoke seen near main ghat road curve..."
              className="w-full bg-[#070d18] border border-[#1f304d] rounded-lg px-2.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1628] border border-[#223454] text-slate-200 cursor-pointer hover:border-orange-400">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>Attach Photo (Preview)</span>
              <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
            </label>
            {photoPreview && (
              <img
                src={photoPreview}
                alt="Hazard preview"
                className="w-12 h-12 rounded-lg object-cover border border-slate-600"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Share
            </a>
            <a
              href={smsUrl}
              className="py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Send className="w-4 h-4" />
              SMS Alert
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onSubmitPin({ lat, lng, type: reportType, note: note || `${reportType} spotted by citizen.` });
              onClose();
            }}
            className="w-full py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-bold transition-colors"
          >
            Pin Report on Live Map &amp; Trigger Alert
          </button>
        </div>
      </div>
    </div>
  );
}
