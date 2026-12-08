import { Preferences } from '../../types';

export type SettingsTab = 'General' | 'Audio & Voices' | 'AI & Script' | 'Engine & Sidecar';

export type KeyCheckState = 'checking' | 'active' | 'missing' | 'unreachable';

export interface AgyAccount {
  name: string;
  is_default: boolean;
  home_dir: string;
  initialized: boolean;
}

export interface AgyInfo {
  agy_available: boolean;
  agy_version?: string;
  active_account: string;
  accounts: AgyAccount[];
}

export interface SettingsSectionProps {
  prefs: Preferences;
  onUpdatePrefs: (updated: Partial<Preferences>) => void;
  onNotify: (msg: string) => void;
}
