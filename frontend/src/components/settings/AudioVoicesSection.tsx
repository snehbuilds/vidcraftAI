import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, RefreshCw, Search } from 'lucide-react';
import { PROVIDERS } from '../../constants';
import { Badge, BadgeVariant } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Input';
import { Label } from '../ui/Label';
import { Progress } from '../ui/Progress';
import { Separator } from '../ui/Separator';
import { KeyCheckState, SettingsSectionProps } from './types';

interface AudioVoicesSectionProps extends SettingsSectionProps {
  sidecarBase: string;
  sarvamState: KeyCheckState;
  setSarvamState: (s: KeyCheckState) => void;
  deepgramState: KeyCheckState;
  setDeepgramState: (s: KeyCheckState) => void;
  onRefreshKeys: () => void;
  sessionKeys: Record<string, string>;
  setSessionKeys: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export const AudioVoicesSection: React.FC<AudioVoicesSectionProps> = ({
  prefs,
  onUpdatePrefs,
  onNotify,
  sidecarBase,
  sarvamState,
  setSarvamState,
  deepgramState,
  setDeepgramState,
  onRefreshKeys,
  sessionKeys,
  setSessionKeys,
}) => {
  const [selectedId, setSelectedId] = useState<string>(prefs.defaultProvider || PROVIDERS[0].id);
  const [filterQuery, setFilterQuery] = useState('');
  const [sarvamKeyInput, setSarvamKeyInput] = useState('');
  const [deepgramKeyInput, setDeepgramKeyInput] = useState('');
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  const toggleReveal = (id: string) =>
    setRevealedKeys((prev) => ({ ...prev, [id]: !prev[id] }));

  const getConfig = (id: string) =>
    prefs.configs[id] || {
      endpoint: '',
      model: '',
      credits: '',
      unit: 'characters',
      rate: 0,
      budget: 0,
      spent: 0,
    };

  const updateConfig = (id: string, key: string, value: any) => {
    const current = getConfig(id);
    onUpdatePrefs({
      configs: {
        ...prefs.configs,
        [id]: { ...current, [key]: value },
      },
    });
  };

  const saveSarvamKey = async () => {
    const key = sarvamKeyInput.trim();
    if (!key || key === 'CONFIGURED' || key.includes('...')) {
      onNotify('Please enter your full Sarvam API key (sk_...)');
      return;
    }
    onNotify('Saving Sarvam key to Python sidecar...');
    try {
      const res = await fetch(`${sidecarBase}/settings/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sarvam: key }),
      });
      if (res.ok) {
        onNotify('Sarvam API key saved successfully');
        setSarvamState('active');
        setSarvamKeyInput('');
      } else {
        onNotify('Failed to save Sarvam key');
      }
    } catch {
      onNotify('Sidecar error while saving key');
    }
  };

  const saveDeepgramKey = async () => {
    const key = deepgramKeyInput.trim();
    if (!key || key.includes('...')) {
      onNotify('Please enter your full Deepgram API key');
      return;
    }
    try {
      const res = await fetch(`${sidecarBase}/settings/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'deepgram', api_key: key }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== 'success') throw new Error(data.message || 'Could not save key');
      setDeepgramKeyInput('');
      setDeepgramState('active');
      onNotify('Deepgram API key saved successfully');
    } catch (e: any) {
      onNotify(`Deepgram key save failed: ${e.message}`);
    }
  };

