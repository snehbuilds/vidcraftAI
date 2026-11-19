import React, { useState } from 'react';
import { Project } from '../types';
import { PROVIDERS, VOICES, PRIMARY_LANGUAGES } from '../constants';
import { Play, Sparkles } from 'lucide-react';

interface VoiceLabPageProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
  onGenerateVoice: () => Promise<void>;
  isGeneratingAudio: boolean;
}

export const VoiceLabPage: React.FC<VoiceLabPageProps> = ({
  project,
  onUpdateProject,
  onGenerateVoice,
  isGeneratingAudio,
}) => {
  const [filter, setFilter] = useState<'All' | 'Local' | 'Online' | 'API'>('All');
  const [sampleText, setSampleText] = useState(
    project.cues[0]?.text || 'Small habits can change your life.'
  );

  const currentVoices = VOICES[project.lang] || VOICES['en'];

  return (
    <div className="library max-w-[1160px] mx-auto p-11 select-none">
      <div className="heading mb-6">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">STUDIO / AUDIO</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Voice Lab.</h1>
          <p className="text-muted text-xs mt-1">Multi-TTS synthesis engine for 8 Indic & Global languages.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: Engine Setup */}
        <div className="flex flex-col gap-5">
          {/* 1. Language */}
          <section className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
            <h3 className="text-sm font-bold text-text">01 &nbsp; Language</h3>
            <div className="grid grid-cols-3 gap-2">
              {PRIMARY_LANGUAGES.map(([id, glyph, name, desc]) => {
                const isSelected = project.lang === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      const newVoice = (VOICES[id] || VOICES['en'])[0];
                      onUpdateProject({ lang: id, voice: newVoice });
                    }}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-accent bg-selected ring-1 ring-accent text-text'
                        : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                    }`}
                  >
                    <span className="text-lg font-bold block mb-1 text-accent">{glyph}</span>
                    <strong className="text-xs block">{name}</strong>
                    <small className="text-[10px] text-muted truncate block">{desc}</small>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Provider */}
          <section className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
            <h3 className="text-sm font-bold text-text">02 &nbsp; Voice Engine</h3>
            <div className="grid grid-cols-2 gap-2">
              {PROVIDERS.map((p) => {
                const isSelected = project.provider === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => onUpdateProject({ provider: p.id })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'border-accent bg-selected ring-1 ring-accent text-text font-semibold'
                        : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                    }`}
                  >
                    <strong className="text-xs block text-text">{p.name}</strong>
                    <small className="text-[10px] text-muted block mt-0.5">{p.desc}</small>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Voice Persona */}
          <section className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
            <h3 className="text-sm font-bold text-text">03 &nbsp; Voice Persona</h3>
            <div className="grid grid-cols-3 gap-2">
              {currentVoices.map((v) => {
                const isSelected = project.voice === v;
                return (
                  <button
                    key={v}
                    onClick={() => onUpdateProject({ voice: v })}
                    className={`p-2.5 rounded-lg border text-left transition-all flex items-center gap-2 ${
                      isSelected
                        ? 'border-accent bg-selected ring-1 ring-accent text-text font-semibold'
                        : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-accent/20 text-accent font-bold text-xs flex items-center justify-center">
                      {v[0]}
                    </span>
                    <span className="text-xs truncate">{v}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Preview & Synthesis */}
        <div className="flex flex-col gap-5">
          <section className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-text">Voice Preview</h3>
              <small className="text-[#10b981] font-semibold text-[10px]">LIVE PIPELINE</small>
            </div>

            {/* Illustrative Waveform */}
            <div className="flex items-center gap-[2px] h-12 bg-field rounded-lg px-3 border border-line overflow-hidden">
              {Array.from({ length: 48 }, (_, i) => {
                const h = 8 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.21)) * 32;
                return (
                  <i
                    key={i}
                    style={{ height: `${h}px` }}
                    className="flex-1 bg-accent/70 rounded-full"
                  />
                );
              })}
            </div>

            <div>
              <label className="text-muted block text-xs mb-1">Sample narration text</label>
              <textarea
                rows={4}
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent resize-y"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="text-muted">Speed</label>
                <span className="font-bold text-text">{project.speed || 1}×</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.3"
                step="0.05"
                value={project.speed || 1}
                onChange={(e) => onUpdateProject({ speed: parseFloat(e.target.value) })}
                className="w-full accent-accent"
              />
            </div>

            <button
              onClick={onGenerateVoice}
              disabled={isGeneratingAudio}
              className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-1 shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              {isGeneratingAudio ? 'Generating speech with AI Sidecar...' : 'Generate voiceover & add to timeline'}
            </button>

            {project.audioUrl && (
              <div className="p-3 rounded-lg bg-selected border border-accent flex items-center justify-between mt-2">
                <div>
                  <span className="text-accent text-xs font-bold block">● Audio Attached to Timeline</span>
                  <small className="text-muted text-[10px]">
                    {(project.duration || 0).toFixed(1)}s speech synthesized
                  </small>
                </div>
                <audio controls src={project.audioUrl} className="h-7 w-40" />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
