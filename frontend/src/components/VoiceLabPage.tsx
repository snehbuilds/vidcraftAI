import React, { useState } from 'react';
import { Project, Preferences } from '../types';
import { PROVIDERS, VOICES, PRIMARY_LANGUAGES } from '../constants';
import { Check, Settings, Sparkles, Volume2 } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Input, Textarea } from './ui/Input';
import { Label } from './ui/Label';
import { Progress } from './ui/Progress';

interface VoiceLabPageProps {
  project: Project;
  prefs: Preferences;
  onUpdateProject: (updated: Partial<Project>) => void;
  onNavigateSettings: () => void;
  onGenerateVoice: () => Promise<void>;
  isGeneratingAudio: boolean;
  onNotify: (msg: string) => void;
}

export const VoiceLabPage: React.FC<VoiceLabPageProps> = ({
  project,
  prefs,
  onUpdateProject,
  onNavigateSettings,
  onGenerateVoice,
  isGeneratingAudio,
}) => {
  const [filter, setFilter] = useState<'All' | 'Local' | 'Online' | 'API'>('All');
  const [sampleText, setSampleText] = useState(
    project.cues[0]?.text || 'Small habits can change your life.',
  );

  const id = project.provider || prefs.defaultProvider;
  const currentConfig = prefs.configs[id] || {
    rate: 0,
    budget: 0,
    spent: 0,
    model: '',
    endpoint: '',
  };
  const charactersCount = project.cues.reduce((acc, c) => acc + Array.from(c.text).length, 0);
  const estimatedCost = (charactersCount / 1000) * Number(currentConfig.rate || 0);
  const budget = Number(currentConfig.budget || 0);
  const spent = Number(currentConfig.spent || 0);
  const budgetPct = budget > 0 ? Math.min(100, Math.max(0, (spent / budget) * 100)) : 0;

  const personas =
    project.provider === 'deepgram-flux'
      ? project.lang === 'hi'
        ? ['flux-ajay-hi', 'flux-anjali-hi', 'flux-arjun-hi', 'flux-shreya-hi']
        : project.lang === 'bn'
          ? ['flux-afsana-bn', 'flux-ishrat-bn', 'flux-mamun-bn', 'flux-sumaiya-bn']
          : ['flux-rohan-en', 'flux-priya-en', 'flux-naveen-en']
      : VOICES[project.lang] || VOICES['en'];

  const filteredProviders = PROVIDERS.filter((p) => {
    if (filter === 'All') return true;
    if (filter === 'Local') return ['indicf5', 'kokoro'].includes(p.id);
    if (filter === 'Online') return p.id === 'edge-tts';
    if (filter === 'API')
      return ['sarvam', 'deepgram-flux', 'buliai', 'elevenlabs', 'openai', 'custom'].includes(
        p.id,
      );
    return true;
  });

  const activeProviderName = PROVIDERS.find((p) => p.id === id)?.name || id;

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
              <span>Studio</span>
              <span>/</span>
              <span className="text-text">Voice Lab</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Audio Synthesis Workbench
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-3 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2">
              <span>
                Engine: <strong className="text-text">{activeProviderName}</strong>
              </span>
              <span className="h-3 w-px bg-line" />
              <span>
                Voice: <strong className="text-text">{project.voice}</strong>
              </span>
              <span className="h-3 w-px bg-line" />
              <span className="font-mono tabular-nums text-text">
                {charactersCount.toLocaleString()} chars
              </span>
            </div>
            <Button variant="outline" size="md" onClick={onNavigateSettings}>
              <Settings className="w-3.5 h-3.5" />
              Manage Providers
            </Button>
          </div>
        </div>
      </header>

      {/* Main 12-Column Workbench */}
      <main className="w-full flex-1 px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Language, Engine, Persona */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            {/* Step 1: Language */}
            <div className="rounded-lg border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-line bg-field/40 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                  1. Target Language
                </h2>
                <Badge variant="outline" className="uppercase font-mono">
                  {project.lang}
                </Badge>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PRIMARY_LANGUAGES.map(([code, glyph, name, desc]) => {
                  const isSelected = project.lang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        const newVoice = (VOICES[code] || VOICES['en'])[0];
                        onUpdateProject({ lang: code, voice: newVoice });
                      }}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-accent bg-selected ring-1 ring-accent/40'
                          : 'border-line bg-field/60 hover:bg-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-lg font-bold text-accent">{glyph}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-accent" />}
                      </div>
                      <div className="text-xs font-semibold text-text">{name}</div>
                      <div className="text-[11px] text-muted truncate mt-0.5">{desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Voice Engine */}
            <div className="rounded-lg border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-line bg-field/40 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                  2. Synthesis Engine
                </h2>
                <div className="inline-flex rounded-md border border-line bg-field p-0.5 gap-0.5">
                  {(['All', 'Local', 'Online', 'API'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border-0 transition-colors ${
                        filter === f
                          ? 'bg-selected text-accent'
                          : 'bg-transparent text-muted hover:text-text'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredProviders.map((p) => {
                  const isChosen = id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() => {
                        const newVoice = (VOICES[project.lang] || VOICES['en'])[0];
                        onUpdateProject({ provider: p.id, voice: newVoice });
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-left transition-colors ${
                        isChosen
                          ? 'border-accent bg-selected ring-1 ring-accent/40'
                          : 'border-line bg-field/60 hover:bg-hover'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text truncate">{p.name}</div>
                        <div className="text-[11px] text-muted truncate mt-0.5">{p.desc}</div>
                      </div>
                      {isChosen && <Check className="w-3.5 h-3.5 text-accent flex-none" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Voice Persona */}
            <div className="rounded-lg border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-line bg-field/40 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                  3. Voice Persona
                </h2>
                <span className="text-[11px] text-muted">{personas.length} presets</span>
              </div>

              <div className="p-4 flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {personas.map((v) => {
                    const isChosen = project.voice === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onUpdateProject({ voice: v })}
                        className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                          isChosen
                            ? 'border-accent bg-selected ring-1 ring-accent/40'
                            : 'border-line bg-field/60 hover:bg-hover'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-full bg-button border border-line flex items-center justify-center text-[11px] font-bold text-accent uppercase flex-none">
                          {v[0]}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-text truncate">{v}</div>
                          <div className="text-[10px] text-muted">Preset persona</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1.5 pt-2 border-t border-line">
                  <Label htmlFor="custom-voice-id">Custom Voice ID Override</Label>
                  <Input
                    id="custom-voice-id"
                    value={project.voice || ''}
                    placeholder="Enter provider voice ID or persona"
                    onChange={(e) => onUpdateProject({ voice: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Synthesis Console & Telemetry */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            {/* Preview & Generate Console */}
            <div className="rounded-lg border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-line bg-field/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-3.5 h-3.5 text-accent" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                    Synthesis Console
                  </h2>
                </div>
                <Badge variant="success">Ready</Badge>
              </div>

              <div className="p-5 flex flex-col gap-4">
                {/* Illustrative Waveform */}
                <div
                  className="h-16 rounded-lg border border-line bg-field px-3 flex items-center justify-center gap-1 overflow-hidden"
                  aria-label="Illustrative waveform"
                >
                  {Array.from({ length: 44 }, (_, i) => (
                    <span
                      key={i}
                      className="w-1 rounded-full bg-accent/70"
                      style={{
                        height: `${8 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.21)) * 42}px`,
                      }}
                    />
                  ))}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="voice-sample-text">Sample Text</Label>
                  <Textarea
                    id="voice-sample-text"
                    rows={3}
                    value={sampleText}
                    onChange={(e) => setSampleText(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="voice-speed-range">Playback Speed</Label>
                    <span className="text-xs font-mono tabular-nums font-semibold text-accent">
                      {project.speed || 1}×
                    </span>
                  </div>
                  <input
                    id="voice-speed-range"
                    type="range"
                    min="0.7"
                    max="1.3"
                    step="0.05"
                    className="w-full accent-[var(--accent)] cursor-pointer"
                    value={project.speed || 1}
                    onChange={(e) =>
                      onUpdateProject({ speed: parseFloat(e.target.value) || 1 })
                    }
                  />
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={onGenerateVoice}
                  disabled={isGeneratingAudio}
                >
                  <Sparkles className="w-4 h-4" />
                  {isGeneratingAudio
                    ? 'Generating Voiceover...'
                    : 'Generate Voiceover & Sync Timeline'}
                </Button>

                {project.audioUrl && (
                  <div className="rounded-lg border border-accent/40 bg-selected p-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-accent">Timeline Audio Synced</div>
                      <div className="text-[11px] text-muted font-mono tabular-nums">
                        {(project.duration || 0).toFixed(1)}s attached
                      </div>
                    </div>
                    <audio controls src={project.audioUrl} className="h-8 max-w-[180px]" />
                  </div>
                )}
              </div>
            </div>

            {/* Cost & Quota Telemetry */}
            <div className="rounded-lg border border-line bg-panel overflow-hidden">
              <div className="px-5 py-3 border-b border-line bg-field/40 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                  Usage &amp; Cost Telemetry
                </h2>
                <Badge variant="outline">{prefs.currency}</Badge>
              </div>

              <div className="p-5 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-line bg-field p-3">
                    <div className="text-[11px] text-muted">Project Characters</div>
                    <div className="text-base font-bold font-mono tabular-nums text-text mt-1">
                      {charactersCount.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-field p-3">
                    <div className="text-[11px] text-muted">Estimated Cost</div>
                    <div className="text-base font-bold font-mono tabular-nums text-text mt-1">
                      {currentConfig.rate
                        ? `${prefs.currency} ${estimatedCost.toFixed(4)}`
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-field p-3">
                    <div className="text-[11px] text-muted">Credits Recorded</div>
                    <div className="text-base font-bold font-mono tabular-nums text-text mt-1">
                      {currentConfig.credits ? String(currentConfig.credits) : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-line bg-field p-3">
                    <div className="text-[11px] text-muted">Budget Remaining</div>
                    <div className="text-base font-bold font-mono tabular-nums text-accent mt-1">
                      {budget ? `${prefs.currency} ${Math.max(0, budget - spent).toFixed(2)}` : '—'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Progress value={budgetPct} />
                  <div className="flex items-center justify-between text-[11px] text-muted font-mono tabular-nums">
                    <span>
                      {budget
                        ? `${prefs.currency} ${spent.toFixed(2)} / ${budget.toFixed(2)}`
                        : 'No provider cap set'}
                    </span>
                    <span>{currentConfig.model || 'Default model'}</span>
                  </div>
                </div>

                <Button variant="outline" size="sm" className="w-full" onClick={onNavigateSettings}>
                  Configure Provider &amp; Budget in Settings
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
