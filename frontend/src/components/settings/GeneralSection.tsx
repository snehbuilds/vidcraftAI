import React, { useRef, useState } from 'react';
import { Download, Monitor, Moon, RotateCcw, ShieldAlert, Sun, Upload } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input, Select } from '../ui/Input';
import { Label } from '../ui/Label';
import { Separator } from '../ui/Separator';
import { SettingsSectionProps } from './types';

export const FONT_OPTIONS: Record<string, [string, string]> = {
  system: ['System / macOS', '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'],
  geist: ['Geist', 'Geist,-apple-system,BlinkMacSystemFont,sans-serif'],
  inter: ['Inter', 'Inter,-apple-system,BlinkMacSystemFont,sans-serif'],
  arial: ['Arial', 'Arial,sans-serif'],
  rounded: ['Avenir Next', '"Avenir Next",Arial,sans-serif'],
  mono: ['JetBrains Mono', '"JetBrains Mono",Menlo,monospace'],
  serif: ['Georgia', 'Georgia,serif'],
};

export const GeneralSection: React.FC<SettingsSectionProps> = ({
  prefs,
  onUpdatePrefs,
  onNotify,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const backupPrefs = () => {
    const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vidcraft-preferences.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Preferences exported');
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
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Appearance & Typography */}
      <div className="xl:col-span-7 rounded-lg border border-line bg-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line bg-field/40 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
              Workspace Appearance &amp; Typography
            </h2>
            <p className="text-[11px] text-muted mt-0.5">
              Surface contrast, UI typeface, and base scale. Video caption styles are unaffected.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onUpdatePrefs({ theme: 'dark', uiFont: 'system', uiSize: 13 })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </Button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Theme */}
          <div className="flex flex-col gap-2">
            <Label>Color Theme</Label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'light', label: 'Light', desc: 'Daylight contrast', icon: Sun },
                  { id: 'dark', label: 'Dark', desc: 'Studio low-glare', icon: Moon },
                  { id: 'system', label: 'System', desc: 'Follow OS setting', icon: Monitor },
                ] as const
              ).map(({ id, label, desc, icon: Icon }) => {
                const active = prefs.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePrefs({ theme: id })}
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-accent bg-selected text-text'
                        : 'border-line bg-field/60 text-muted hover:bg-hover hover:text-text'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mt-0.5 flex-none ${active ? 'text-accent' : 'text-muted'}`} />
                    <div>
                      <div className="text-xs font-semibold text-text">{label}</div>
                      <div className="text-[11px] text-muted mt-0.5">{desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Font & Size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ui-font-select">Interface Typeface</Label>
              <Select
                id="ui-font-select"
                value={prefs.uiFont}
                onChange={(e) => onUpdatePrefs({ uiFont: e.target.value })}
              >
                {Object.entries(FONT_OPTIONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v[0]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ui-size-select">Base Text Size</Label>
              <Select
                id="ui-size-select"
                value={prefs.uiSize}
                onChange={(e) => onUpdatePrefs({ uiSize: Number(e.target.value) })}
              >
                {[11, 12, 13, 14, 15, 16, 18].map((n) => (
                  <option key={n} value={n}>
                    {n} px {n === 13 ? '(Default)' : ''}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Live Specimen */}
          <div className="rounded-lg border border-line bg-field p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-text">Your ideas. In motion.</div>
              <div className="text-[11px] text-muted mt-1">
                Multilingual UI specimen: বাংলা · हिन्दी · English
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums text-xs">
              <span className="text-muted">TC</span>
              <span className="px-2 py-1 rounded border border-line bg-panel text-accent">
                00:12.500
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 cols: Configuration Backup & Reset */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        <div className="rounded-lg border border-line bg-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line bg-field/40">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
              Configuration Backup
            </h2>
            <p className="text-[11px] text-muted mt-0.5">
              Export or restore workspace JSON. API keys are never exported.
            </p>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-text">Export Preferences</div>
                <div className="text-[11px] text-muted">Download current settings as JSON.</div>
              </div>
              <Button variant="outline" size="sm" onClick={backupPrefs}>
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </Button>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-text">Import Preferences</div>
                <div className="text-[11px] text-muted">Restore from a previously exported file.</div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={restorePrefs}
                className="hidden"
              />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-red-500/30 bg-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-red-500/20 bg-red-500/5 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-500 dark:text-red-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-red-500 dark:text-red-400">
              Reset Workspace
            </h2>
          </div>
          <div className="p-5 flex items-center justify-between gap-4">
            <p className="text-[11px] text-muted leading-relaxed">
              Clears all locally stored preferences and session keys, then reloads the application.
            </p>
            <div className="flex items-center gap-2 flex-none">
              {!confirmReset ? (
                <Button variant="destructive" size="sm" onClick={() => setConfirmReset(true)}>
                  Reset All
                </Button>
              ) : (
                <>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      localStorage.removeItem('vidcraft-prefs-v2');
                      localStorage.removeItem('atelier-prefs-v2');
                      window.location.reload();
                    }}
                  >
                    Confirm
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
