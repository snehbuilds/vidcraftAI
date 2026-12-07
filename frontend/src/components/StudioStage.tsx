import React, { useState, useEffect } from 'react';
import { Project, Cue } from '../types';
import { hasCurrentCartoonPlan } from '../cartoon';
import { hasCurrentVoiceover } from '../videoGeneration';
import { CartoonPreview } from './CartoonScenes';
import { STYLES } from '../constants';
import { StickmanPreview } from './StickmanPreview';
import { SkipBack, Play, Pause, SkipForward, Sparkles, Download, CheckCircle2, AlertTriangle, FileJson, X } from 'lucide-react';

interface StudioStageProps {
  project: Project;
  sidecarUrl: string;
  currentCue: Cue;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onUpdateProject: (updated: Partial<Project>) => void;
  onRenderVideo?: () => Promise<void>;
  isRenderingVideo?: boolean;
  renderProgress?: { percent: number; message: string } | null;
  renderError?: string | null;
  onDismissError?: () => void;
  isDirectingScenes: boolean;
  onPasteSceneJson: () => void;
  onOpenSceneTools: () => void;
}

export const StudioStage: React.FC<StudioStageProps> = ({
  project,
  sidecarUrl,
  currentCue,
  currentTime,
  duration,
  isPlaying,
  onTogglePlay,
  onPrevScene,
  onNextScene,
  onUpdateProject,
  onRenderVideo,
  isRenderingVideo,
  renderProgress,
  renderError,
  onDismissError,
  isDirectingScenes,
  onPasteSceneJson,
  onOpenSceneTools,
}) => {
  const [previewMode, setPreviewMode] = useState<'template' | 'rendered'>(() => {
    return project.lastRenderUrl ? 'rendered' : 'template';
  });

  // Automatically switch to rendered video when video finishes rendering
  useEffect(() => {
    if (project.lastRenderUrl) {
      setPreviewMode('rendered');
    }
  }, [project.lastRenderUrl]);

  const cartoonPlan = project.cartoon?.plan;
  const cartoonReady = hasCurrentCartoonPlan(project);
  const cartoonVoiceReady = hasCurrentVoiceover(project);
  useEffect(() => {
    if (cartoonPlan) setPreviewMode('template');
  }, [cartoonPlan]);

  const currentStyle = STYLES.find((s) => s.id === project.style) || STYLES[0];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isSubtitleActive =
    currentTime >= (currentCue?.start || 0) && currentTime < (currentCue?.end || 0);

  return (
    <section className="stage flex-1 flex flex-col min-h-0 bg-[radial-gradient(ellipse_at_50%_45%,var(--stage-center),var(--stage-edge)_75%)] relative select-none">
      {/* Stage Bar */}
      <div className="stagebar flex flex-wrap items-center justify-between gap-2 border-b border-line/40">
        <div className="flex items-center gap-2">
          {project.lastRenderUrl ? (
            <div className="flex bg-field p-0.5 rounded-lg border border-line text-[11px]">
              {!project.torqueSource && <button
                type="button"
                onClick={() => setPreviewMode('template')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  previewMode === 'template'
                    ? 'bg-selected text-accent font-bold shadow-sm'
                    : 'text-muted hover:text-text'
                }`}
              >
                {project.cartoon ? 'Scene preview' : 'Template Preview'}
              </button>}
              <button
                type="button"
                onClick={() => setPreviewMode('rendered')}
                className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1.5 ${
                  previewMode === 'rendered'
                    ? 'bg-accent text-on-accent font-bold shadow-sm'
                    : 'text-muted hover:text-text'
                }`}
              >
                <CheckCircle2 className="w-3 h-3 text-[#10b981]" />
                Generated Video
              </button>
            </div>
          ) : (
            <small className="text-muted text-[11px] font-bold tracking-wider">
              {project.cartoon ? 'Cartoon preview' : 'Template Preview'}
            </small>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {project.cartoon && <button type="button" onClick={onPasteSceneJson} disabled={isRenderingVideo || isDirectingScenes}
            className="scene-paste-toolbar">
            <FileJson className="h-4 w-4 shrink-0" /> Paste scene JSON
          </button>}
          <select
            aria-label="Aspect ratio"
            value={project.aspect}
            onChange={(e) => onUpdateProject({ aspect: e.target.value as Project['aspect'] })}
            disabled={!!project.torqueSource}
            className="w-auto bg-field border border-line rounded px-2 py-1 text-[11px] text-text outline-none focus:border-accent"
          >
            <option value="9:16">9:16 (Shorts/Reel)</option>
            <option value="16:9">16:9 (Landscape)</option>
            <option value="1:1">1:1 (Square)</option>
          </select>

          {onRenderVideo && (
            <button
              type="button"
              onClick={onRenderVideo}
              disabled={isRenderingVideo || (!!project.cartoon && (!cartoonReady || !cartoonVoiceReady))}
              className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-on-accent whitespace-nowrap text-[11px] font-bold px-3 py-1 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {isRenderingVideo
                ? `Rendering ${renderProgress ? `${renderProgress.percent}%` : '...'}`
                : project.cartoon ? 'Render MP4'
                : project.lastRenderUrl
                ? 'Re-generate Video'
                : 'Generate Video & Audio'}
            </button>
          )}
        </div>
      </div>

      {/* Live Render Progress Bar */}
      {isRenderingVideo && renderProgress && (
        <div className="px-4 py-2 bg-panel border-b border-line flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-text font-medium truncate pr-2">{renderProgress.message}</span>
            <span className="text-accent font-mono font-bold tabular-nums">{renderProgress.percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-field rounded-full overflow-hidden">
            <div
              className="h-full om-brand-gradient transition-all duration-300"
              style={{ width: `${Math.max(2, renderProgress.percent)}%` }}
            />
          </div>
        </div>
      )}

      {/* Render Error / Warning Banner */}
      {renderError && (
        <div role="alert" className="px-4 py-2 bg-red-500/10 border-b border-red-500/30 flex items-center justify-between gap-2 text-[11px] text-red-300">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-none" />
            <span className="break-words min-w-0">{renderError}</span>
          </div>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss render message"
              className="p-0.5 rounded hover:bg-red-500/20 text-red-300 flex-none"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Viewport Screen */}
      <div className="viewport studio-viewport flex-1 flex items-center justify-center min-h-0 relative" data-aspect={project.aspect}>
        {/* Rendered MP4 Video Mode */}
        {previewMode === 'rendered' && project.lastRenderUrl ? (
          <div
            className="studio-frame relative rounded-xl overflow-hidden shadow-2xl bg-black border border-line flex flex-col justify-center items-center"
          >
            <video
              controls
              autoPlay
              loop
              playsInline
              src={project.lastRenderUrl}
              className="w-full h-full object-contain"
            />
            <div className="absolute top-3 right-3 flex items-center gap-2 z-10 pointer-events-auto">
              <a
                href={project.lastRenderUrl}
                download={project.lastRenderFilename || 'rendered_video.mp4'}
                className="bg-black/75 hover:bg-black text-white text-[11px] font-bold py-1 px-2.5 rounded-lg border border-white/20 backdrop-blur-md flex items-center gap-1 shadow-lg transition-all"
              >
                <Download className="w-3 h-3" /> Download MP4
              </a>
            </div>
          </div>
        ) : project.cartoon ? (
          cartoonReady
            ? <CartoonPreview project={project} duration={duration} currentTime={currentTime} sidecarUrl={sidecarUrl} />
            : <div className="scene-stage-empty">
                <FileJson className="text-accent" aria-hidden="true" />
                <h2>Add your scenes</h2>
                <p>Paste scene JSON from Claude or let Antigravity direct the shots from your script.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="primary" onClick={onPasteSceneJson} disabled={isRenderingVideo || isDirectingScenes}>Paste scene JSON</button>
                  <button type="button" onClick={onOpenSceneTools}>Antigravity tools</button>
                </div>
              </div>
        ) : (
          /* Animated Template / Storyboard Preview Mode */
          <div
            data-style={project.style}
            style={{
              backgroundImage: currentCue?.ai_bg ? `url("${currentCue.ai_bg}")` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className={`studio-frame video rounded-xl shadow-2xl relative overflow-hidden flex flex-col items-center justify-between p-6 text-center border border-line/30 ${
              currentCue?.ai_bg
                ? 'text-white'
                : project.style === 'stick'
                ? 'bg-gradient-to-b from-[#181b24] to-[#0c0d12] text-[#ff7043]'
                : project.style === 'folk'
                ? 'bg-gradient-to-br from-[#d3b88f] to-[#7c523a] text-white'
                : project.style === 'noir'
                ? 'bg-[radial-gradient(circle,#694144,#141318_65%)] text-white'
                : 'bg-gradient-to-br from-[#1b1c24] to-[#0a0a0f] text-white'
            }`}
          >
            {/* Dark overlay when AI background is active for readable text */}
            {currentCue?.ai_bg && (
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/75 pointer-events-none" />
            )}

            {/* Header Tag */}
            <div className="w-full flex justify-between items-center text-[10px] text-muted uppercase tracking-wider font-semibold opacity-85 z-10">
              <span className="flex items-center gap-1.5 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded border border-white/10 text-white">
                {currentCue?.ai_bg
                  ? '✨ AI Background Scene'
                  : currentCue?.environment && currentCue.environment !== 'auto'
                  ? `📍 ${currentCue.environment}`
                  : currentStyle.name}
              </span>
              <span className="bg-black/50 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/10 text-white">
                {project.aspect}
              </span>
            </div>

            {/* Center Artwork */}
            <div className="artwork flex-1 w-full flex items-center justify-center py-4 z-10">
              {project.style === 'stick' ? (
                <StickmanPreview t={currentTime} speaking={isPlaying} />
              ) : (
                <span className="text-6xl drop-shadow-md select-none">{currentStyle.icon}</span>
              )}
            </div>

            <div className="studio-preview-copy">
              {currentCue?.title && <div className="videotitle">{currentCue.title}</div>}
              {isSubtitleActive && <div className="subtitle">{currentCue?.text}</div>}
            </div>
          </div>
        )}
      </div>

      {/* Playbar Controls */}
      <div className="playbar h-12 bg-panel/70 border-t border-line/50 flex items-center justify-center gap-3 px-4 relative">
        <button
          onClick={onPrevScene}
          className="p-1.5 rounded-lg bg-button hover:bg-hover text-text transition-colors"
          title="Previous Scene"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          onClick={onTogglePlay}
          className="p-2 rounded-lg bg-accent text-on-accent font-bold hover:bg-accent-hover transition-colors shadow-sm"
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
        </button>

        <button
          onClick={onNextScene}
          className="p-1.5 rounded-lg bg-button hover:bg-hover text-text transition-colors"
          title="Next Scene"
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <small className="clock text-muted font-mono text-[11px] whitespace-nowrap">
          {formatTime(currentTime)} / {formatTime(duration)}
        </small>
      </div>
    </section>
  );
};
