import React, { useState } from 'react';
import { Eye, EyeOff, Plus, RefreshCw, Sparkles, Terminal, Trash2 } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Input';
import { Label } from '../ui/Label';
import { AgyInfo, SettingsSectionProps } from './types';

interface AiScriptSectionProps extends SettingsSectionProps {
  sidecarBase: string;
  agyInfo: AgyInfo | null;
  onRefreshAgy: () => void;
  onAgyAction: (action: 'add' | 'switch' | 'delete' | 'login', name: string) => Promise<void>;
  sessionKeys: Record<string, string>;
  setSessionKeys: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export const AiScriptSection: React.FC<AiScriptSectionProps> = ({
  prefs,
  onUpdatePrefs,
  onNotify,
  sidecarBase,
  agyInfo,
  onRefreshAgy,
  onAgyAction,
  sessionKeys,
  setSessionKeys,
}) => {
  const [newAgyName, setNewAgyName] = useState('');
  const [isTestingAgy, setIsTestingAgy] = useState(false);
  const [showScriptKey, setShowScriptKey] = useState(false);

  const handleTestAgyHeadless = async () => {
    setIsTestingAgy(true);
    onNotify(`Testing headless agy (${agyInfo?.active_account || 'default'})...`);
    try {
      const res = await fetch(`${sidecarBase}/ai/agy/run`, {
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
      onNotify(`Headless agy (${data.account}): ${String(data.response).slice(0, 80)}`);
    } catch (e: any) {
      onNotify(`Headless agy test failed: ${e.message}`);
    } finally {
      setIsTestingAgy(false);
    }
  };

  const accounts = agyInfo?.accounts || [
    { name: 'default', is_default: true, home_dir: '', initialized: true },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 5 cols: Script Generation Policy */}
      <div className="xl:col-span-5 rounded-lg border border-line bg-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line bg-field/40">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
            Script Generation Policy
          </h2>
          <p className="text-[11px] text-muted mt-0.5">
            Default LLM provider, model override, and narration timing pace.
          </p>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="script-provider">Script Provider</Label>
            <Select
              id="script-provider"
              value={prefs.scriptProvider}
              onChange={(e) => onUpdatePrefs({ scriptProvider: e.target.value })}
            >
              {[
                'Antigravity (Headless)',
                'Ollama',
                'OpenAI',
                'Gemini',
                'Anthropic',
                'Groq',
                'Custom',
              ].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="script-model">Model Identifier</Label>
            <Input
              id="script-model"
              value={prefs.scriptModel}
              onChange={(e) => onUpdatePrefs({ scriptModel: e.target.value })}
              placeholder="e.g. gpt-4o, llama3:8b"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="script-api-key">API Key (session only)</Label>
            <div className="relative">
              <Input
                id="script-api-key"
                type={showScriptKey ? 'text' : 'password'}
                value={sessionKeys.script || ''}
                onChange={(e) => setSessionKeys({ ...sessionKeys, script: e.target.value })}
                placeholder="API Key"
                className="pr-8 font-mono"
              />
              <button
                type="button"
                aria-label={showScriptKey ? 'Hide key' : 'Show key'}
                onClick={() => setShowScriptKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-transparent text-muted hover:text-text border-0"
              >
                {showScriptKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="script-wpm">Narration Pace (Words / Min)</Label>
            <Input
              id="script-wpm"
              type="number"
              min="60"
              max="240"
              className="font-mono tabular-nums"
              value={prefs.wpm}
              onChange={(e) =>
                onUpdatePrefs({
                  wpm: Math.max(60, Math.min(240, parseInt(e.target.value, 10) || 145)),
                })
              }
            />
            <span className="text-[11px] text-muted">
              Used to estimate scene durations from generated script length (60–240 WPM).
            </span>
          </div>
        </div>
      </div>

      {/* Right 7 cols: Antigravity Account Directory Table */}
      <div className="xl:col-span-7 rounded-lg border border-line bg-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line bg-field/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                Antigravity (agy) Account Directory
              </h2>
              <Badge variant={agyInfo?.agy_available ? 'success' : 'outline'}>
                {agyInfo?.agy_available ? `agy ${agyInfo.agy_version || ''} ready` : 'CLI status'}
              </Badge>
            </div>
            <p className="text-[11px] text-muted mt-0.5">
              Isolated HOME profiles for switching headless Antigravity accounts without overwriting your main session.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={handleTestAgyHeadless} disabled={isTestingAgy}>
              <Sparkles className="w-3.5 h-3.5" />
              {isTestingAgy ? 'Running...' : 'Test Headless'}
            </Button>
            <Button variant="outline" size="sm" onClick={onRefreshAgy}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-field/30 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-2.5 px-5">Profile</th>
                <th className="py-2.5 px-4">Environment Scope</th>
                <th className="py-2.5 px-4">Auth State</th>
                <th className="py-2.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {accounts.map((a) => {
                const isActive = (agyInfo?.active_account || 'default') === a.name;
                return (
                  <tr key={a.name} className={isActive ? 'bg-selected/40' : 'hover:bg-hover/30'}>
                    <td className="py-3 px-5 font-semibold text-text">
                      <div className="flex items-center gap-2">
                        <span>{a.name}</span>
                        {isActive && <Badge variant="accent">Active</Badge>}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted">
                      {a.is_default ? '~/.gemini (Main)' : a.home_dir || `Isolated (${a.name})`}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={a.is_default || a.initialized ? 'success' : 'warning'}>
                        {a.is_default || a.initialized ? 'Authenticated' : 'Needs Login'}
                      </Badge>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onAgyAction('switch', a.name)}
                          >
                            Activate
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onAgyAction('login', a.name)}
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          Login
                        </Button>
                        {!a.is_default && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => onAgyAction('delete', a.name)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-line bg-field/40 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-muted">Create a new isolated profile directory</span>
          <div className="flex gap-2 w-full sm:w-[300px]">
            <Input
              value={newAgyName}
              onChange={(e) => setNewAgyName(e.target.value)}
              placeholder="Profile name (e.g. work, channel2)"
              className="flex-1"
            />
            <Button
              variant="secondary"
              onClick={async () => {
                if (!newAgyName.trim()) return;
                await onAgyAction('add', newAgyName.trim());
                setNewAgyName('');
              }}
              disabled={!newAgyName.trim()}
            >
              <Plus className="w-3.5 h-3.5" />
              Create
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
