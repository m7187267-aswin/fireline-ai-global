export type AppLanguage = 'en' | 'ta' | 'hi' | 'ml' | 'kn';

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string; speechCode: string }[] = [
  { code: 'en', label: 'English', speechCode: 'en-IN' },
  { code: 'ta', label: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'hi', label: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'ml', label: 'മലയാളം', speechCode: 'ml-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
];

export interface LangStrings {
  liveWeather: string;
  simOverride: string;
  listen: string;
  stop: string;
  syncLive: string;
  alerts: string;
  alertsOn: string;
  forests: string;
  searchPlaceholder: string;
  safeTitle: string;
  safeSub: string;
  modTitle: string;
  modSub: string;
  highTitle: string;
  highSub: string;
  extTitle: string;
  extSub: string;
  tabMap: string;
  tabControls: string;
  tabAgents: string;
  tabGuide: string;
  reportSmoke: string;
  exportReport: string;
}

export const I18N: Record<AppLanguage, LangStrings> = {
  en: {
    liveWeather: 'LIVE WEATHER',
    simOverride: 'SIM OVERRIDE',
    listen: 'Listen',
    stop: 'Stop',
    syncLive: 'Sync Live',
    alerts: 'Alerts',
    alertsOn: 'Alerts ON',
    forests: 'Forests:',
    searchPlaceholder: 'Search ANY forest worldwide (Amazon, California, Bandipur, Ooty...)',
    safeTitle: 'SAFE TODAY — LOW FIRE RISK',
    safeSub: 'Cool & humid air right now. Live monitoring remains active across this forest.',
    modTitle: 'BE CAREFUL — MODERATE RISK',
    modSub: 'Vegetation may dry out during afternoon peak sun. Check the Sun & Fire guide below.',
    highTitle: 'HIGH FIRE RISK — BE VERY CAREFUL',
    highSub: 'Hot/dry or windy conditions. Avoid open flames and monitor wind direction.',
    extTitle: 'EXTREME DANGER — STAY ALERT!',
    extSub: 'Fire spreads very fast right now. Do not light fires and report any smoke immediately.',
    tabMap: 'Map',
    tabControls: 'Controls',
    tabAgents: 'Agents',
    tabGuide: 'Guide',
    reportSmoke: 'Report / Share',
    exportReport: 'Export PDF',
  },
  ta: {
    liveWeather: 'நேரடி வானிலை',
    simOverride: 'மாதிரி நிலை',
    listen: 'கேளுங்கள்',
    stop: 'நிறுத்து',
    syncLive: 'புதுப்பி',
    alerts: 'அலர்ட்',
    alertsOn: 'அலர்ட் ON',
    forests: 'காடுகள்:',
    searchPlaceholder: 'உலகின் எந்தக் காட்டையும் தேடுங்கள் (Amazon, Bandipur, Ooty...)',
    safeTitle: '🟢 இன்று பாதுகாப்பானது (குறைந்த ஆபத்து)',
    safeSub: 'ஈரப்பதம் நன்றாக உள்ளது. இயல்பு நிலையில் கண்காணிப்பு தொடர்கிறது.',
    modTitle: '🟡 கவனமாக இருங்கள் (நடுத்தர ஆபத்து)',
    modSub: 'பகலில் ஈரப்பதம் குறையும். அதிக ஆபத்து நேரத்தை கீழே பாருங்கள்.',
    highTitle: '🟠 அதிக தீ ஆபத்து!',
    highSub: 'வெயில் & காற்று அதிகம். கவனமாக இருக்கவும்; தீப்புள்ளி எதுவும் வேண்டாம்.',
    extTitle: '🔴 மிக அதிக ஆபத்து — எச்சரிக்கை!',
    extSub: 'தீ மிக வேகமாகப் பரவும். காட்டுக்குள் தீ மூட்ட வேண்டாம்; புகை கண்டால் உடனே தகவல் சொல்லுங்கள்.',
    tabMap: 'வரைபடம்',
    tabControls: 'கட்டுப்பாடு',
    tabAgents: 'AI குழு',
    tabGuide: 'வழிகாட்டி',
    reportSmoke: 'புகை தகவல்',
    exportReport: 'PDF அறிக்கை',
  },
  hi: {
    liveWeather: 'लाइव मौसम',
    simOverride: 'सिमुलेशन',
    listen: 'सुनें',
    stop: 'रोकें',
    syncLive: 'लाइव सिंक',
    alerts: 'अलर्ट',
    alertsOn: 'अलर्ट चालू',
    forests: 'जंगल:',
    searchPlaceholder: 'दुनिया का कोई भी जंगल खोजें (Amazon, Corbett, Bandipur, Ooty...)',
    safeTitle: '🟢 आज सुरक्षित — कम आग का खतरा',
    safeSub: 'हवा में नमी अच्छी है। लाइव निगरानी सक्रिय है।',
    modTitle: '🟡 सावधान रहें — मध्यम खतरा',
    modSub: 'दोपहर की धूप में सूखी पत्तियाँ जल्दी जल सकती हैं।',
    highTitle: '🟠 उच्च आग का खतरा!',
    highSub: 'गर्म/तेज़ हवा। खुली आग न जलाएं और हवा की दिशा देखें।',
    extTitle: '🔴 अत्यधिक खतरा — सतर्क रहें!',
    extSub: 'आग बहुत तेज़ी से फैल सकती है। धुआँ दिखते ही 112 पर सूचना दें।',
    tabMap: 'नक्शा',
    tabControls: 'कंट्रोल',
    tabAgents: 'AI एजेंट',
    tabGuide: 'गाइड',
    reportSmoke: 'सूचना/शेयर',
    exportReport: 'PDF रिपोर्ट',
  },
  ml: {
    liveWeather: 'തത്സമയ കാലാവസ്ഥ',
    simOverride: 'സിമുലേഷൻ',
    listen: 'കേൾക്കാം',
    stop: 'നിർത്തുക',
    syncLive: 'അപ്ഡേറ്റ്',
    alerts: 'അലേർട്ട്',
    alertsOn: 'അലേർട്ട് ON',
    forests: 'കാടുകൾ:',
    searchPlaceholder: 'ലോകത്തെ ഏത് കാടും തിരയുക (Amazon, Wayanad, Ooty...)',
    safeTitle: '🟢 ഇന്ന് സുരക്ഷിതം — കുറഞ്ഞ അപകടസാധ്യത',
    safeSub: 'നല്ല ഈർപ്പമുണ്ട്. തത്സമയ നിരീക്ഷണം തുടരുന്നു.',
    modTitle: '🟡 ശ്രദ്ധിക്കുക — ഇടത്തരം അപകടസാധ്യത',
    modSub: 'ഉച്ചയ്ക്ക് വരണ്ട കാറ്റ് ഉണ്ടാകാൻ സാധ്യതയുണ്ട്.',
    highTitle: '🟠 ഉയർന്ന തീപിടുത്ത സാധ്യത!',
    highSub: 'തീ പടരാൻ സാധ്യത കൂടുതലാണ്. ജാഗ്രത പാലിക്കുക.',
    extTitle: '🔴 അതിജാഗ്രത — വലിയ അപകടം!',
    extSub: 'പുക കണ്ടാൽ ഉടൻ 112 / വനംവകുപ്പിനെ അറിയിക്കുക.',
    tabMap: 'ഭൂപടം',
    tabControls: 'കൺട്രോൾ',
    tabAgents: 'AI ടീം',
    tabGuide: 'ഗൈഡ്',
    reportSmoke: 'റിപ്പോർട്ട്',
    exportReport: 'PDF റിപ്പോർട്ട്',
  },
  kn: {
    liveWeather: 'ಲೈವ್ ಹವಾಮಾನ',
    simOverride: 'ಸಿಮ್ಯುಲೇಶನ್',
    listen: 'ಕೇಳಿ',
    stop: 'ನಿಲ್ಲಿಸಿ',
    syncLive: 'ಸಿಂಕ್',
    alerts: 'ಅಲರ್ಟ್',
    alertsOn: 'ಅಲರ್ಟ್ ON',
    forests: 'ಅರಣ್ಯಗಳು:',
    searchPlaceholder: 'ಯಾವುದೇ ಅರಣ್ಯ ಹುಡುಕಿ (Bandipur, Amazon, Ooty...)',
    safeTitle: '🟢 ಇಂದು ಸುರಕ್ಷಿತ — ಕಡಿಮೆ ಅಪಾಯ',
    safeSub: 'ಗಾಳಿಯಲ್ಲಿ ತೇವಾಂಶ ಉತ್ತಮವಾಗಿದೆ. ಲೈವ್ ಮೇಲ್ವಿಚಾರಣೆ ಸಕ್ರಿಯವಾಗಿದೆ.',
    modTitle: '🟡 ಎಚ್ಚರ — ಮಧ್ಯಮ ಅಪಾಯ',
    modSub: 'ಮಧ್ಯಾಹ್ನದ ಬಿಸಿಲಿನಲ್ಲಿ ಒಣ ಹುಲ್ಲು ಬೇಗ ಹೊತ್ತಿಕೊಳ್ಳಬಹುದು.',
    highTitle: '🟠 ಹೆಚ್ಚಿನ ಬೆಂಕಿ ಅಪಾಯ!',
    highSub: 'ತೆರೆದ ಬೆಂಕಿ ಹಚ್ಚಬೇಡಿ ಮತ್ತು ಗಾಳಿಯ ದಿಕ್ಕನ್ನು ಗಮನಿಸಿ.',
    extTitle: '🔴 ಅತ್ಯಂತ ಅಪಾಯ — ಎಚ್ಚರಿಕೆ!',
    extSub: 'ಹೊಗೆ ಕಂಡ ತಕ್ಷಣ 112 / ಅರಣ್ಯ ಇಲಾಖೆಗೆ ಮಾಹಿತಿ ನೀಡಿ.',
    tabMap: 'ನಕ್ಷೆ',
    tabControls: 'ನಿಯಂತ್ರಣ',
    tabAgents: 'AI ತಂಡ',
    tabGuide: 'ಮಾರ್ಗದರ್ಶಿ',
    reportSmoke: 'ವರದಿ/ಹಂಚಿ',
    exportReport: 'PDF ವರದಿ',
  },
};
