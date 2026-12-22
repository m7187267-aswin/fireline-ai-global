import type { AirQualityResponse } from '@/app/api/air-quality/route';
import type { HazardAssessment } from './hazards';
import type { CommanderOutput, TerrainGrid, WeatherState } from './types';

/**
 * Opens a clean, printable official Incident Brief Report and invokes Print / Save as PDF.
 * Zero extra PDF library bloat (fast & safe on Render's free tier).
 */
export function exportIncidentReportPdf(
  grid: TerrainGrid,
  weather: WeatherState,
  output: CommanderOutput,
  hazards: HazardAssessment[],
  airQuality: AirQualityResponse | null
): void {
  const win = window.open('', '_blank', 'width=900,height=720');
  if (!win) {
    window.print();
    return;
  }

  const hazardRows = hazards
    .map(
      (h) => `
      <tr>
        <td><strong>${h.titleEn}</strong></td>
        <td><strong>${h.score}/100 (${h.level})</strong></td>
        <td>${h.whenEn}</td>
        <td>${h.actionsEn[0] ?? ''}</td>
      </tr>`
    )
    .join('');

  const unitRows = output.units
    .map(
      (u) => `
      <tr>
        <td>${u.name}</td>
        <td>${u.homeLandmark}</td>
        <td>${u.distanceKm} km</td>
        <td>${u.etaMin} min</td>
        <td>${u.status}</td>
      </tr>`
    )
    .join('');

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FIRELINE AI — Incident Report (${grid.regionName})</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
    h1 { margin: 0 0 4px 0; color: #9a3412; font-size: 20px; }
    h2 { border-bottom: 2px solid #f97316; padding-bottom: 3px; margin: 18px 0 8px 0; font-size: 14px; }
    .meta { color: #475569; font-size: 12px; margin-bottom: 14px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
    .box .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
    .box .val { font-size: 16px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 6px; }
    th { background: #0f172a; color: #fff; text-align: left; padding: 6px 8px; }
    td { border: 1px solid #cbd5e1; padding: 5px 8px; vertical-align: top; }
    .footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <button onclick="window.print()" style="float:right;padding:8px 14px;background:#f97316;color:#fff;border:0;border-radius:6px;font-weight:700;cursor:pointer;">Save as PDF / Print</button>
  <h1>FIRELINE AI — Live Forest Incident Brief</h1>
  <div class="meta">
    Region: <strong>${grid.regionName}</strong> &middot;
    Center: ${grid.center[0].toFixed(3)}°, ${grid.center[1].toFixed(3)}° &middot;
    Generated: ${new Date().toLocaleString()}
  </div>

  <div class="grid">
    <div class="box"><div class="lbl">Fire Risk (FWI)</div><div class="val">${output.sentinel.fwi}/100 (${output.sentinel.riskLevel})</div></div>
    <div class="box"><div class="lbl">Weather</div><div class="val">${weather.temperatureC}°C · ${weather.humidityPct}% RH</div></div>
    <div class="box"><div class="lbl">Wind Push</div><div class="val">${weather.windSpeedKmh} km/h → ${output.sentinel.windVector.label}</div></div>
    <div class="box"><div class="lbl">Air Quality</div><div class="val">AQI ${airQuality?.usAqi ?? '--'} (${airQuality?.status ?? 'N/A'})</div></div>
  </div>

  <h2>Sun &amp; Peak Fire Window</h2>
  <p style="font-size:12px;">
    <strong>Sunrise:</strong> ${weather.sunrise ?? '06:20'} &nbsp;|&nbsp;
    <strong>Peak Fire Risk:</strong> ${weather.peakFireStart ?? '12:00'} – ${weather.peakFireEnd ?? '16:00'} &nbsp;|&nbsp;
    <strong>Sunset:</strong> ${weather.sunset ?? '18:10'} &nbsp;|&nbsp;
    <strong>Safest Window:</strong> ${weather.safeWindow ?? '04:00 – 08:00'}
  </p>

  <h2>AI Containment Impact (3-Hour Projection)</h2>
  <p style="font-size:12px;">
    <strong>Uncontained (No AI):</strong> ${output.impact.uncontainedBurnedHa.toLocaleString()} ha &nbsp;|&nbsp;
    <strong>Fireline AI Contained:</strong> ${output.impact.containedBurnedHa.toLocaleString()} ha &nbsp;|&nbsp;
    <strong>Saved:</strong> ${output.impact.hectaresSaved.toLocaleString()} ha (${output.impact.pctAreaSaved}% reduction)
  </p>
  <p style="font-size:12px;"><strong>Commander Briefing:</strong> ${output.briefing}</p>

  <h2>Multi-Hazard Assessment (Fire, Landslide, Fog, Wind, Rain)</h2>
  <table>
    <thead><tr><th>Hazard</th><th>Score</th><th>When It May Occur</th><th>Primary Action</th></tr></thead>
    <tbody>${hazardRows}</tbody>
  </table>

  <h2>Autonomous Unit Dispatch (A* Terrain Routing)</h2>
  <table>
    <thead><tr><th>Unit</th><th>Base</th><th>Distance</th><th>ETA</th><th>Status</th></tr></thead>
    <tbody>${unitRows}</tbody>
  </table>

  <div class="footer">
    Emergency Helplines (India): 112 (National) | 101 (Fire) | 1077 (Disaster) | 108 (Ambulance) | 1800-425-4484 (TN Forest Dept 24×7)<br/>
    Generated by FIRELINE AI — Global Multi-Agentic Forest Fire &amp; Hazard Platform
  </div>
  <script>setTimeout(() => window.print(), 350);</script>
</body>
</html>`);
  win.document.close();
}
