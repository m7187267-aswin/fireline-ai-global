import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface IoTSensorReading {
  nodeId: string;
  label: string;
  lat: number;
  lng: number;
  tempC: number;
  humidityPct: number;
  smokePpm: number;
  soilMoisturePct: number;
  batteryPct: number;
  source: 'demo-simulated' | 'live-hardware';
  updatedAt: string;
  alert: boolean;
}

// In-memory store for real ESP32 / Arduino / Raspberry Pi sensor POST payloads
const liveReadings = new Map<string, IoTSensorReading>();

function buildDemoNodes(lat: number, lng: number, tempC = 22, rh = 48): IoTSensorReading[] {
  const now = new Date().toISOString();
  return [
    {
      nodeId: 'ESP32-N1',
      label: 'North Ridge Tower',
      lat: +(lat + 0.032).toFixed(4),
      lng: +(lng + 0.025).toFixed(4),
      tempC: +(tempC + 0.8).toFixed(1),
      humidityPct: Math.max(15, rh - 4),
      smokePpm: 28,
      soilMoisturePct: 34,
      batteryPct: 92,
      source: 'demo-simulated',
      updatedAt: now,
      alert: false,
    },
    {
      nodeId: 'ESP32-E2',
      label: 'East Fuel Slope',
      lat: +(lat - 0.012).toFixed(4),
      lng: +(lng + 0.044).toFixed(4),
      tempC: +(tempC + 1.9).toFixed(1),
      humidityPct: Math.max(15, rh - 8),
      smokePpm: 62,
      soilMoisturePct: 24,
      batteryPct: 86,
      source: 'demo-simulated',
      updatedAt: now,
      alert: false,
    },
    {
      nodeId: 'ESP32-S3',
      label: 'South Valley Stream',
      lat: +(lat - 0.036).toFixed(4),
      lng: +(lng - 0.028).toFixed(4),
      tempC: +(tempC - 1.4).toFixed(1),
      humidityPct: Math.min(98, rh + 11),
      smokePpm: 14,
      soilMoisturePct: 61,
      batteryPct: 97,
      source: 'demo-simulated',
      updatedAt: now,
      alert: false,
    },
    {
      nodeId: 'ESP32-W4',
      label: 'West Village Gate',
      lat: +(lat + 0.01).toFixed(4),
      lng: +(lng - 0.04).toFixed(4),
      tempC: +tempC.toFixed(1),
      humidityPct: rh,
      smokePpm: 21,
      soilMoisturePct: 41,
      batteryPct: 79,
      source: 'demo-simulated',
      updatedAt: now,
      alert: false,
    },
  ];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat') ?? 11.405);
  const lng = Number(searchParams.get('lng') ?? 76.695);
  const tempC = Number(searchParams.get('temp') ?? 22);
  const rh = Number(searchParams.get('rh') ?? 48);

  if (liveReadings.size > 0) {
    return NextResponse.json({
      mode: 'live-hardware',
      nodes: Array.from(liveReadings.values()),
    });
  }

  return NextResponse.json({
    mode: 'demo-simulated',
    nodes: buildDemoNodes(
      Number.isFinite(lat) ? lat : 11.405,
      Number.isFinite(lng) ? lng : 76.695,
      Number.isFinite(tempC) ? tempC : 22,
      Number.isFinite(rh) ? rh : 48
    ),
  });
}

/**
 * Accepts live telemetry from ESP32 / Arduino / Raspberry Pi nodes:
 *   POST /api/iot
 *   { "nodeId": "ESP32-01", "lat": 11.40, "lng": 76.73, "tempC": 52, "humidityPct": 19, "smokePpm": 420, "soilMoisturePct": 14 }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const nodeId = String(body.nodeId ?? '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (!nodeId || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: 'Required fields: nodeId, lat, lng' },
        { status: 400 }
      );
    }

    const tempC = Number(body.tempC ?? 25);
    const humidityPct = Number(body.humidityPct ?? 50);
    const smokePpm = Number(body.smokePpm ?? 0);
    const soilMoisturePct = Number(body.soilMoisturePct ?? 40);
    const batteryPct = Number(body.batteryPct ?? 100);
    const alert = smokePpm >= 300 || tempC >= 50;

    const reading: IoTSensorReading = {
      nodeId,
      label: String(body.label ?? nodeId),
      lat,
      lng,
      tempC,
      humidityPct,
      smokePpm,
      soilMoisturePct,
      batteryPct,
      source: 'live-hardware',
      updatedAt: new Date().toISOString(),
      alert,
    };

    liveReadings.set(nodeId, reading);
    return NextResponse.json({ ok: true, reading });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }
}
