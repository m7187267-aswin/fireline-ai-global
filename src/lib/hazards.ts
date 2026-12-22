import { SentinelReport, TerrainGrid, WeatherState } from './types';

export interface HazardAssessment {
  id: 'fire' | 'landslide' | 'fog' | 'wind' | 'flood';
  score: number; // 0..100
  level: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';
  titleEn: string;
  titleTa: string;
  whenEn: string;
  whenTa: string;
  signsEn: string;
  signsTa: string;
  actionsEn: string[];
  actionsTa: string[];
}

function toLevel(score: number): HazardAssessment['level'] {
  if (score >= 72) return 'EXTREME';
  if (score >= 52) return 'HIGH';
  if (score >= 30) return 'MODERATE';
  return 'LOW';
}

/**
 * Computes real-world multi-hazard risk assessments for ANY forest on Earth
 * using live Open-Meteo weather + 24h forecast + real DEM terrain slopes.
 */
export function assessMultiHazards(
  grid: TerrainGrid,
  weather: WeatherState,
  sentinel: SentinelReport
): HazardAssessment[] {
  // Compute real terrain steepness metrics from DEM
  let maxSlope = 0;
  let steepCells = 0;
  for (const s of grid.slopeDeg) {
    if (s > maxSlope) maxSlope = s;
    if (s >= 18) steepCells++;
  }
  const steepPct = Math.round((steepCells / Math.max(1, grid.slopeDeg.length)) * 100);

  // Sum 24h projected rainfall from forecast
  const rain24h = (weather.forecast24h ?? []).reduce((sum, p) => sum + (p.rainMm ?? 0), 0) * 2;
  const effectiveRain = Math.max(weather.precipitationMm * 4, rain24h);

  // 1. Forest Fire
  const fireScore = sentinel.fwi;

  // 2. Landslide (real slope + rainfall + high humidity saturation)
  const slopeFactor = Math.min(55, (maxSlope / 32) * 40 + steepPct * 0.45);
  const rainFactor = Math.min(40, effectiveRain * 3.5);
  const satFactor = weather.humidityPct >= 82 ? 12 : weather.humidityPct >= 68 ? 5 : 0;
  const landslideScore = Math.round(Math.max(4, Math.min(98, slopeFactor * 0.55 + rainFactor + satFactor)));

  // 3. Dense Fog / Low Visibility
  const fogScore = Math.round(Math.max(5, Math.min(98, (100 - weather.visibilityPct) * 1.15)));

  // 4. Strong Gale / Falling Trees
  const windScore = Math.round(Math.max(5, Math.min(98, (weather.windSpeedKmh / 42) * 100)));

  // 5. Flash Flood / Heavy Rain
  const floodScore = Math.round(Math.max(3, Math.min(98, effectiveRain * 4.2 + (weather.precipitationMm > 3 ? 25 : 0))));

  const peakStart = weather.peakFireStart ?? '12:00';
  const peakEnd = weather.peakFireEnd ?? '16:00';
  const sunrise = weather.sunrise ?? '06:20';
  const sunset = weather.sunset ?? '18:10';

  return [
    {
      id: 'fire',
      score: fireScore,
      level: toLevel(fireScore),
      titleEn: 'Forest Fire',
      titleTa: 'காட்டுத்தீ (Forest Fire)',
      whenEn: `Highest risk today between ${peakStart} – ${peakEnd} (hot/dry peak). Dryness: ${sentinel.drynessIndex}/100.`,
      whenTa: `இன்று ${peakStart} – ${peakEnd} மணிக்குள் அதிக வாய்ப்பு (வெப்பம் & வறட்சி ${sentinel.drynessIndex}/100).`,
      signsEn: `Smoke plumes, burning smell, rapid wind push toward ${sentinel.windVector.label}.`,
      signsTa: `புகை மேகம், கரி வாசனை, காற்று ${sentinel.windVector.label} திசையில் தீயைத் தள்ளும்.`,
      actionsEn: [
        'Move upwind or sideways — NEVER run uphill ahead of fire.',
        'Avoid lighting campfires, trash, or cigarettes near dry grass.',
        'Report smoke immediately to Forest Dept / Emergency 112.',
      ],
      actionsTa: [
        'தீக்கு எதிர்த் திசையில் (Upwind) நகருங்கள் — மலை மேல்நோக்கி ஓட வேண்டாம்.',
        'உலர்ந்த புல்/காடுகளில் தீ மூட்டவோ புகைபிடிக்கவோ வேண்டாம்.',
        'புகை தெரிந்தால் உடனே வனத்துறை அல்லது 112-க்கு தகவல் கொடுங்கள்.',
      ],
    },
    {
      id: 'landslide',
      score: landslideScore,
      level: toLevel(landslideScore),
      titleEn: 'Landslide / Slope Slip',
      titleTa: 'மண் சரிவு (Landslide)',
      whenEn:
        effectiveRain >= 4
          ? `Active wet/rain risk (${effectiveRain.toFixed(1)} mm/24h) on steep slopes (max ${maxSlope.toFixed(0)}°).`
          : `Low right now (dry). Usually strikes during heavy rain on steep slopes (max ${maxSlope.toFixed(0)}°, ${steepPct}% steep terrain).`,
      whenTa:
        effectiveRain >= 4
          ? `மழை காரணமாக (${effectiveRain.toFixed(1)} mm) செங்குத்தான சரிவுகளில் (${maxSlope.toFixed(0)}°) மண் சரிவு அபாயம்!`
          : `இப்போது வறட்சி என்பதால் குறைவு. ஆனால் கனமழையின் போது செங்குத்தான (${maxSlope.toFixed(0)}°) மலைச் சரிவுகளில் ஏற்படலாம்.`,
      signsEn: 'Cracks on roads/soil, muddy water streams, tilting trees or loose falling stones.',
      signsTa: 'சாலை/மண்ணில் விரிசல், சேற்று நீர் ஓட்டம், சாயும் மரங்கள், உருளும் கற்கள்.',
      actionsEn: [
        'Stay away from steep hill cuts, ghat roads & valley streams in rain.',
        'Evacuate to flat high ground if you hear rumbling or cracking sounds.',
        'Never cross mud-debris roads; call Disaster Helpline 1077 / 112.',
      ],
      actionsTa: [
        'கனமழையில் செங்குத்தான மலைச் சரிவு & மலைப் பாதைகளில் பயணத்தைத் தவிர்க்கவும்.',
        'இடி போன்ற சத்தம் / விரிசல் கண்டால் உடனே சமவெளி/பாதுகாப்பான இடத்திற்குச் செல்லுங்கள்.',
        'சேறு & கற்கள் விழுந்த சாலையைக் கடக்க வேண்டாம்; 1077 / 112 அழைக்கவும்.',
      ],
    },
    {
      id: 'fog',
      score: fogScore,
      level: toLevel(fogScore),
      titleEn: 'Dense Fog / Low Visibility',
      titleTa: 'அடர் மூடுபனி (Dense Fog)',
      whenEn: `Visibility now ${weather.visibilityPct}%. Most common after ${sunset} until ${sunrise} in hill valleys.`,
      whenTa: `தற்போதைய பார்வைத் திறன் ${weather.visibilityPct}%. பெரும்பாலும் ${sunset} முதல் ${sunrise} வரை அதிகம்.`,
      signsEn: 'White mist blanket, wet slippery roads, headlights visible only a few meters ahead.',
      signsTa: 'வழுக்கும் சாலை, அடர்ந்த வெள்ளைப் பனிமூட்டம், சில மீட்டர் தூரம் மட்டுமே தெரியும்.',
      actionsEn: [
        'Slow down & turn on low-beam fog lights (avoid high-beam glare).',
        'Stay on marked trails; delay drone flights & ridge trekking.',
      ],
      actionsTa: [
        'மெதுவாக ஓட்டி Low-beam Fog Lights மட்டும் பயன்படுத்துங்கள்.',
        'பாதையை விட்டு வெளியேறாதீர்கள்; மலை நடை/ட்ரோன் பயணத்தை ஒத்திவையுங்கள்.',
      ],
    },
    {
      id: 'wind',
      score: windScore,
      level: toLevel(windScore),
      titleEn: 'High Wind / Tree Fall',
      titleTa: 'பலத்த காற்று & மரம் விழுதல்',
      whenEn: `Current wind ${weather.windSpeedKmh} km/h pushing toward ${sentinel.windVector.label}. Gusts rise in afternoons.`,
      whenTa: `தற்போதைய காற்று ${weather.windSpeedKmh} km/h (${sentinel.windVector.label} திசை). பிற்பகலில் வேகம் கூடலாம்.`,
      signsEn: 'Swaying eucalyptus/pine branches, power flicker, flying sparks or dust.',
      signsTa: 'யூகலிப்டஸ்/பைன் கிளைகள் ஆடுதல், மின்சாரத் துண்டிப்பு, தீப்பொறி பறத்தல்.',
      actionsEn: [
        'Do not park or shelter under tall old eucalyptus/pine trees.',
        'Keep away from snapped power lines and report hazards immediately.',
      ],
      actionsTa: [
        'உயரமான பழைய மரங்களின் கீழ் நிற்கவோ வாகனங்களை நிறுத்தவோ வேண்டாம்.',
        'அறுந்து விழுந்த மின் கம்பிகளைத் தொடாமல் உடனே தகவல் கொடுங்கள்.',
      ],
    },
    {
      id: 'flood',
      score: floodScore,
      level: toLevel(floodScore),
      titleEn: 'Heavy Rain / Flash Flood',
      titleTa: 'கனமழை & திடீர் வெள்ளம்',
      whenEn: `Current rain ${weather.precipitationMm} mm/h · 24h est. ${effectiveRain.toFixed(1)} mm.`,
      whenTa: `தற்போதைய மழை ${weather.precipitationMm} mm/h · 24-மணி நேர மதிப்பு ${effectiveRain.toFixed(1)} mm.`,
      signsEn: 'Dark storm clouds, rapidly rising muddy streams, overflowing culverts.',
      signsTa: 'கருமேகங்கள், திடீரென உயரும் சேற்று நீரோடைகள், பாலங்களில் நீர் வழிதல்.',
      actionsEn: [
        'Move uphill from stream banks & low bridges immediately.',
        'Never walk or drive through fast-moving water.',
      ],
      actionsTa: [
        'ஓடைகள் மற்றும் தாழ்வான பாலங்களிலிருந்து உடனே மேடான இடத்திற்கு நகருங்கள்.',
        'வேகமாக ஓடும் நீரைக் கடந்து நடக்கவோ வாகனம் ஓட்டவோ வேண்டாம்.',
      ],
    },
  ];
}
