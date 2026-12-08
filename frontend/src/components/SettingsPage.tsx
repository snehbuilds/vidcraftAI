import React, { useState, useEffect } from 'react';
import { Preferences } from '../types';
import { SlidersHorizontal, Volume2, Bot, Cpu } from 'lucide-react';
import { GeneralSection, FONT_OPTIONS } from './settings/GeneralSection';
import { AudioVoicesSection } from './settings/AudioVoicesSection';
import { AiScriptSection } from './settings/AiScriptSection';
import { EngineSection } from './settings/EngineSection';
import { AgyInfo, KeyCheckState, SettingsTab } from './settings/types';

interface SettingsPageProps {
  prefs: Preferences;
  onUpdatePrefs: (updated: Partial<Preferences>) => void;
  onCheckSidecar: () => void;
  onNotify: (msg: string) => void;
}

const TABS: {
  id: SettingsTab;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'General', icon: SlidersHorizontal },
  { id: 'Audio & Voices', icon: Volume2 },
  { id: 'AI & Script', icon: Bot },
  { id: 'Engine & Sidecar', icon: Cpu },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  prefs,
  onUpdatePrefs,
  onCheckSidecar,
  onNotify,
}) => {
  const [tab, setTab] = useState<SettingsTab>('General');
  const [sarvamState, setSarvamState] = useState<KeyCheckState>('checking');
  const [deepgramState, setDeepgramState] = useState<KeyCheckState>('checking');
  const [sessionKeys, setSessionKeys] = useState<Record<string, string>>({});
  const [agyInfo, setAgyInfo] = useState<AgyInfo | null>(null);

  const sidecarBase = prefs.sidecar.replace(/\/$/, '');

  const checkApiKeys = async () => {
    setSarvamState('checking');
    setDeepgramState('checking');
    try {
      const res = await fetch(`${sidecarBase}/settings/api-keys`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSarvamState(data.sarvam?.configured ? 'active' : 'missing');
      setDeepgramState(data.deepgram?.configured ? 'active' : 'missing');
    } catch {
      setSarvamState('unreachable');
      setDeepgramState('unreachable');
    }
  };

  useEffect(() => {
    checkApiKeys();
  }, [sidecarBase]);

  const loadAgyAccounts = async () => {
    try {
      const res = await fetch(`${sidecarBase}/ai/agy/accounts`);
      if (res.ok) setAgyInfo(await res.json());
    } catch {}
  };

  useEffect(() => {
    if (tab === 'AI & Script') loadAgyAccounts();
  }, [tab, sidecarBase]);

  const handleAgyAction = async (
    action: 'add' | 'switch' | 'delete' | 'login',
    name: string,
  ) => {
    try {
      const res = await fetch(`${sidecarBase}/ai/agy/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      setAgyInfo(data);
      onNotify(
        action === 'login'
          ? `Opened Terminal to sign in Antigravity account "${name}"`
          : `Antigravity account updated (active: ${data.active_account})`,
      );
    } catch (e: any) {
      onNotify(`Antigravity account action failed: ${e.message}`);
    }
  };

  useEffect(() => {
    const theme = ['light', 'dark', 'system'].includes(prefs.theme) ? prefs.theme : 'dark';
    document.documentElement.dataset.theme =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    const font = (FONT_OPTIONS[prefs.uiFont] || FONT_OPTIONS.system)[1];
    document.documentElement.style.setProperty('--ui-font', font);
    document.documentElement.style.setProperty(
      '--ui-size',
      `${Math.max(11, Math.min(18, Number(prefs.uiSize) || 13))}px`,
    );
  }, [prefs]);

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      {/* Full-Width Sticky Enterprise Header + Tabs */}
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
                <span>Workspace</span>
                <span>/</span>
                <span className="text-text">Settings</span>
              </div>
              <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
                Workspace &amp; Runtime Configuration
              </h1>
            </div>

            {/* Live Environment Summary Strip */}
            <div className="hidden md:flex items-center gap-4 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2">
              <div>
                <span className="text-muted/70 mr-1.5">TTS:</span>
                <span className="font-semibold text-text">{prefs.defaultProvider}</span>
              </div>
              <span className="h-3 w-px bg-line" />
              <div>
                <span className="text-muted/70 mr-1.5">Engine:</span>
                <span className="font-semibold text-text">{prefs.engine}</span>
              </div>
              <span className="h-3 w-px bg-line" />
              <div>
                <span className="text-muted/70 mr-1.5">Sidecar:</span>
                <span className="font-mono text-text">{prefs.sidecar}</span>
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto -mb-px">
            {TABS.map(({ id, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium whitespace-nowrap border-0 border-b-2 rounded-none bg-transparent transition-colors ${
                    active
                      ? 'border-accent text-accent font-semibold'
                      : 'border-transparent text-muted hover:text-text hover:bg-hover/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{id}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Full-Width Workspace Body */}
      <main id="settingsContent" className="w-full flex-1 px-6 lg:px-8 py-6">
        {tab === 'General' && (
          <GeneralSection prefs={prefs} onUpdatePrefs={onUpdatePrefs} onNotify={onNotify} />
        )}

        {tab === 'Audio & Voices' && (
          <AudioVoicesSection
            prefs={prefs}
            onUpdatePrefs={onUpdatePrefs}
            onNotify={onNotify}
            sidecarBase={sidecarBase}
            sarvamState={sarvamState}
            setSarvamState={setSarvamState}
            deepgramState={deepgramState}
            setDeepgramState={setDeepgramState}
            onRefreshKeys={checkApiKeys}
            sessionKeys={sessionKeys}
            setSessionKeys={setSessionKeys}
          />
        )}

        {tab === 'AI & Script' && (
          <AiScriptSection
            prefs={prefs}
            onUpdatePrefs={onUpdatePrefs}
            onNotify={onNotify}
            sidecarBase={sidecarBase}
            agyInfo={agyInfo}
            onRefreshAgy={loadAgyAccounts}
            onAgyAction={handleAgyAction}
            sessionKeys={sessionKeys}
            setSessionKeys={setSessionKeys}
          />
        )}

        {tab === 'Engine & Sidecar' && (
          <EngineSection
            prefs={prefs}
            onUpdatePrefs={onUpdatePrefs}
            onNotify={onNotify}
            onCheckSidecar={onCheckSidecar}
          />
        )}
      </main>
    </div>
  );
};
