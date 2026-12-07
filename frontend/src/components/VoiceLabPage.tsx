import React, { useState } from 'react';
import { Project, Preferences } from '../types';
import { PROVIDERS, VOICES, PRIMARY_LANGUAGES } from '../constants';
import { Settings, Play, Sparkles } from 'lucide-react';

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
  onNotify,
}) => {
  const [filter, setFilter] = useState<'All' | 'Local' | 'Online' | 'API'>('All');
  const [sampleText, setSampleText] = useState(
    project.cues[0]?.text || 'Small habits can change your life.'
  );

  const providerMarks: Record<string, string> = {
    'sarvam': '⚡',
    'deepgram-flux': '◌',
    'edge-tts': '✦',
    'indicf5': '◈',
    'kokoro': '◎',
    'buliai': 'বা',
    'elevenlabs': '11',
    'openai': '⌘',
    'custom': '⚙',
  };

  const id = project.provider || prefs.defaultProvider;
  const currentConfig = prefs.configs[id] || { rate: 0, budget: 0, spent: 0, model: '', endpoint: '' };
  const charactersCount = project.cues.reduce((acc, c) => acc + Array.from(c.text).length, 0);
  const estimatedCost = (charactersCount / 1000) * Number(currentConfig.rate || 0);
  const budget = Number(currentConfig.budget || 0);
  const spent = Number(currentConfig.spent || 0);
  const personas = project.provider === 'deepgram-flux'
    ? (project.lang === 'hi' ? ['flux-ajay-hi', 'flux-anjali-hi', 'flux-arjun-hi', 'flux-shreya-hi']
      : project.lang === 'bn' ? ['flux-afsana-bn', 'flux-ishrat-bn', 'flux-mamun-bn', 'flux-sumaiya-bn']
      : ['flux-rohan-en', 'flux-priya-en', 'flux-naveen-en'])
    : (VOICES[project.lang] || VOICES['en']);

  const filteredProviders = PROVIDERS.filter((p) => {
    if (filter === 'All') return true;
    if (filter === 'Local') return ['indicf5', 'kokoro'].includes(p.id);
    if (filter === 'Online') return p.id === 'edge-tts';
    if (filter === 'API') return ['sarvam', 'deepgram-flux', 'buliai', 'elevenlabs', 'openai', 'custom'].includes(p.id);
    return true;
  });

  return (
    <div className="library vl select-none">
      <div className="vlhead flex items-center justify-between mb-6">
        <div>
          <small className="muted">STUDIO / AUDIO</small>
          <h1 style={{ margin: '8px 0' }}>Voice Lab.</h1>
          <p className="muted">Give your story a voice.</p>
        </div>
        <button onClick={onNavigateSettings} className="flex items-center gap-1.5">
          <Settings className="w-4 h-4" /> Manage providers
        </button>
      </div>

      <div className="vlgrid">
        {/* Left Column: 3-step setup */}
        <div>
          {/* Step 1: Language */}
          <section className="vlpanel">
            <h3>01 &nbsp; Language</h3>
            <div className="formatcards">
              {PRIMARY_LANGUAGES.map(([code, glyph, name, desc]) => {
                const isSelected = project.lang === code;
                return (
                  <button
                    key={code}
                    className={`formatcard ${isSelected ? 'chosen' : ''}`}
                    onClick={() => {
                      const newVoice = (VOICES[code] || VOICES['en'])[0];
                      onUpdateProject({ lang: code, voice: newVoice });
                    }}
                  >
                    <span className="text-xl block font-bold text-accent mb-1">{glyph}</span>
                    <strong className="block text-xs">{name}</strong>
                    <small className="muted">{desc}</small>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Voice Engine */}
          <section className="vlpanel">
            <h3>02 &nbsp; Voice engine</h3>
            <div className="vlfilters">
              {(['All', 'Local', 'Online', 'API'] as const).map((f) => (
                <button
                  key={f}
                  className={filter === f ? 'active' : ''}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="providergrid">
              {filteredProviders.map((p) => {
                const isChosen = id === p.id;
                return (
                  <button
                    key={p.id}
                    className={`voiceprovider ${isChosen ? 'chosen' : ''}`}
                    aria-pressed={isChosen}
                    onClick={() => {
                      const newVoice = (VOICES[project.lang] || VOICES['en'])[0];
                      onUpdateProject({ provider: p.id, voice: newVoice });
                    }}
                  >
                    <span className="vmark">{providerMarks[p.id] || '🎙'}</span>
                    <span>
                      <strong>{p.name}</strong>
                      <small className="muted">{p.desc}</small>
                    </span>
                    {isChosen && <span style={{ marginLeft: 'auto', color: 'var(--accent)' }}>✓</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Voice Persona */}
          <section className="vlpanel">
            <h3>03 &nbsp; Voice persona</h3>
            <div className="voicepeople">
              {personas.map((v) => {
                const isChosen = project.voice === v;
                return (
                  <button
                    key={v}
                    className={`voiceperson ${isChosen ? 'chosen' : ''}`}
                    onClick={() => onUpdateProject({ voice: v })}
                  >
                    <span className="vmark" style={{ borderRadius: '50%' }}>
                      {v[0]}
                    </span>
                    <span>
                      <strong>{v}</strong>
                      <small className="muted">Suggested persona</small>
                    </span>
                  </button>
                );
              })}
            </div>
            <label style={{ marginTop: '14px' }}>Custom voice / ID</label>
            <input
              value={project.voice || ''}
              placeholder="Enter provider voice ID or persona"
              onChange={(e) => onUpdateProject({ voice: e.target.value })}
            />
            <p className="muted" style={{ marginTop: '8px' }}>
              Voice availability depends on the selected model and provider.
            </p>
          </section>
        </div>

        {/* Right Column: Preview & Estimates */}
        <div>
          <section className="vlpanel">
            <div className="sectionhead">
              <h3>Voice preview</h3>
              <small className="text-[#10b981] font-bold">LIVE</small>
            </div>

            <div className="vlwave" aria-label="Illustrative waveform">
              {Array.from({ length: 48 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    height: `${8 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.21)) * 64}px`,
                  }}
                />
              ))}
            </div>

            <label>Sample text</label>
            <textarea
              rows={4}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
            />

            <div className="sectionhead" style={{ marginTop: '12px' }}>
              <label>Speed</label>
              <strong>{project.speed || 1}×</strong>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.3"
              step="0.05"
              value={project.speed || 1}
              onChange={(e) => onUpdateProject({ speed: parseFloat(e.target.value) || 1 })}
            />

            <button
              className="primary"
              style={{ width: '100%', marginTop: '14px' }}
              onClick={onGenerateVoice}
              disabled={isGeneratingAudio}
            >
              {isGeneratingAudio ? 'Generating voiceover...' : 'Generate voiceover & add to timeline'}
            </button>

            {project.audioUrl && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'var(--selected)',
                  border: '1px solid var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <span style={{ color: 'var(--accent)', fontSize: '12px', fontWeight: 700 }}>
                    ● Timeline Audio Synced
                  </span>
                  <small style={{ display: 'block', color: 'var(--muted)' }}>
                    {(project.duration || 0).toFixed(1)}s voiceover attached
                  </small>
                </div>
                <audio controls src={project.audioUrl} style={{ height: '32px', width: '160px' }} />
              </div>
            )}
          </section>

          {/* Usage & Estimates */}
          <section className="vlpanel">
            <div className="sectionhead">
              <h3>Usage & estimate</h3>
              <small>{prefs.currency}</small>
            </div>

            <div className="vlmetrics">
              <div>
                <small className="muted">Project characters</small>
                <strong>{charactersCount.toLocaleString()}</strong>
              </div>
              <div>
                <small className="muted">Estimated cost</small>
                <strong>
                  {currentConfig.rate
                    ? `${prefs.currency} ${estimatedCost.toFixed(4)}`
                    : '—'}
                </strong>
              </div>
              <div>
                <small className="muted">Credits recorded</small>
                <strong>{currentConfig.credits ? String(currentConfig.credits) : '—'}</strong>
                <small className="muted block">{currentConfig.unit || 'characters'}</small>
              </div>
              <div>
                <small className="muted">Budget remaining</small>
                <strong>
                  {budget ? `${prefs.currency} ${Math.max(0, budget - spent).toFixed(2)}` : '—'}
                </strong>
              </div>
            </div>

            <div className="vlbudget">
              <i
                style={{
                  width: `${budget ? Math.min(100, Math.max(0, (spent / budget) * 100)) : 0}%`,
                }}
              />
            </div>
            <small className="muted block mt-2">
              {budget
                ? `${prefs.currency} ${spent.toFixed(2)} / ${budget.toFixed(2)}`
                : 'No provider budget configured'} · Manual records
            </small>
            <button
              style={{ width: '100%', marginTop: '14px' }}
              onClick={onNavigateSettings}
            >
              Manage usage & budget →
            </button>
          </section>

          {/* Engine Config */}
          <section className="vlpanel">
            <h3>Engine configuration</h3>
            <small className="muted">Model</small>
            <p>{currentConfig.model || 'Default / not configured'}</p>
            <small className="muted" style={{ marginTop: '8px', display: 'block' }}>
              Endpoint
            </small>
            <p style={{ overflowWrap: 'anywhere' }}>{currentConfig.endpoint || 'Default / not configured'}</p>
            <button style={{ width: '100%', marginTop: '12px' }} onClick={onNavigateSettings}>
              Configure engine →
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