  const getProviderStatus = (id: string): { label: string; variant: BadgeVariant; dot: string } => {
    if (id === 'sarvam') {
      if (sarvamState === 'active') return { label: 'Active', variant: 'success', dot: 'bg-emerald-500' };
      if (sarvamState === 'unreachable') return { label: 'Offline', variant: 'warning', dot: 'bg-amber-500' };
      if (sarvamState === 'checking') return { label: 'Checking', variant: 'outline', dot: 'bg-muted' };
      return { label: 'Unconfigured', variant: 'outline', dot: 'bg-muted/50' };
    }
    if (id === 'deepgram-flux') {
      if (deepgramState === 'active') return { label: 'Active', variant: 'success', dot: 'bg-emerald-500' };
      if (deepgramState === 'unreachable') return { label: 'Offline', variant: 'warning', dot: 'bg-amber-500' };
      if (deepgramState === 'checking') return { label: 'Checking', variant: 'outline', dot: 'bg-muted' };
      return { label: 'Unconfigured', variant: 'outline', dot: 'bg-muted/50' };
    }
    if (id === 'edge-tts') return { label: 'Built-in', variant: 'accent', dot: 'bg-accent' };
    if (['indicf5', 'kokoro'].includes(id)) return { label: 'Local', variant: 'default', dot: 'bg-sky-400' };
    if (sessionKeys[id]) return { label: 'Session Key', variant: 'success', dot: 'bg-emerald-500' };
    return { label: 'Unconfigured', variant: 'outline', dot: 'bg-muted/50' };
  };

  const filteredProviders = PROVIDERS.filter(
    (p) =>
      p.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
      p.desc.toLowerCase().includes(filterQuery.toLowerCase()),
  );

  const activeProvider = PROVIDERS.find((p) => p.id === selectedId) || PROVIDERS[0];
  const c = getConfig(activeProvider.id);
  const isLocal = ['indicf5', 'kokoro'].includes(activeProvider.id);
  const isFree = activeProvider.id === 'edge-tts';
  const isDefault = prefs.defaultProvider === activeProvider.id;
  const activeStatus = getProviderStatus(activeProvider.id);

