import React, { useState, useEffect } from 'react';
import { Project, Cue, StyleOption } from '../types';
import { STYLES } from '../constants';
import { StickmanPreview } from './StickmanPreview';
import { SkipBack, Play, Pause, SkipForward, Video, Sparkles, Download, CheckCircle2 } from 'lucide-react';

interface StudioStageProps {
  project: Project;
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
}

export const StudioStage: React.FC<StudioStageProps> = ({
  project,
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
      <div className="stagebar h-10 px-4 flex items-center justify-between border-b border-line/40">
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
                ✏️ Template Preview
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
                🎬 Generated Video
              </button>
            </div>
          ) : (
            <small className="text-muted text-[11px] font-bold tracking-wider">
              STAGE PREVIEW (TEMPLATE)
            </small>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={project.aspect}
            onChange={(e) => onUpdateProject({ aspect: e.target.value as any })}
            disabled={!!project.torqueSource}
            className="bg-field border border-line rounded px-2 py-1 text-[11px] text-text outline-none focus:border-accent"
          >
            <option value="9:16">9:16 (Shorts/Reel)</option>
            <option value="16:9">16:9 (Landscape)</option>
            <option value="1:1">1:1 (Square)</option>
          </select>

          {onRenderVideo && (
            <button
              type="button"
              onClick={onRenderVideo}
              disabled={isRenderingVideo}
              className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-on-accent text-[11px] font-bold px-3 py-1 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {isRenderingVideo ? 'Generating Audio & Video...' : project.lastRenderUrl ? 'Re-generate Video' : '🎬 Generate Video & Audio'}
            </button>
          )}
        </div>
      </div>

      {/* Viewport Screen */}
      <div className="viewport flex-1 flex items-center justify-center p-6 min-h-0 relative">
        {/* Rendered MP4 Video Mode */}
        {previewMode === 'rendered' && project.lastRenderUrl ? (
          <div
            style={{
              aspectRatio: project.aspect.replace(':', ' / '),
              width: project.aspect === '9:16' ? 'auto' : '100%',
              height: project.aspect === '9:16' ? '100%' : 'auto',
              maxHeight: '100%',
              maxWidth: '100%',
            }}
            className="relative rounded-xl overflow-hidden shadow-2xl bg-black border border-line flex flex-col justify-center items-center"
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
        ) : (
          /* Animated Template / Storyboard Preview Mode */
          <div
            data-style={project.style}
            style={{
              aspectRatio: project.aspect.replace(':', ' / '),
              width: project.aspect === '9:16' ? 'auto' : '100%',
              height: project.aspect === '9:16' ? '100%' : 'auto',
              maxHeight: '100%',
              maxWidth: '100%',
              backgroundImage: currentCue?.ai_bg ? `url("${currentCue.ai_bg}")` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className={`video rounded-xl shadow-2xl relative overflow-hidden flex flex-col items-center justify-between p-6 text-center border border-line/30 transition-all ${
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

            {/* Helpful Banner when Audio is Ready but Video not yet Rendered */}
            {project.audioUrl && !project.lastRenderUrl && (
              <div className="absolute top-10 left-4 right-4 bg-accent/90 text-on-accent backdrop-blur-md py-1.5 px-3 rounded-lg text-[11px] font-semibold flex items-center justify-between shadow-lg">
                <span>🎵 Voiceover ready ({duration.toFixed(1)}s)</span>
                {onRenderVideo && (
                  <button
                    onClick={onRenderVideo}
                    disabled={isRenderingVideo}
                    className="bg-black/40 hover:bg-black/60 text-white font-bold px-2 py-0.5 rounded text-[10px] transition-colors"
                  >
                    {isRenderingVideo ? 'Rendering...' : 'Render Video →'}
                  </button>
                )}
              </div>
            )}

            {/* Scene Title */}
            <div className="videotitle text-lg font-bold tracking-tight mb-2 drop-shadow">
              {currentCue?.title || ''}
            </div>

            {/* Subtitle Card */}
            <div className="subtitle min-h-[44px] w-full max-w-[90%] bg-black/60 backdrop-blur-md rounded-lg py-2 px-3 text-[12px] font-medium leading-relaxed border border-white/10 shadow-lg flex items-center justify-center">
              {isSubtitleActive ? (
                <span className="text-white drop-shadow">{currentCue?.text}</span>
              ) : (
                <span className="text-white/40 italic">...</span>
              )}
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

        <small className="clock text-muted font-mono text-[11px] absolute right-4">
          {formatTime(currentTime)} / {formatTime(duration)}
        </small>
      </div>
    </section>
  );
};
