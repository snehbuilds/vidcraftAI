import React, { useState, useEffect } from 'react';
import { Project, Cue, StyleOption } from '../types';
import { hasCurrentCartoonPlan } from '../cartoon';
import { hasCurrentVoiceover } from '../videoGeneration';
import { CartoonScenes } from './CartoonScenes';
import { STYLES, PROVIDERS, VOICES } from '../constants';
import { Play, RotateCcw, Sparkles, Sliders, Image as ImageIcon, Trash2, CheckCircle2, Upload, Search } from 'lucide-react';

interface StudioInspectorProps {
  project: Project;
  selectedCueIdx: number;
  tab: 'Visual' | 'Voice' | 'Video/Audio' | 'Script';
  onTabChange: (tab: 'Visual' | 'Voice' | 'Video/Audio' | 'Script') => void;
  onUpdateProject: (updated: Partial<Project>) => void;
  onUpdateCue: (idx: number, updated: Partial<Cue>) => void;
  onGenerateVoice: () => Promise<void>;
  onUploadVoice?: (file: File) => Promise<void>;
  onRenderVideo: () => Promise<void>;
  onOpenScriptModal: () => void;
  isRenderingVideo: boolean;
  isGeneratingAudio: boolean;
  sidecarUrl?: string;
  onNotify?: (msg: string) => void;
  isDirectingScenes: boolean;
  onDirectingChange: (active: boolean) => void;
  onPasteSceneJson: () => void;
}

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  project,
  selectedCueIdx,
  tab,
  onTabChange,
  onUpdateProject,
  onUpdateCue,
  onGenerateVoice,
  onUploadVoice,
  onRenderVideo,
  onOpenScriptModal,
  isRenderingVideo,
  isGeneratingAudio,
  sidecarUrl = 'http://localhost:8765',
  onNotify,
  onPasteSceneJson,
  isDirectingScenes,
  onDirectingChange,
}) => {
  const currentCue = project.cues[selectedCueIdx] || project.cues[0];
  const tabs = ['Visual', 'Voice', 'Video/Audio', 'Script'] as const;

  const currentDuration = project.cues.at(-1)?.end || 0;
  const hasAudio = !!project.audioUrl;
  const hasVideo = !!project.lastRenderUrl;
  const renderDisabled = isRenderingVideo || (!!project.cartoon && (!hasCurrentCartoonPlan(project) || !hasCurrentVoiceover(project)));

  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [isGeneratingAiBg, setIsGeneratingAiBg] = useState<boolean>(false);
  const [isFindingImages, setIsFindingImages] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);

  const handleFindAndDownloadImage = async () => {
    const queryText = (aiPrompt || currentCue?.title || currentCue?.text || project.name).trim();
    if (!queryText) {
      onNotify?.('Enter a search query for the scene image.');
      return;
    }
    setIsFindingImages(true);
    onNotify?.(`Searching & downloading image for "${queryText.slice(0, 40)}"...`);
    try {
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/ai/find-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryText, aspect: project.aspect || '9:16' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      if (data.stream_url) {
        onUpdateCue(selectedCueIdx, { ai_bg: data.stream_url });
        onNotify?.(`Image downloaded and applied to Scene ${selectedCueIdx + 1}`);
      }
    } catch (e: any) {
      onNotify?.(`Image search failed: ${e.message}`);
    } finally {
      setIsFindingImages(false);
    }
  };

  const handleFindAllSceneImages = async () => {
    setIsFindingImages(true);
    onNotify?.(`Finding & downloading images for ${project.cues.length} scenes...`);
    try {
      const updated = [...project.cues];
      let foundCount = 0;
      for (let i = 0; i < updated.length; i++) {
        if (updated[i].ai_bg) continue;
        const q = `${project.name} ${updated[i].title || ''} ${updated[i].text}`.trim().slice(0, 80);
        try {
          const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/ai/find-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: q, aspect: project.aspect || '9:16' }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.stream_url) {
              updated[i] = { ...updated[i], ai_bg: data.stream_url };
              foundCount++;
            }
          }
        } catch {}
      }
      onUpdateProject({ cues: updated });
      onNotify?.(
        foundCount > 0
          ? `Downloaded & applied images to ${foundCount} scenes.`
          : 'No new images could be downloaded automatically.',
      );
    } finally {
      setIsFindingImages(false);
    }
  };

  const handleUploadSceneImage = async (file: File) => {
    setIsUploadingImage(true);
    onNotify?.(`Uploading ${file.name}...`);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Could not read image'));
        reader.readAsDataURL(file);
      });
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/media/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, data_base64: dataBase64 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      onUpdateCue(selectedCueIdx, { ai_bg: data.stream_url });
      onNotify?.(`Uploaded & applied ${file.name} to Scene ${selectedCueIdx + 1}`);
    } catch (e: any) {
      onNotify?.(`Image upload failed: ${e.message}`);
    } finally {
      setIsUploadingImage(false);
    }
  };

  useEffect(() => {
    if (currentCue) {
      setAiPrompt(currentCue.text ? `${currentCue.title || ''}: ${currentCue.text}`.trim() : '');
    }
  }, [selectedCueIdx, currentCue?.text, currentCue?.title]);

  const handleGenerateAiScene = async () => {
    const promptText = (aiPrompt || currentCue?.text || 'Cinematic peaceful background scene').trim();
    if (!promptText) {
      onNotify?.('Please enter a prompt for the AI scene background.');
      return;
    }
    setIsGeneratingAiBg(true);
    onNotify?.(`Generating AI scene with Flux (${project.aspect || '9:16'})...`);
    try {
      const endpoint = `${sidecarUrl.replace(/\/$/, '')}/ai/generate-scene`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          aspect: project.aspect || '9:16',
          style_hint: 'warm detailed cinematic illustration, atmospheric lighting, vertical 9:16 background scenery, clean empty room without people',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Server returned ${res.status}`);
      }
      const data = await res.json();
      if (data.stream_url) {
        onUpdateCue(selectedCueIdx, { ai_bg: data.stream_url });
        onNotify?.('✨ AI background scene generated successfully!');
      }
    } catch (e: any) {
      console.error(e);
      onNotify?.(`AI scene generation failed: ${e.message}`);
    } finally {
      setIsGeneratingAiBg(false);
    }
  };

  return (
    <aside id="studio-inspector" className="right w-[285px] bg-panel border-l border-line p-4 overflow-y-auto flex flex-col gap-4 select-none">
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
      {tab === 'Visual' && project.cartoon && <CartoonScenes
        project={project} selectedCueIdx={selectedCueIdx} sidecarUrl={sidecarUrl}
        isRenderingVideo={isRenderingVideo} busy={isDirectingScenes} onDirectingChange={onDirectingChange}
        onUpdateProject={onUpdateProject} onUpdateCue={onUpdateCue}
        onOpenVoice={() => onTabChange('Voice')} onRenderVideo={onRenderVideo} onNotify={onNotify} onPasteSceneJson={onPasteSceneJson}
      />}
      {tab === 'Visual' && !project.cartoon && (
        <div className="flex flex-col gap-4">
          {project.torqueSource && (
            <div className="p-3 rounded-lg border border-accent/40 bg-selected text-[11px] text-text leading-relaxed">
              TorqueTalk {project.torqueSource.kind} template. Its vehicle images, cards, and motion are rendered by the original Remotion project. Edit narration in Script, then render to update the video.
            </div>
          )}
          {!project.torqueSource && <>
          <div>
            <label className="text-[12px] text-muted font-medium block mb-2">Style presets</label>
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

          {/* ANTIGRAVITY (AGY) SCENE AUTHORING TOGGLE */}
          <label className="p-3 rounded-xl bg-field border border-line flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <strong className="text-[11px] font-bold text-text block">
                Render with Antigravity (agy)
              </strong>
              <span className="text-[10px] text-muted block mt-0.5">
                Generates per-project motion.md &amp; customizes GSAP HTML scenes before MP4 export.
              </span>
            </div>
            <input
              type="checkbox"
              checked={!!project.useAgy}
              onChange={(e) => onUpdateProject({ useAgy: e.target.checked })}
              className="w-4 h-4 accent-accent flex-none"
            />
          </label>

          {/* SCENE ENVIRONMENT & AI BACKGROUND CARD */}
          {!project.torqueSource && <div className="p-3.5 rounded-xl bg-field border border-line flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <strong className="text-[12px] font-bold flex items-center gap-1.5">
                🏞️ Scene {selectedCueIdx + 1} Environment
              </strong>
              {currentCue?.ai_bg ? (
                <span className="text-[10px] text-accent font-semibold px-1.5 py-0.5 rounded bg-selected border border-accent/40 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI Scene
                </span>
              ) : (
                <span className="text-[10px] text-muted font-medium">Vector Scene</span>
              )}
            </div>

            {/* Modular Vector Environment Preset */}
            <div>
              <label className="text-muted block mb-1 text-[11px]">Vector Scene Environment</label>
              <select
                value={currentCue?.environment || 'auto'}
                onChange={(e) => onUpdateCue(selectedCueIdx, { environment: e.target.value })}
                className="bg-panel border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px]"
              >
                <option value="auto">✨ Auto (Smart Context Match)</option>
                <option value="living_room">🛋️ Living Room (Cozy Interior)</option>
                <option value="night_window">🌙 Night Window (Moonlight Room)</option>
                <option value="office">💼 Office Desk (Computer & Shelves)</option>
                <option value="street">🏙️ City Street (Buildings & Sidewalk)</option>
                <option value="rainy_bank">🌧️ Rainy Memory (Cobblestone Street)</option>
                <option value="morning">🌅 Morning Sunrise (Golden Horizon)</option>
                <option value="cafe_chai">☕ Chai Stall (Warm Cafe Corner)</option>
              </select>
            </div>

            {/* AI Background Generator */}
            <div className="pt-2 border-t border-line/60 flex flex-col gap-2">
              <label className="text-muted block text-[11px] font-medium flex items-center justify-between">
                <span>✨ AI Scene Background (Flux)</span>
                {currentCue?.ai_bg && (
                  <span className="text-[#10b981] text-[10px] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </span>
                )}
              </label>

              {currentCue?.ai_bg ? (
                <div className="flex flex-col gap-2">
                  <div className="relative rounded-lg overflow-hidden border border-line bg-black/60 aspect-[9/16] max-h-36 group">
                    <img
                      src={currentCue.ai_bg}
                      alt="AI Scene"
                      className="w-full h-full object-cover block"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateCue(selectedCueIdx, { ai_bg: undefined })}
                        className="bg-red-500/90 hover:bg-red-600 text-white text-[11px] font-bold py-1 px-2.5 rounded shadow flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleFindAndDownloadImage}
                        disabled={isFindingImages}
                        className="flex-1 bg-button hover:bg-hover text-accent font-semibold py-1.5 px-2 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1"
                      >
                        <Search className="w-3 h-3" /> Find New
                      </button>
                      <label className="flex-1 cursor-pointer bg-button hover:bg-hover text-text font-semibold py-1.5 px-2 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1">
                        <Upload className="w-3 h-3 text-accent" /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadSceneImage(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => onUpdateCue(selectedCueIdx, { ai_bg: undefined })}
                        className="bg-button hover:bg-hover text-muted hover:text-red-400 py-1.5 px-2.5 rounded-lg text-[11px] transition-colors"
                        title="Remove Background"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleFindAllSceneImages}
                      disabled={isFindingImages}
                      className="w-full bg-field hover:bg-hover border border-line text-text py-1.5 px-2 rounded-lg text-[11px] transition-colors"
                    >
                      {isFindingImages ? 'Finding images...' : 'Auto-Find Images for All Missing Scenes'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Search query or AI prompt (e.g. Royal Enfield Himalayan 450)..."
                    className="bg-panel border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px] resize-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleFindAndDownloadImage}
                      disabled={isFindingImages || isUploadingImage}
                      className="bg-accent hover:bg-accent-hover text-on-accent font-bold py-2 px-2.5 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {isFindingImages ? 'Finding...' : 'AI Find & Use'}
                    </button>
                    <label className="cursor-pointer bg-button hover:bg-hover border border-line text-text font-semibold py-2 px-2.5 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-accent" />
                      {isUploadingImage ? 'Uploading...' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadSceneImage(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleFindAllSceneImages}
                      disabled={isFindingImages}
                      className="bg-field hover:bg-hover border border-line text-text py-1.5 px-2 rounded-lg text-[10px] transition-colors"
                    >
                      Auto-Find All Scenes
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateAiScene}
                      disabled={isGeneratingAiBg}
                      className="bg-field hover:bg-hover border border-line text-muted hover:text-text py-1.5 px-2 rounded-lg text-[10px] transition-colors flex items-center justify-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      {isGeneratingAiBg ? 'Flux...' : 'Generate AI Art'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>}
          </>}

          {/* BRANDING & SERIES BADGES (OPTIONAL) */}
          {!project.torqueSource && <div className="p-3.5 rounded-xl bg-field border border-line flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <strong className="text-[12px] font-bold flex items-center gap-1.5">
                🏷️ Badges & Branding (Optional)
              </strong>
            </div>

            <div>
              <label className="text-muted block mb-1 text-[11px]">
                Top Watermark Pill (Page / Channel)
              </label>
              <input
                type="text"
                value={project.pageName || ''}
                onChange={(e) => onUpdateProject({ pageName: e.target.value })}
                placeholder="e.g. sus.lessons, mychannel (leave empty for none)"
                className="bg-panel border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px]"
              />
            </div>

            <div>
              <label className="text-muted block mb-1 text-[11px]">
                Bottom Series Tracker (Challenge / Series Pill)
              </label>
              <input
                type="text"
                value={project.seriesTracker || ''}
                onChange={(e) => onUpdateProject({ seriesTracker: e.target.value })}
                placeholder="e.g. ৩০ দিনে ৩০টা বই • দিন ১/৩০ (leave empty for none)"
                className="bg-panel border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px]"
              />
            </div>
          </div>}
        </div>
      )}

      {/* TAB CONTENT: VOICE */}
      {tab === 'Voice' && (
        <div className="flex flex-col gap-3 text-[12px]">
          {project.torqueSource ? <>
            <p className="text-muted leading-relaxed">TorqueTalk generates one Hindi voice clip per scene when the script or voice changes. Edge TTS uses no API credits.</p>
            <label className="text-muted">Voice provider
              <select value={project.provider} onChange={(e) => onUpdateProject({ provider: e.target.value, voice: e.target.value === 'edge-tts' ? 'hi-IN-MadhurNeural' : '' })} className="mt-1 bg-field border border-line rounded-lg p-2 w-full text-text">
                <option value="edge-tts">Edge TTS</option><option value="sarvam">Sarvam AI</option><option value="elevenlabs">ElevenLabs</option>
              </select>
            </label>
            <label className="text-muted">Voice ID
              <input value={project.voice} onChange={(e) => onUpdateProject({ voice: e.target.value })} placeholder={project.provider === 'edge-tts' ? 'hi-IN-MadhurNeural' : 'Provider voice ID'} className="mt-1 bg-field border border-line rounded-lg p-2 w-full text-text" />
            </label>
            <button onClick={onRenderVideo} disabled={renderDisabled} className="bg-accent text-on-accent font-bold py-2 rounded-lg disabled:opacity-50">{isRenderingVideo ? 'Rendering...' : 'Apply voice and render video'}</button>
          </> : <>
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

          {/* Per-Scene Character Voice Override */}
          <div className="p-3 rounded-xl bg-field border border-line flex flex-col gap-2">
            <strong className="text-[11px] font-bold">
              🎭 Scene {selectedCueIdx + 1} Character Voice
            </strong>
            <select
              value={currentCue?.speaker || 'default'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'default') {
                  onUpdateCue(selectedCueIdx, { speaker: undefined, voice: undefined, pitch: undefined });
                } else if (val === 'char1_madhur') {
                  onUpdateCue(selectedCueIdx, { speaker: 'char1_madhur', voice: 'hi-IN-MadhurNeural', pitch: '+0Hz' });
                } else if (val === 'char2_swara') {
                  onUpdateCue(selectedCueIdx, { speaker: 'char2_swara', voice: 'hi-IN-SwaraNeural', pitch: '+0Hz' });
                } else if (val === 'char2_deep') {
                  onUpdateCue(selectedCueIdx, { speaker: 'char2_deep', voice: 'hi-IN-MadhurNeural', pitch: '-14Hz' });
                } else if (val === 'char1_pradeep') {
                  onUpdateCue(selectedCueIdx, { speaker: 'char1_pradeep', voice: 'bn-BD-PradeepNeural', pitch: '+0Hz' });
                } else if (val === 'char2_nabanita') {
                  onUpdateCue(selectedCueIdx, { speaker: 'char2_nabanita', voice: 'bn-BD-NabanitaNeural', pitch: '+0Hz' });
                }
              }}
              className="bg-panel border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px]"
            >
              <option value="default">Project Default Voice</option>
              <option value="char1_madhur">Char 1 · Madhur (HI Male)</option>
              <option value="char2_swara">Char 2 · Swara (HI Female)</option>
              <option value="char2_deep">Char 2 · Deep Male (HI -14Hz)</option>
              <option value="char1_pradeep">Char 1 · Pradeep (BN Male)</option>
              <option value="char2_nabanita">Char 2 · Nabanita (BN Female)</option>
            </select>
          </div>

          <button
            onClick={onGenerateVoice}
            disabled={isGeneratingAudio}
            className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 mt-1 transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {isGeneratingAudio ? 'Generating speech...' : 'Generate voice'}
          </button>

          {onUploadVoice && (
            <label className="cursor-pointer bg-field hover:bg-hover border border-line text-text font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-[11px]">
              <Upload className="w-3.5 h-3.5 text-accent" />
              Upload Voiceover (.mp3 / .wav / .m4a)
              <input
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadVoice(file);
                  e.target.value = '';
                }}
              />
            </label>
          )}
          </>}
        </div>
      )}

      {/* TAB CONTENT: VIDEO/AUDIO (MEDIA INSPECTOR) */}
      {tab === 'Video/Audio' && (
        <div className="flex flex-col gap-4 text-[12px]">
          {/* AUDIO SECTION */}
          {!project.torqueSource && <div className="p-3.5 rounded-xl bg-field border border-line flex flex-col gap-2.5">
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
                  <button
                    onClick={onGenerateVoice}
                    disabled={isGeneratingAudio}
                    className="flex-1 bg-button hover:bg-hover text-accent text-[11px] py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Re-sync
                  </button>
                  {onUploadVoice && (
                    <label className="cursor-pointer flex-1 bg-button hover:bg-hover text-text text-[11px] py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1">
                      <Upload className="w-3 h-3 text-accent" /> Upload
                      <input
                        type="file"
                        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onUploadVoice(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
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
                {onUploadVoice && (
                  <label className="cursor-pointer bg-button hover:bg-hover border border-line text-text font-semibold py-2 rounded-lg text-[11px] transition-colors flex items-center justify-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-accent" /> Upload Custom Voiceover
                    <input
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadVoice(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            )}
          </div>}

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
                <div className="flex justify-between text-[11px] text-muted bg-panel border border-line rounded-lg px-3 py-2">
                  <span className="truncate max-w-[140px] font-medium text-text">
                    {project.lastRenderFilename || 'video.mp4'}
                  </span>
                  <span>{project.lastRenderSize ? `${project.lastRenderSize} MB` : 'MP4 1080p'}</span>
                </div>
                <p className="text-[11px] text-muted">
                  Use <strong className="text-text">Export</strong> in the top bar to download MP4 or captions.
                </p>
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
                disabled={renderDisabled}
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
              rows={4}
              value={currentCue.text}
              onChange={(e) => onUpdateCue(selectedCueIdx, { text: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent leading-relaxed resize-y"
            />
          </div>

          {project.cartoon ? (
            <label className="text-muted block mb-1">Speaker
              <select value={currentCue.character_id || ''} onChange={e => {
                const character = project.cartoon?.characters.find(person => person.id === e.target.value);
                if (character) onUpdateCue(selectedCueIdx, { character_id: character.id, speaker: character.name, voice: undefined });
              }}>
                {!currentCue.character_id && <option value="" disabled>Choose a cast member</option>}
                {project.cartoon.characters.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
            </label>
          ) : <div>
            <label className="text-muted block mb-1">Scene Environment</label>
            <select
              value={currentCue.environment || 'auto'}
              onChange={(e) => onUpdateCue(selectedCueIdx, { environment: e.target.value })}
              className="bg-field border border-line rounded-lg p-2 w-full text-text outline-none focus:border-accent text-[11px]"
            >
              <option value="auto">✨ Auto (Smart Context Match)</option>
              <option value="living_room">🛋️ Living Room (Cozy Interior)</option>
              <option value="night_window">🌙 Night Window (Moonlight Room)</option>
              <option value="office">💼 Office Desk (Computer & Shelves)</option>
              <option value="street">🏙️ City Street (Buildings & Sidewalk)</option>
              <option value="rainy_bank">🌧️ Rainy Memory (Cobblestone Street)</option>
              <option value="morning">🌅 Morning Sunrise (Golden Horizon)</option>
              <option value="cafe_chai">☕ Chai Stall (Warm Cafe Corner)</option>
            </select>
          </div>}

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

      {/* Persistent Quick-Action Footer */}
      <div className="mt-auto pt-3 border-t border-line/60 flex flex-col gap-2">
        <button
          type="button"
          onClick={onRenderVideo}
          disabled={renderDisabled}
          className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold py-2.5 px-3 rounded-lg text-xs flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          {isRenderingVideo
            ? 'Rendering VideoToolbox GPU...'
            : project.cartoon ? 'Render MP4'
            : project.lastRenderUrl
            ? '🎬 Re-render Video'
            : '🎬 Generate Video'}
        </button>
      </div>
    </aside>
  );
};

