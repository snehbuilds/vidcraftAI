import { StyleOption, Project } from './types';

export const STYLES: StyleOption[] = [
  { id: 'gsap', name: 'GSAP Motion (HTML)', icon: '🎞️', color: '#10b981' },
  { id: 'torque', name: 'TorqueTalk automotive', icon: '🏍️', color: '#d6a35f' },
  { id: 'stick', name: 'Stick story', icon: '✳', color: '#ff7043' },
  { id: 'tech', name: 'Tech explainer', icon: '⚡', color: '#425c42' },
  { id: 'folk', name: 'Bangla folk', icon: '🎭', color: '#a77c50' },
  { id: 'noir', name: 'Night file', icon: '◉', color: '#573a43' },
  { id: 'paper', name: 'Paper atlas', icon: '✦', color: '#b5a07b' },
  { id: 'motion', name: 'Creator motion', icon: '✺', color: '#62538e' },
  { id: 'clean', name: 'Clean tech', icon: '◈', color: '#9cad9f' },
  { id: 'shadow', name: 'Shadow puppet', icon: '◐', color: '#78604d' },
  { id: 'deep', name: 'Deep dive 3D', icon: '◎', color: '#366b71' },
  { id: 'inside', name: 'Inside out X-ray', icon: '✚', color: '#326a79' },
  { id: 'tall', name: 'Tall tale 3D', icon: '◆', color: '#bc926a' },
  { id: 'chalk', name: 'Chalk talk', icon: '✎', color: '#4c6a54' },
  { id: 'data', name: 'Data story', icon: '▥', color: '#3e526a' },
  { id: 'pop', name: 'Pop info', icon: '✿', color: '#a36081' },
  { id: 'software', name: 'Software walkthrough', icon: '▣', color: '#687a8c' },
  { id: 'warm', name: 'Warm canvas', icon: '▧', color: '#9c8061' },
];

export const PROVIDERS = [
  { id: 'sarvam', name: 'Sarvam AI', desc: 'API · Indic voices' },
  { id: 'deepgram-flux', name: 'Deepgram Flux', desc: 'API · Hindi/Bengali voices' },
  { id: 'edge-tts', name: 'Edge TTS', desc: 'Online · no API key' },
  { id: 'indicf5', name: 'IndicF5', desc: 'Local · voice cloning' },
  { id: 'kokoro', name: 'Kokoro', desc: 'Local · ONNX' },
  { id: 'buliai', name: 'BuliAI', desc: 'API · Bengali voices' },
  { id: 'elevenlabs', name: 'ElevenLabs', desc: 'API · multilingual' },
  { id: 'openai', name: 'OpenAI', desc: 'API · speech' },
  { id: 'custom', name: 'Custom provider', desc: 'API · configurable endpoint' },
];

export const VOICES: Record<string, string[]> = {
  en: ['Jenny', 'Guy', 'shubh', 'simran'],
  hi: ['Swara', 'Madhur', 'ritu', 'sunny', 'anand'],
  bn: ['Tanishaa', 'Nabanita', 'roopa', 'ratan'],
  ta: ['gokul', 'vijay'],
  te: ['kavitha', 'tarun'],
  kn: ['dev'],
  mr: ['soham', 'rupali'],
  gu: ['pooja'],
  pa: ['rahul'],
  ml: ['sarvam-ml'],
  or: ['sarvam-od'],
};

export const PRIMARY_LANGUAGES = [
  ['hi', 'हि', 'हिन्दी', 'Swara, Madhur, ritu, sunny'],
  ['bn', 'বা', 'বাংলা', 'Tanishaa, Nabanita, roopa'],
  ['en', 'Aa', 'English', 'Jenny, Guy, shubh'],
];

export const OTHER_LANGUAGES = [
  ['ta', 'த', 'தமிழ்', 'Tamil'],
  ['te', 'తె', 'తెలుగు', 'Telugu'],
  ['kn', 'ಕ', 'ಕನ್ನಡ', 'Kannada'],
  ['mr', 'म', 'मराठी', 'Marathi'],
  ['gu', 'ગ', 'ગુજરાતી', 'Gujarati'],
  ['pa', 'ਪ', 'ਪੰਜਾਬੀ', 'Punjabi'],
  ['ml', 'മ', 'മലയാളം', 'Malayalam'],
  ['or', 'ଓ', 'ଓଡ଼ିଆ', 'Odia'],
];

export function getDefaultVoice(provider: string, lang: string): string {
  const normProvider = (provider || 'edge-tts').replace('edge_tts', 'edge-tts');
  if (normProvider === 'deepgram-flux') {
    if (lang === 'hi') return 'flux-ajay-hi';
    if (lang === 'bn') return 'flux-afsana-bn';
    return 'flux-rohan-en';
  }
  if (normProvider === 'edge-tts') {
    if (lang === 'bn') return 'bn-BD-NabanitaNeural';
    if (lang === 'hi') return 'hi-IN-MadhurNeural';
    return 'en-US-JennyNeural';
  }
  return VOICES[lang]?.[0] || VOICES.en[0];
}

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'stickman-demo',
    name: 'Stickman Story — Power of Daily Habits',
    lang: 'en',
    aspect: '9:16',
    style: 'stick',
    provider: 'edge-tts',
    voice: 'Jenny',
    cues: [
      { start: 0, end: 3.0, text: 'Every great journey starts with a simple step.', title: 'The First Step' },
      { start: 3.0, end: 6.5, text: 'When you practice daily, momentum takes over.', title: 'Momentum' },
      { start: 6.5, end: 10.0, text: 'Watch your progress grow into unstoppable success.', title: 'Unstoppable' },
    ],
  },
  {
    id: 'demo',
    name: 'The tiny habit',
    lang: 'en',
    aspect: '9:16',
    style: 'folk',
    provider: 'edge-tts',
    voice: 'Jenny',
    cues: [
      { start: 0, end: 4, text: 'Small habits can change your life.', title: 'The tiny habit' },
      { start: 4, end: 9, text: 'Start with just two minutes every day.', title: 'Two minutes' },
      { start: 9, end: 15, text: 'Consistency matters more than perfection.', title: 'Keep showing up' },
      { start: 15, end: 22, text: 'Watch your progress grow over time.', title: 'The transformation' },
    ],
  },
];
