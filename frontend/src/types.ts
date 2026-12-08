import type { CartoonProject } from './cartoon';

export interface Cue {
  start: number;
  end: number;
  text: string;
  title?: string;
  environment?: string;
  ai_bg?: string;
  torqueKey?: string;
  character_id?: string;
  caption?: string;
  speaker?: string;
  voice?: string;
  pitch?: string;
  rate?: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'image' | 'audio' | 'video';
  url: string;
}

export interface AudioMixSettings {
  voiceVolume: number; // 0..1.5
  bgmVolume: number; // 0..1
  bgmUrl?: string;
  bgmName?: string;
  autoDuck?: boolean;
}

export interface CaptionSettings {
  kinetic?: boolean;
  positionY?: number; // percentage from bottom (e.g. 9)
}

export interface Project {
  id: string;
  name: string;
  lang: string;
  aspect: '9:16' | '16:9' | '1:1' | string;
  style: string;
  provider: string;
  voice: string;
  speed?: number;
  cues: Cue[];
  duration?: number;
  pageName?: string;
  seriesTracker?: string;
  fromSrt?: boolean;
  useAgy?: boolean;
  cartoon?: CartoonProject;
  agyAccount?: string;
  audioUrl?: string;
  generatedVoiceSignature?: string;
  audioPath?: string;
  audioLocalPath?: string;
  rmsPath?: string;
  lastRenderUrl?: string;
  lastRenderFilename?: string;
  lastRenderSize?: number;
  thumbnailUrl?: string;
  torqueSource?: { slug: string; kind: 'comparison' | 'spotlight' };
  torqueVoiceDirty?: boolean;
  mediaBin?: MediaAsset[];
  audioMix?: AudioMixSettings;
  captions?: CaptionSettings;
}

export interface StyleOption {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface VoiceProviderConfig {
  rate?: number;
  credits?: string | number;
  budget?: number;
  spent?: number;
  unit?: string;
  model?: string;
  endpoint?: string;
}

export interface Preferences {
  theme: 'dark' | 'light' | 'system';
  uiFont: string;
  uiSize: number;
  defaultProvider: string;
  wpm: number;
  currency: string;
  budget: number;
  spent: number;
  scriptProvider: string;
  scriptModel: string;
  sidecar: string;
  engine: string;
  mcp: string;
  configs: Record<string, VoiceProviderConfig>;
}
