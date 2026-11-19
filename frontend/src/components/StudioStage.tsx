import React from 'react';
import { Project, Cue, StyleOption } from '../types';
import { STYLES } from '../constants';
import { StickmanPreview } from './StickmanPreview';
import { SkipBack, Play, Pause, SkipForward } from 'lucide-react';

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
}) => {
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
        <small className="text-muted text-[11px] font-bold tracking-wider">PREVIEW</small>
        <select
          value={project.aspect}
          onChange={(e) => onUpdateProject({ aspect: e.target.value as any })}
          className="bg-field border border-line rounded px-2 py-1 text-[11px] text-text outline-none focus:border-accent"
        >
          <option value="9:16">9:16</option>
          <option value="16:9">16:9</option>
          <option value="1:1">1:1</option>
        </select>
      </div>

      {/* Viewport Screen */}
      <div className="viewport flex-1 flex items-center justify-center p-6 min-h-0">
        <div
          data-style={project.style}
          style={{
            aspectRatio: project.aspect.replace(':', ' / '),
            width: project.aspect === '9:16' ? 'auto' : '100%',
            height: project.aspect === '9:16' ? '100%' : 'auto',
            maxHeight: '100%',
            maxWidth: '100%',
          }}
          className={`video rounded-xl shadow-2xl relative overflow-hidden flex flex-col items-center justify-between p-6 text-center border border-line/30 transition-all ${
            project.style === 'stick'
              ? 'bg-gradient-to-b from-[#181b24] to-[#0c0d12] text-[#ff7043]'
              : project.style === 'folk'
              ? 'bg-gradient-to-br from-[#d3b88f] to-[#7c523a] text-white'
              : project.style === 'noir'
              ? 'bg-[radial-gradient(circle,#694144,#141318_65%)] text-white'
              : 'bg-gradient-to-br from-[#1b1c24] to-[#0a0a0f] text-white'
          }`}
        >
          {/* Header Tag */}
          <div className="w-full flex justify-between items-center text-[10px] text-muted uppercase tracking-wider font-semibold opacity-75">
            <span>{currentStyle.name}</span>
            <span>{project.aspect}</span>
          </div>

          {/* Center Artwork */}
          <div className="artwork flex-1 w-full flex items-center justify-center py-4">
            {project.style === 'stick' ? (
              <StickmanPreview t={currentTime} speaking={isPlaying} />
            ) : (
              <span className="text-6xl drop-shadow-md select-none">{currentStyle.icon}</span>
            )}
          </div>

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
