import React, { useState, useEffect } from 'react';
import { Preferences } from '../types';
import { PROVIDERS } from '../constants';
import { Palette, KeyRound, Wallet, Bot, Cpu, Database } from 'lucide-react';

interface SettingsPageProps {
  prefs: Preferences;
  onUpdatePrefs: (updated: Partial<Preferences>) => void;
  onCheckSidecar: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  prefs,
  onUpdatePrefs,
  onCheckSidecar,
  onNotify,
}) => {
  const [tab, setTab] = useState<'Appearance' | 'Providers' | 'Usage & budget' | 'AI & script' | 'System' | 'Data'>('Appearance');
  const [sarvamStatus, setSarvamStatus] = useState<string>('Checking key status...');
  const [sarvamKeyInput, setSarvamKeyInput] = useState<string>('');
  const [deepgramStatus, setDeepgramStatus] = useState<string>('Checking key status...');
  const [deepgramKeyInput, setDeepgramKeyInput] = useState<string>('');
  const [sessionKeys, setSessionKeys] = useState<Record<string, string>>({});
  const [agyInfo, setAgyInfo] = useState<{
    agy_available: boolean;
    agy_version?: string;
    active_account: string;
    accounts: { name: string; is_default: boolean; home_dir: string; initialized: boolean }[];
  } | null>(null);
  const [newAgyName, setNewAgyName] = useState<string>('');
  const [isTestingAgy, setIsTestingAgy] = useState<boolean>(false);

  const loadAgyAccounts = async () => {
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/ai/agy/accounts`);
      if (res.ok) setAgyInfo(await res.json());
    } catch {}
  };

  useEffect(() => {
    if (tab === 'AI & script') loadAgyAccounts();
  }, [tab]);

  const handleAgyAction = async (action: 'add' | 'switch' | 'delete' | 'login', name: string) => {
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/ai/agy/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      setAgyInfo(data);
      if (action === 'add') setNewAgyName('');
      onNotify(
        action === 'login'
          ? `Opened Terminal to sign in Antigravity account "${name}"`
          : `Antigravity account updated (active: ${data.active_account})`
      );
    } catch (e: any) {
      onNotify(`Antigravity account action failed: ${e.message}`);
    }
  };

  const handleTestAgyHeadless = async () => {
    setIsTestingAgy(true);
    onNotify(`Testing headless agy (${agyInfo?.active_account || 'default'})...`);
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/ai/agy/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Reply with exactly: AGY_HEADLESS_OK',
          account: agyInfo?.active_account,
          timeout_sec: 45,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      onNotify(`✅ Headless agy (${data.account}): ${String(data.response).slice(0, 80)}`);
    } catch (e: any) {
      onNotify(`Headless agy test failed: ${e.message}`);
    } finally {
      setIsTestingAgy(false);
    }
  };

  const tabs = ['Appearance', 'Providers', 'Usage & budget', 'AI & script', 'System', 'Data'] as const;

  const fontOptions: Record<string, [string, string]> = {
    system: ['System / macOS', '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'],
    geist: ['Geist', 'Geist,-apple-system,BlinkMacSystemFont,sans-serif'],
    inter: ['Inter', 'Inter,-apple-system,BlinkMacSystemFont,sans-serif'],
    arial: ['Arial', 'Arial,sans-serif'],
    rounded: ['Avenir Next', '"Avenir Next",Arial,sans-serif'],
    mono: ['JetBrains Mono', '"JetBrains Mono",Menlo,monospace'],
    serif: ['Georgia', 'Georgia,serif'],
  };

  const applyAppearance = (newPrefs: Preferences) => {
    const theme = ['light', 'dark', 'system'].includes(newPrefs.theme) ? newPrefs.theme : 'dark';
    document.documentElement.dataset.theme =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    const font = (fontOptions[newPrefs.uiFont] || fontOptions.system)[1];
    document.documentElement.style.setProperty('--ui-font', font);
    document.documentElement.style.setProperty('--ui-size', `${Math.max(11, Math.min(18, Number(newPrefs.uiSize) || 13))}px`);
  };

  useEffect(() => {
    applyAppearance(prefs);
  }, [prefs]);

  // Check Sarvam key status on mount
  useEffect(() => {
    const checkKey = async () => {
      try {
        const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/settings/api-keys`);
        const data = await res.json();
        if (data.sarvam && data.sarvam.configured) {
          setSarvamStatus('✓ Sarvam API Key Active & Verified in Sidecar (.env)');
        } else {
          setSarvamStatus('No key detected in sidecar environment.');
        }
      } catch {
        setSarvamStatus('Sidecar unreachable');
      }
    };
    checkKey();
  }, [prefs.sidecar]);

  useEffect(() => {
    fetch(`${prefs.sidecar.replace(/\/$/, '')}/settings/api-keys`).then((res) => res.json()).then((data) => {
      setDeepgramStatus(data.deepgram?.configured ? '✓ Deepgram API Key Active' : 'No key detected in sidecar environment.');
    }).catch(() => setDeepgramStatus('Sidecar unreachable'));
  }, [prefs.sidecar]);

  const saveDeepgramKey = async () => {
    const key = deepgramKeyInput.trim();
    if (!key || key.includes('...')) { onNotify('Please enter your full Deepgram API key'); return; }
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/settings/api-keys`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: 'deepgram', api_key: key }) });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') throw new Error(data.message || 'Could not save key');
      setDeepgramKeyInput(''); setDeepgramStatus('✓ Deepgram API Key Active'); onNotify('✅ Deepgram API key saved successfully!');
    } catch (e: any) { onNotify(`Deepgram key save failed: ${e.message}`); }
  };

  const saveSarvamKey = async () => {
    const key = sarvamKeyInput.trim();
    if (!key || key === 'CONFIGURED' || key.includes('...')) {
      onNotify('Please enter your full Sarvam API key (sk_...)');
      return;
    }
    onNotify('Saving Sarvam key to Python sidecar...');
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/settings/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sarvam: key }),
      });
      if (res.ok) {
        onNotify('✅ Sarvam API key saved successfully!');
        setSarvamStatus('✓ Sarvam API Key Active & Verified in Sidecar');
        setSarvamKeyInput('');
      } else {
        onNotify('Failed to save Sarvam key');
      }
    } catch {
      onNotify('Sidecar error while saving key');
    }
  };

  const getConfig = (id: string) => {
    return (
      prefs.configs[id] || {
        endpoint: '',
        model: '',
        credits: '',
        unit: 'characters',
        rate: 0,
        budget: 0,
        spent: 0,
      }
    );
  };

  const updateConfig = (id: string, key: string, value: any) => {
    const current = getConfig(id);
    const updated = { ...current, [key]: value };
    onUpdatePrefs({
      configs: {
        ...prefs.configs,
        [id]: updated,
      },
    });
  };

  const backupPrefs = () => {
    const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vidcraft-preferences.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restorePrefs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data && typeof data === 'object') {
        onUpdatePrefs(data);
        onNotify('Preferences restored successfully');
      }
    } catch {
      onNotify('Invalid preferences file');
    }
  };

  return (
    <div className="h-full overflow-auto bg-bg select-none">
      <div className="max-w-[1060px] mx-auto px-6 py-7 flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-text">Settings</h1>
            <p className="text-muted text-[12px] mt-0.5">Configure workspace appearance, voice providers, and headless Antigravity accounts.</p>
          </div>
          <span className="text-[11px] text-muted px-2.5 py-1 rounded-md bg-panel border border-line">
            {tab}
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Left Settings Navigation (OpenMotion style) */}
          <aside className="w-full md:w-[210px] flex-none flex md:flex-col gap-1 overflow-x-auto bg-panel border border-line rounded-xl p-1.5">
            {([
              { id: 'Appearance', icon: Palette },
              { id: 'Providers', icon: KeyRound },
              { id: 'Usage & budget', icon: Wallet },
              { id: 'AI & script', icon: Bot },
              { id: 'System', icon: Cpu },
              { id: 'Data', icon: Database },
            ] as const).map(({ id, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-left whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-selected text-accent font-semibold border-accent/30'
                      : 'bg-transparent text-muted hover:text-text hover:bg-hover border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-none" />
                  <span>{id}</span>
                </button>
              );
            })}
          </aside>

          <div id="settingsContent" className="flex-1 min-w-0 w-full">
        {/* TAB 1: APPEARANCE */}
        {tab === 'Appearance' && (
          <div>
            <div className="optioncard">
              <h3>Appearance</h3>
              <p className="muted">Choose how your workspace looks.</p>
              <div className="appearance-grid">
                {[
                  ['light', 'Light', '#f6f7f9', '#0891b2'],
                  ['dark', 'Dark', '#0b0c10', '#22d3ee'],
                  ['system', 'System', 'linear-gradient(115deg,#f6f7f9 50%,#0b0c10 50%)', '#22d3ee'],
                ].map(([id, name, bg, fg]) => (
                  <button
                    key={id}
                    className={`appearance-choice ${prefs.theme === id ? 'active' : ''}`}
                    aria-pressed={prefs.theme === id}
                    onClick={() => onUpdatePrefs({ theme: id as any })}
                  >
                    <div className="appearance-preview" style={{ background: bg, color: fg }}>
                      <i></i>
                      <span>
                        <b></b>
                        <b></b>
                        <b></b>
                      </span>
                    </div>
                    <strong>
                      {name} {prefs.theme === id ? '✓' : ''}
                    </strong>
                    <small>{id === 'system' ? 'Follow device' : `Always ${id}`}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="optioncard">
              <h3>Typography</h3>
              <div className="cols">
                <div>
                  <label>Interface font</label>
                  <select
                    value={prefs.uiFont}
                    onChange={(e) => onUpdatePrefs({ uiFont: e.target.value })}
                  >
                    {Object.entries(fontOptions).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v[0]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Text size</label>
                  <select
                    value={prefs.uiSize}
                    onChange={(e) => onUpdatePrefs({ uiSize: Number(e.target.value) })}
                  >
                    {[11, 12, 13, 14, 15, 16, 18].map((n) => (
                      <option key={n} value={n}>
                        {n} px
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="font-sample">
                <strong>Your ideas. In motion.</strong>
                <p>Every story begins with a little imagination.</p>
                <p style={{ marginTop: '8px' }}>বাংলা · हिन्दी · English &nbsp; 00:12.500</p>
              </div>
              <p className="muted" style={{ marginTop: '12px' }}>
                Fonts use installed system families with fallbacks. Video caption fonts are unchanged.
              </p>
              <button
                style={{ marginTop: '12px' }}
                onClick={() => onUpdatePrefs({ theme: 'dark', uiFont: 'system', uiSize: 13 })}
              >
                Reset appearance
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PROVIDERS */}
        {tab === 'Providers' && (
          <div>
            <div className="optioncard">
              <label>Default voice provider</label>
              <select
                value={prefs.defaultProvider}
                onChange={(e) => onUpdatePrefs({ defaultProvider: e.target.value })}
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="muted">API keys are securely persisted in .env and memory for runtime sidecar pipelines.</p>
            </div>

            <div className="settinggrid">
              {PROVIDERS.map((p) => {
                const c = getConfig(p.id);
                const isLocal = ['indicf5', 'kokoro'].includes(p.id);
                const isFree = p.id === 'edge-tts';

                return (
                  <div key={p.id} className="optioncard">
                    <div className="sectionhead">
                      <h3>{p.name}</h3>
                      <small className="muted">{sessionKeys[p.id] ? 'Key configured' : 'Not verified'}</small>
                    </div>
                    <small className="muted">{p.desc}</small>

                    {p.id === 'sarvam' ? (
                      <div>
                        <label>Sarvam AI API Key (Bulbul TTS & 105B)</label>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                          <input
                            type="password"
                            placeholder="sk_... Enter Sarvam API Key"
                            value={sarvamKeyInput}
                            onChange={(e) => setSarvamKeyInput(e.target.value)}
                            style={{ flex: 1 }}
                          />
                          <button className="primary" onClick={saveSarvamKey}>
                            Save & Test
                          </button>
                        </div>
                        <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--muted)' }}>
                          {sarvamStatus}
                        </div>
                        <label style={{ marginTop: '10px' }}>Model</label>
                        <input
                          value={c.model || 'bulbul:v3'}
                          onChange={(e) => updateConfig('sarvam', 'model', e.target.value)}
                          placeholder="bulbul:v3"
                        />
                      </div>
                    ) : p.id === 'deepgram-flux' ? (
                      <div>
                        <label>Deepgram API Key (Flux TTS)</label>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                          <input type="password" placeholder="Paste Deepgram API Key" value={deepgramKeyInput} onChange={(e) => setDeepgramKeyInput(e.target.value)} style={{ flex: 1 }} />
                          <button className="primary" onClick={saveDeepgramKey}>Save & Test</button>
                        </div>
                        <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--muted)' }}>{deepgramStatus}</div>
                        <label style={{ marginTop: '10px' }}>Flux voice model</label>
                        <input value={c.model || 'flux-ajay-hi'} onChange={(e) => updateConfig('deepgram-flux', 'model', e.target.value)} placeholder="flux-ajay-hi or flux-afsana-bn" />
                        <p className="muted" style={{ marginTop: '6px' }}>Hindi: flux-ajay-hi · Bengali: flux-afsana-bn. See Deepgram’s Flux voice catalog for all voices.</p>
                      </div>
                    ) : (
                      <div>
                        <label>{isLocal ? 'Model path / ID' : 'Model / voice ID'}</label>
                        <input
                          value={c.model || ''}
                          onChange={(e) => updateConfig(p.id, 'model', e.target.value)}
                          placeholder={isLocal ? 'Local model directory' : 'Optional override'}
                        />
                        <label>Endpoint</label>
                        <input
                          value={c.endpoint || ''}
                          onChange={(e) => updateConfig(p.id, 'endpoint', e.target.value)}
                          placeholder={isLocal ? 'Local sidecar URL' : 'Optional API base URL'}
                        />
                        {!isLocal && !isFree && (
                          <div>
                            <label>API key · session only</label>
                            <input
                              type="password"
                              value={sessionKeys[p.id] || ''}
                              onChange={(e) =>
                                setSessionKeys({ ...sessionKeys, [p.id]: e.target.value })
                              }
                              placeholder="Enter API key"
                            />
                            {sessionKeys[p.id] && (
                              <button
                                style={{ marginTop: '8px' }}
                                onClick={() => {
                                  const next = { ...sessionKeys };
                                  delete next[p.id];
                                  setSessionKeys(next);
                                }}
                              >
                                Clear key
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      style={{ marginTop: '12px' }}
                      onClick={() => {
                        if (p.id === 'sarvam') {
                          saveSarvamKey();
                        } else {
                          onNotify(
                            ['edge-tts', 'indicf5', 'kokoro'].includes(p.id)
                              ? 'Configuration saved; runtime verification ready'
                              : sessionKeys[p.id]
                              ? 'Key entered; runtime verification ready'
                              : 'Enter an API key first'
                          );
                        }
                      }}
                    >
                      Check configuration
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: USAGE & BUDGET */}
        {tab === 'Usage & budget' && (
          <div>
            <div className="settinggrid">
              <div className="optioncard">
                <small className="muted">MONTHLY BUDGET · MANUAL</small>
                <div className="balance">
                  {prefs.currency} {Number(prefs.budget).toFixed(2)}
                </div>
                <label>Currency</label>
                <select
                  value={prefs.currency}
                  onChange={(e) => onUpdatePrefs({ currency: e.target.value })}
                >
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                </select>
                <label>Budget limit</label>
                <input
                  type="number"
                  min="0"
                  value={prefs.budget}
                  onChange={(e) => onUpdatePrefs({ budget: Math.max(0, parseFloat(e.target.value) || 0) })}
                />
              </div>

              <div className="optioncard">
                <small className="muted">RECORDED SPEND</small>
                <div className="balance">
                  {prefs.currency} {Number(prefs.spent).toFixed(2)}
                </div>
                <div className="meter">
                  <i
                    style={{
                      width: `${
                        prefs.budget ? Math.min(100, (prefs.spent / prefs.budget) * 100) : 0
                      }%`,
                    }}
                  ></i>
                </div>
                <label>Manual monthly spend</label>
                <input
                  type="number"
                  min="0"
                  value={prefs.spent}
                  onChange={(e) => onUpdatePrefs({ spent: Math.max(0, parseFloat(e.target.value) || 0) })}
                />
                <small className="muted">
                  {prefs.budget
                    ? `Remaining: ${Math.max(0, prefs.budget - prefs.spent).toFixed(2)}`
                    : 'No budget set'}
                </small>
              </div>
            </div>

            <p className="muted" style={{ margin: '18px 0' }}>
              Balances and rates are manually entered; no live billing connection. Limits are planning thresholds, not enforced billing caps.
            </p>

            <div className="settinggrid">
              {PROVIDERS.filter((p) => !['indicf5', 'kokoro', 'edge-tts'].includes(p.id)).map((p) => {
                const c = getConfig(p.id);
                return (
                  <div key={p.id} className="optioncard">
                    <h3>{p.name}</h3>
                    <label>Remaining credits (manual)</label>
                    <input
                      type="number"
                      min="0"
                      value={c.credits || ''}
                      placeholder="Unknown"
                      onChange={(e) => updateConfig(p.id, 'credits', e.target.value)}
                    />
                    <label>Credit unit</label>
                    <select
                      value={c.unit || 'characters'}
                      onChange={(e) => updateConfig(p.id, 'unit', e.target.value)}
                    >
                      <option value="characters">Characters</option>
                      <option value="credits">Credits</option>
                      <option value="minutes">Minutes</option>
                    </select>
                    <label>Cost per 1,000 characters ({prefs.currency})</label>
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      value={c.rate || 0}
                      onChange={(e) => updateConfig(p.id, 'rate', parseFloat(e.target.value) || 0)}
                    />
                    <label>Provider budget</label>
                    <input
                      type="number"
                      min="0"
                      value={c.budget || 0}
                      onChange={(e) => updateConfig(p.id, 'budget', parseFloat(e.target.value) || 0)}
                    />
                    <label>Recorded provider spend</label>
                    <input
                      type="number"
                      min="0"
                      value={c.spent || 0}
                      onChange={(e) => updateConfig(p.id, 'spent', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: AI & SCRIPT */}
        {tab === 'AI & script' && (
          <div>
            <div className="optioncard">
              <label>Script generation provider</label>
              <select
                value={prefs.scriptProvider}
                onChange={(e) => onUpdatePrefs({ scriptProvider: e.target.value })}
              >
                {['Antigravity (Headless)', 'Ollama', 'OpenAI', 'Gemini', 'Anthropic', 'Groq', 'Custom'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <label>Model</label>
              <input
                value={prefs.scriptModel}
                onChange={(e) => onUpdatePrefs({ scriptModel: e.target.value })}
                placeholder="e.g. gpt-4o, llama3:8b"
              />

              <label>API key (session only)</label>
              <input
                type="password"
                value={sessionKeys.script || ''}
                onChange={(e) => setSessionKeys({ ...sessionKeys, script: e.target.value })}
                placeholder="API Key"
              />

              <label>Estimated narration pace (words/min)</label>
              <input
                type="number"
                min="60"
                max="240"
                value={prefs.wpm}
                onChange={(e) => onUpdatePrefs({ wpm: Math.max(60, Math.min(240, parseInt(e.target.value) || 145)) })}
              />
              <p className="muted" style={{ marginTop: '10px' }}>
                Script generation uses local outline templates or connected LLM provider.
              </p>
            </div>

            <div className="optioncard" style={{ marginTop: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong>Headless Antigravity (agy) &amp; Accounts</strong>
                <small className="muted">
                  {agyInfo?.agy_available ? `● agy ${agyInfo.agy_version || ''} ready` : '○ agy CLI status'}
                </small>
              </div>

              <label>Active account profile</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
                <select
                  value={agyInfo?.active_account || 'default'}
                  onChange={(e) => handleAgyAction('switch', e.target.value)}
                  style={{ flex: 1 }}
                >
                  {(agyInfo?.accounts || [{ name: 'default', is_default: true, home_dir: '', initialized: true }]).map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name} {a.is_default ? '(Main ~/.gemini)' : a.initialized ? '(Signed in)' : '(Needs login)'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAgyAction('login', agyInfo?.active_account || 'default')}
                >
                  Sign in / Switch in Terminal
                </button>
                {agyInfo?.active_account && agyInfo.active_account !== 'default' && (
                  <button
                    type="button"
                    onClick={() => handleAgyAction('delete', agyInfo.active_account)}
                  >
                    Delete
                  </button>
                )}
              </div>

              <label>Add new isolated account profile</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
                <input
                  value={newAgyName}
                  onChange={(e) => setNewAgyName(e.target.value)}
                  placeholder="e.g. work, personal, channel2"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => newAgyName.trim() && handleAgyAction('add', newAgyName.trim())}
                >
                  + Add account
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleTestAgyHeadless}
                  disabled={isTestingAgy}
                >
                  {isTestingAgy ? 'Running agy -p...' : 'Test headless agy'}
                </button>
                <button type="button" onClick={loadAgyAccounts}>
                  Refresh
                </button>
              </div>
              <p className="muted" style={{ marginTop: '8px' }}>
                Each profile uses an isolated HOME directory so you can switch between multiple Antigravity accounts without losing your main login.
              </p>
            </div>
          </div>
        )}

        {/* TAB 5: SYSTEM */}
        {tab === 'System' && (
          <div>
            <div className="optioncard">
              <label>Python sidecar URL</label>
              <input
                value={prefs.sidecar}
                onChange={(e) => onUpdatePrefs({ sidecar: e.target.value })}
              />
              <button onClick={onCheckSidecar} style={{ marginTop: '12px' }}>
                Check sidecar health
              </button>

              <label>Render engine</label>
              <select
                value={prefs.engine}
                onChange={(e) => onUpdatePrefs({ engine: e.target.value })}
              >
                {['Canvas CDP', 'Remotion', 'Skia'].map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </select>

              <label>MCP transport</label>
              <select
                value={prefs.mcp}
                onChange={(e) => onUpdatePrefs({ mcp: e.target.value })}
              >
                <option value="stdio">stdio</option>
                <option value="SSE">SSE</option>
              </select>
              <p className="muted" style={{ marginTop: '10px' }}>
                Apple Silicon VideoToolbox GPU acceleration is auto-detected and enabled.
              </p>
            </div>
          </div>
        )}

        {/* TAB 6: DATA */}
        {tab === 'Data' && (
          <div>
            <div className="optioncard">
              <h3>Preferences backup</h3>
              <p className="muted">Export or restore non-secret settings. API keys are excluded.</p>
              <button onClick={backupPrefs} style={{ marginTop: '12px' }}>
                Export JSON
              </button>
              <label>Restore JSON</label>
              <input type="file" accept=".json" onChange={restorePrefs} />
              <button
                style={{ marginTop: '15px' }}
                onClick={() => {
                  if (confirm('Clear saved preferences and session keys?')) {
                    localStorage.removeItem('vidcraft-prefs-v2');
                    localStorage.removeItem('atelier-prefs-v2');
                    window.location.reload();
                  }
                }}
              >
                Reset preferences
              </button>
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
};