  const budgetPct = prefs.budget > 0 ? Math.min(100, (prefs.spent / prefs.budget) * 100) : 0;
  const remaining = Math.max(0, prefs.budget - prefs.spent);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Budget & Quota KPI Bar */}
      <div className="rounded-lg border border-line bg-panel overflow-hidden">
        <div className="px-5 py-3 border-b border-line bg-field/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
              Monthly Voice Budget &amp; Spend Ledger
            </h2>
            <p className="text-[11px] text-muted">
              Manual planning thresholds across all TTS providers (no live billing connection).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              className="w-24 h-8"
              value={prefs.currency}
              onChange={(e) => onUpdatePrefs({ currency: e.target.value })}
            >
              <option value="USD">USD</option>
              <option value="INR">INR</option>
            </Select>
            <Button variant="outline" size="sm" onClick={onRefreshKeys}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Key Status
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line">
          <div className="p-4 flex flex-col gap-1.5">
            <Label htmlFor="ledger-budget">Monthly Cap ({prefs.currency})</Label>
            <Input
              id="ledger-budget"
              type="number"
              min="0"
              className="font-mono tabular-nums"
              value={prefs.budget}
              onChange={(e) =>
                onUpdatePrefs({ budget: Math.max(0, parseFloat(e.target.value) || 0) })
              }
            />
          </div>
          <div className="p-4 flex flex-col gap-1.5">
            <Label htmlFor="ledger-spent">Recorded Spend ({prefs.currency})</Label>
            <Input
              id="ledger-spent"
              type="number"
              min="0"
              className="font-mono tabular-nums"
              value={prefs.spent}
              onChange={(e) =>
                onUpdatePrefs({ spent: Math.max(0, parseFloat(e.target.value) || 0) })
              }
            />
          </div>
          <div className="p-4 flex flex-col justify-center">
            <span className="text-[11px] font-medium text-muted">Remaining Balance</span>
            <span className="text-xl font-bold font-mono tabular-nums text-text mt-1">
              {prefs.budget ? `${prefs.currency} ${remaining.toFixed(2)}` : 'Uncapped'}
            </span>
          </div>
          <div className="p-4 flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-muted">Utilization</span>
              <span className="font-mono tabular-nums font-semibold text-text">
                {prefs.budget ? `${Math.round(budgetPct)}%` : '0%'}
              </span>
            </div>
            <Progress
              value={budgetPct}
              indicatorClassName={
                budgetPct >= 100 ? 'bg-red-500' : budgetPct >= 80 ? 'bg-amber-500' : 'bg-accent'
              }
            />
          </div>
        </div>
      </div>

      {/* Master-Detail Provider Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-line bg-panel overflow-hidden min-h-[480px]">
        {/* Left Master Directory (5 cols) */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-line flex flex-col bg-field/20">
          <div className="p-3 border-b border-line flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search providers..."
                className="pl-8 h-8"
              />
            </div>
          </div>

          <div className="overflow-auto flex-1 divide-y divide-line">
            {filteredProviders.map((p) => {
              const selected = p.id === activeProvider.id;
              const isDef = prefs.defaultProvider === p.id;
              const st = getProviderStatus(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors border-0 rounded-none ${
                    selected
                      ? 'bg-selected border-l-2 border-l-accent'
                      : 'bg-transparent hover:bg-hover/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-text truncate">{p.name}</span>
                      {isDef && <Badge variant="accent">Default</Badge>}
                    </div>
                    <div className="text-[11px] text-muted truncate mt-0.5">{p.desc}</div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-none">
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                    <span className="text-[11px] text-muted">{st.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail Inspector (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            {/* Inspector Header */}
            <div className="px-6 py-4 border-b border-line bg-field/40 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-sm font-semibold text-text">{activeProvider.name}</h3>
                  <Badge variant={activeStatus.variant}>{activeStatus.label}</Badge>
                </div>
                <p className="text-[11px] text-muted mt-0.5">{activeProvider.desc}</p>
              </div>
              <div className="flex items-center gap-2">
                {isDefault ? (
                  <Badge variant="accent" className="px-2.5 py-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Default Provider
                  </Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onUpdatePrefs({ defaultProvider: activeProvider.id })}
                  >
                    Set as Default
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (activeProvider.id === 'sarvam') {
                      if (sarvamKeyInput.trim()) saveSarvamKey();
                      else onRefreshKeys();
                    } else if (activeProvider.id === 'deepgram-flux') {
                      if (deepgramKeyInput.trim()) saveDeepgramKey();
                      else onRefreshKeys();
                    } else {
                      onNotify(
                        isLocal || isFree
                          ? 'Configuration saved; runtime verification ready'
                          : sessionKeys[activeProvider.id]
                            ? 'Session key entered; runtime verification ready'
                            : 'Enter an API key first',
                      );
                    }
                  }}
                >
                  Verify Configuration
                </Button>
              </div>
            </div>

            {/* Inspector Body */}
            <div className="p-6 flex flex-col gap-6">
              {/* Credentials & Runtime Section */}
              <div className="flex flex-col gap-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Credentials &amp; Model Configuration
                </div>

                {activeProvider.id === 'sarvam' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <Label>Sarvam AI API Key (persisted in sidecar .env)</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            type={revealedKeys.sarvam ? 'text' : 'password'}
                            placeholder="sk_... Enter Sarvam API Key"
                            value={sarvamKeyInput}
                            onChange={(e) => setSarvamKeyInput(e.target.value)}
                            className="pr-8 font-mono"
                          />
                          <button
                            type="button"
                            aria-label={revealedKeys.sarvam ? 'Hide key' : 'Show key'}
                            onClick={() => toggleReveal('sarvam')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-transparent text-muted hover:text-text border-0"
                          >
                            {revealedKeys.sarvam ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <Button variant="secondary" onClick={saveSarvamKey}>
                          Save Key
                        </Button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label>Model</Label>
                      <Input
                        value={c.model || 'bulbul:v3'}
                        onChange={(e) => updateConfig('sarvam', 'model', e.target.value)}
                        placeholder="bulbul:v3"
                      />
                    </div>
                  </div>
                ) : activeProvider.id === 'deepgram-flux' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <Label>Deepgram API Key (persisted in sidecar .env)</Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            type={revealedKeys['deepgram-flux'] ? 'text' : 'password'}
                            placeholder="Paste Deepgram API Key"
                            value={deepgramKeyInput}
                            onChange={(e) => setDeepgramKeyInput(e.target.value)}
                            className="pr-8 font-mono"
                          />
                          <button
                            type="button"
                            aria-label={revealedKeys['deepgram-flux'] ? 'Hide key' : 'Show key'}
                            onClick={() => toggleReveal('deepgram-flux')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-transparent text-muted hover:text-text border-0"
                          >
                            {revealedKeys['deepgram-flux'] ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <Button variant="secondary" onClick={saveDeepgramKey}>
                          Save Key
                        </Button>
                      </div>
                    </div>
                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <Label>Flux Voice Model (Hindi: flux-ajay-hi · Bengali: flux-afsana-bn)</Label>
                      <Input
                        value={c.model || 'flux-ajay-hi'}
                        onChange={(e) => updateConfig('deepgram-flux', 'model', e.target.value)}
                        placeholder="flux-ajay-hi or flux-afsana-bn"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <Label>{isLocal ? 'Model Path / ID' : 'Model / Voice ID'}</Label>
                      <Input
                        value={c.model || ''}
                        onChange={(e) => updateConfig(activeProvider.id, 'model', e.target.value)}
                        placeholder={isLocal ? 'Local model directory' : 'Optional override'}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label>Endpoint URL</Label>
                      <Input
                        value={c.endpoint || ''}
                        onChange={(e) => updateConfig(activeProvider.id, 'endpoint', e.target.value)}
                        placeholder={isLocal ? 'Local sidecar URL' : 'Optional API base URL'}
                      />
                    </div>
                    {!isLocal && !isFree && (
                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <Label>API Key (session only)</Label>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Input
                              type={revealedKeys[activeProvider.id] ? 'text' : 'password'}
                              value={sessionKeys[activeProvider.id] || ''}
                              onChange={(e) =>
                                setSessionKeys({
                                  ...sessionKeys,
                                  [activeProvider.id]: e.target.value,
                                })
                              }
                              placeholder="Enter API key"
                              className="pr-8 font-mono"
                            />
                            <button
                              type="button"
                              aria-label={
                                revealedKeys[activeProvider.id] ? 'Hide key' : 'Show key'
                              }
                              onClick={() => toggleReveal(activeProvider.id)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-transparent text-muted hover:text-text border-0"
                            >
                              {revealedKeys[activeProvider.id] ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {sessionKeys[activeProvider.id] && (
                            <Button
                              variant="ghost"
                              onClick={() => {
                                const next = { ...sessionKeys };
                                delete next[activeProvider.id];
                                setSessionKeys(next);
                              }}
                            >
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!isLocal && !isFree && (
                <>
                  <Separator />
                  <div className="flex flex-col gap-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Provider Quota &amp; Unit Cost
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <Label>Remaining Credits</Label>
                        <Input
                          type="number"
                          min="0"
                          className="font-mono tabular-nums"
                          value={c.credits || ''}
                          placeholder="Unknown"
                          onChange={(e) =>
                            updateConfig(activeProvider.id, 'credits', e.target.value)
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Credit Unit</Label>
                        <Select
                          value={c.unit || 'characters'}
                          onChange={(e) => updateConfig(activeProvider.id, 'unit', e.target.value)}
                        >
                          <option value="characters">Characters</option>
                          <option value="credits">Credits</option>
                          <option value="minutes">Minutes</option>
                        </Select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Rate / 1k chars ({prefs.currency})</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.001"
                          className="font-mono tabular-nums"
                          value={c.rate || 0}
                          onChange={(e) =>
                            updateConfig(
                              activeProvider.id,
                              'rate',
                              parseFloat(e.target.value) || 0,
                            )
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Provider Cap ({prefs.currency})</Label>
                        <Input
                          type="number"
                          min="0"
                          className="font-mono tabular-nums"
                          value={c.budget || 0}
                          onChange={(e) =>
                            updateConfig(
                              activeProvider.id,
                              'budget',
                              parseFloat(e.target.value) || 0,
                            )
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Recorded Spend ({prefs.currency})</Label>
                        <Input
                          type="number"
                          min="0"
                          className="font-mono tabular-nums"
                          value={c.spent || 0}
                          onChange={(e) =>
                            updateConfig(
                              activeProvider.id,
                              'spent',
                              parseFloat(e.target.value) || 0,
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
