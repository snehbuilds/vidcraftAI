import React, { useState } from 'react';
import { Project, Cue, StyleOption } from '../types';
import { STYLES, PROVIDERS, VOICES } from '../constants';
import { Play, RotateCcw, Download, ExternalLink, Sparkles, Sliders } from 'lucide-react';

interface StudioInspectorProps {
  project: Project;
  selectedCueIdx: number;
  tab: 'Visual' | 'Voice' | 'Video/Audio' | 'Script';
  onTabChange: (tab: 'Visual' | 'Voice' | 'Video/Audio' | 'Script') => void;
  onUpdateProject: (updated: Partial<Project>) => void;
  onUpdateCue: (idx: number, updated: Partial<Cue>) => void;
  onGenerateVoice: () => Promise<void>;
  onRenderVideo: () => Promise<void>;
  onOpenScriptModal: () => void;
  isRenderingVideo: boolean;
  isGeneratingAudio: boolean;
}

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  project,
  selectedCueIdx,
  tab,
  onTabChange,
  onUpdateProject,
  onUpdateCue,
  onGenerateVoice,
  onRenderVideo,
  onOpenScriptModal,
  isRenderingVideo,
  isGeneratingAudio,
}) => {
  const currentCue = project.cues[selectedCueIdx] || project.cues[0];
  const tabs = ['Visual', 'Voice', 'Video/Audio', 'Script'] as const;

  const currentDuration = project.cues.at(-1)?.end || 0;
  const hasAudio = !!project.audioUrl;
  const hasVideo = !!project.lastRenderUrl;

  return (
    <aside className="right w-[285px] bg-panel border-l border-line p-4 overflow-y-auto flex flex-col gap-4 select-none">
      <div className="sectionhead flex items-center justify-between">
        <h3 className="text-[14px] font-bold">Inspector</h3>
        <small className="text-muted text-[11px]">Scene {selectedCueIdx + 1}</small>
      </div>

      {/* Tabs */}
      <div className="tabs flex bg-field p-0.5 rounded-lg border border-line gap-0.5 text-[11px]">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => onTabChange(t)}
            className={`flex-1 py-1.5 px-1 rounded-md text-center transition-all ${
              tab === t
                ? 'bg-selected text-accent font-semibold shadow-sm'
                : 'text-muted hover:text-text'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: VISUAL */}
      {tab === 'Visual' && (
        <div className="flex flex-col gap-3">
          <label className="text-[12px] text-muted font-medium">Style presets</label>
          <div className="grid grid-cols-2 gap-2">
            {STYLES.map((st) => {
              const isSelected = project.style === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => onUpdateProject({ style: st.id })}
                  className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                    isSelected
                      ? 'border-accent bg-selected text-text ring-1 ring-accent'
                      : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                  }`}
                >
                  <span className="text-xl">{st.icon}</span>
                  <span className="text-[11px] font-semibold truncate">{st.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB CONTENT: VOICE */}
      {tab === 'Voice' && (
        <div className="flex flex-col gap-3 text-[12px]">
          <div>
            <label className="text-muted block mb-1">Language</label>
            <select
              value={project.lang}
              onChange={(e) => {
                const lang = e.target.value;
                const voice = (VOICES[lang] || VOICES['en'])[0];
                onUpdateProject({ lang, voice });
              }}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="bn">বাংলা (Bengali)</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>

          <div>
            <label className="text-muted block mb-1">Voice engine</label>
            <select
              value={project.provider}
              onChange={(e) => onUpdateProject({ provider: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-muted block mb-1">Voice persona</label>
            <select
              value={project.voice}
              onChange={(e) => onUpdateProject({ voice: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent"
            >
              {(VOICES[project.lang] || VOICES['en']).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-muted">Speed</label>
              <span className="text-text font-bold">{project.speed || 1}×</span>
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
            className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 mt-2 transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {isGeneratingAudio ? 'Generating speech...' : 'Generate voice'}
          </button>
        </div>
      )}

      {/* TAB CONTENT: VIDEO/AUDIO (MEDIA INSPECTOR) */}
      {tab === 'Video/Audio' && (
        <div className="flex flex-col gap-4 text-[12px]">
          {/* AUDIO SECTION */}
          <div className="p-3.5 rounded-xl bg-field border border-line flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <strong className="text-[12px] font-bold flex items-center gap-1.5">
                ⌁ Speech & Audio
              </strong>
              <small className={`font-semibold text-[10px] ${hasAudio ? 'text-[#10b981]' : 'text-muted'}`}>
                {hasAudio ? '● Synced Audio Ready' : '○ No Audio'}
              </small>
            </div>

            {hasAudio ? (
              <div className="flex flex-col gap-2">
                <audio controls src={project.audioUrl} className="w-full h-8 outline-none mt-1" />
                <div className="flex justify-between text-[11px] text-muted">
                  <span>
                    Voice: <b className="text-text">{project.voice}</b> ({project.provider})
                  </span>
                  <span>
                    Duration: <b className="text-text">{currentDuration.toFixed(1)}s</b>
                  </span>
                </div>
                <div className="flex gap-2 mt-1">
                  <a
                    href={project.audioUrl}
                    download="voiceover.wav"
                    className="flex-1 text-center bg-button hover:bg-hover text-text text-[11px] py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Audio
                  </a>
                  <button
                    onClick={onGenerateVoice}
                    disabled={isGeneratingAudio}
                    className="flex-1 bg-button hover:bg-hover text-accent text-[11px] py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Re-sync
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-muted text-[11px]">No voiceover audio generated for this project yet.</p>
                <button
                  onClick={onGenerateVoice}
                  disabled={isGeneratingAudio}
                  className="bg-accent hover:bg-accent-hover text-on-accent font-bold py-2 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isGeneratingAudio ? 'Generating...' : 'Generate Voiceover Audio'}
                </button>
              </div>
            )}
          </div>

          {/* VIDEO SECTION */}
          <div className="p-3.5 rounded-xl bg-field border border-line flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <strong className="text-[12px] font-bold flex items-center gap-1.5">
                🎬 Rendered Video
              </strong>
              <small className={`font-semibold text-[10px] ${hasVideo ? 'text-[#10b981]' : 'text-muted'}`}>
                {hasVideo ? '● Video Ready' : '○ Not Rendered'}
              </small>
            </div>

            {hasVideo ? (
              <div className="flex flex-col gap-2">
                <div className="rounded-lg overflow-hidden bg-black border border-line shadow-sm">
                  <video
                    controls
                    autoPlay
                    loop
                    playsInline
                    src={project.lastRenderUrl}
                    className="w-full max-h-[200px] object-contain block"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-muted">
                  <span className="truncate max-w-[130px] font-medium text-text">
                    {project.lastRenderFilename || 'video.mp4'}
                  </span>
                  <span>{project.lastRenderSize ? `${project.lastRenderSize} MB` : 'MP4 1080p'}</span>
                </div>
                <div className="flex gap-2">
                  <a
                    href={project.lastRenderUrl}
                    download={project.lastRenderFilename || 'video.mp4'}
                    className="flex-1 text-center bg-accent hover:bg-accent-hover text-on-accent font-bold text-[11px] py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Download MP4
                  </a>
                  <button
                    onClick={() => window.open(project.lastRenderUrl, '_blank')}
                    className="bg-button hover:bg-hover text-text text-[11px] py-1.5 px-2.5 rounded-lg transition-colors flex items-center justify-center"
                    title="Open in new window"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-5 px-3 text-center bg-bg/50 rounded-lg border border-dashed border-line flex flex-col items-center gap-1">
                <span className="text-2xl">🎬</span>
                <span className="text-muted text-[11px]">Video has not been rendered yet.</span>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2">
              <div>
                <label className="text-muted block mb-1 text-[11px]">Animation Style</label>
                <select
                  value={project.style}
                  onChange={(e) => onUpdateProject({ style: e.target.value })}
                  className="bg-panel border border-line rounded-lg p-1.5 w-full text-text outline-none focus:border-accent text-[11px]"
                >
                  {STYLES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.icon} {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-muted block mb-1 text-[11px]">Aspect Ratio</label>
                <select
                  value={project.aspect}
                  onChange={(e) => onUpdateProject({ aspect: e.target.value as any })}
                  className="bg-panel border border-line rounded-lg p-1.5 w-full text-text outline-none focus:border-accent text-[11px]"
                >
                  <option value="9:16">9:16 (Reel / Shorts)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                  <option value="1:1">1:1 (Square)</option>
                </select>
              </div>

              <button
                onClick={onRenderVideo}
                disabled={isRenderingVideo}
                className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold py-2 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1.5 mt-1 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isRenderingVideo ? 'Rendering VideoToolbox GPU...' : hasVideo ? 'Re-render Video in Studio' : 'Render & Generate Video'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: SCRIPT */}
      {tab === 'Script' && currentCue && (
        <div className="flex flex-col gap-3 text-[12px]">
          <div>
            <label className="text-muted block mb-1">Scene title</label>
            <input
              type="text"
              value={currentCue.title || ''}
              onChange={(e) => onUpdateCue(selectedCueIdx, { title: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="text-muted block mb-1">Narration</label>
            <textarea
              rows={5}
              value={currentCue.text}
              onChange={(e) => onUpdateCue(selectedCueIdx, { text: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent leading-relaxed resize-y"
            />
          </div>

          <div>
            <label className="text-muted block mb-1">Timing (start – end seconds)</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={currentCue.start}
                onChange={(e) => onUpdateCue(selectedCueIdx, { start: parseFloat(e.target.value) || 0 })}
                className="bg-field border border-line rounded-lg p-2 w-1/2 text-text outline-none focus:border-accent"
              />
              <input
                type="number"
                step="0.1"
                value={currentCue.end}
                onChange={(e) => onUpdateCue(selectedCueIdx, { end: parseFloat(e.target.value) || 0 })}
                className="bg-field border border-line rounded-lg p-2 w-1/2 text-text outline-none focus:border-accent"
              />
            </div>
          </div>

          <button
            onClick={onOpenScriptModal}
            className="bg-button hover:bg-hover text-text py-2 rounded-lg text-[11px] mt-2 transition-colors"
          >
            Edit all timestamps
          </button>
        </div>
      )}
    </aside>
  );
};
