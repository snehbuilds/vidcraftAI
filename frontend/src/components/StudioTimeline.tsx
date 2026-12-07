import React from 'react';
import { Cue } from '../types';

interface StudioTimelineProps {
  cues: Cue[];
  selectedCueIdx: number;
  currentTime: number;
  duration: number;
  hasAudio: boolean;
  onSelectCue: (idx: number) => void;
  onScrub: (time: number) => void;
  onOpenScriptModal: () => void;
}

export const StudioTimeline: React.FC<StudioTimelineProps> = ({
  cues,
  selectedCueIdx,
  currentTime,
  duration,
  hasAudio,
  onSelectCue,
  onScrub,
  onOpenScriptModal,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const safeDuration = Math.max(1, duration);
  const playheadPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <section className="timeline border-t border-line bg-panel p-4 flex flex-col justify-between select-none">
      <div className="sectionhead flex items-center justify-between mb-2">
        <h3 className="text-[14px] font-bold">Timeline</h3>
        <div className="flex items-center gap-3">
          <small className="hidden sm:block text-muted text-[11px]">30 FPS</small>
          <button
            onClick={onOpenScriptModal}
            className="text-[11px] bg-button hover:bg-hover px-2.5 py-1 rounded-md text-text transition-colors"
          >
            Captions
          </button>
        </div>
      </div>

      <div className="tracks flex flex-1 gap-3 min-h-0">
        {/* Track Labels */}
        <div className="tracklabel w-[110px] flex flex-col justify-around text-[11px] text-muted font-medium py-1">
          <span>▣ Visual ({cues.length})</span>
          <span>
            ⌁ Voice{' '}
            {hasAudio ? (
              <b className="text-accent">● Synced</b>
            ) : (
              <small className="opacity-60">○ No audio</small>
            )}
          </span>
        </div>

        {/* Track Area */}
        <div className="trackarea flex-1 relative flex flex-col justify-around py-1 overflow-hidden">
          {/* Cues Clips */}
          <div className="clips flex gap-1 h-[42px] w-full">
            {cues.map((c, i) => {
              const cueDur = Math.max(0.1, c.end - c.start);
              const flexVal = cueDur / safeDuration;
              const isSelected = i === selectedCueIdx;

              return (
                <div
                  key={i}
                  onClick={() => onSelectCue(i)}
                  style={{ flex: flexVal }}
                  className={`clip rounded-md p-1.5 text-[11px] truncate cursor-pointer transition-all border ${
                    isSelected
                      ? 'border-accent bg-selected text-text ring-1 ring-accent font-semibold'
                      : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                  }`}
                >
                  <strong className="block text-[10px] opacity-75">{i + 1}</strong>
                  <span className="truncate block">{c.title || c.text}</span>
                </div>
              );
            })}
          </div>

          {/* Voice Waveform Track */}
          <div className="wave flex items-center gap-[2px] h-[36px] w-full px-1">
            {Array.from({ length: 90 }, (_, i) => {
              const height = hasAudio
                ? 6 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.21)) * 24
                : 4;
              return (
                <i
                  key={i}
                  style={{ height: `${height}px` }}
                  className={`flex-1 rounded-full transition-all ${
                    hasAudio ? 'bg-accent/80' : 'bg-muted/20'
                  }`}
                />
              );
            })}
          </div>

          {/* Playhead Marker */}
          <div
            className="playhead absolute top-0 bottom-0 w-[1.5px] bg-accent z-10 pointer-events-none transition-all duration-75 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
            style={{ left: `${playheadPercent}%` }}
          >
            <div className="w-2.5 h-2.5 bg-accent rounded-sm rotate-45 -ml-[4.5px] -mt-[3px] shadow-sm" />
          </div>

          {/* Ruler */}
          <div className="ruler flex justify-between items-center text-[10px] text-muted font-mono pt-1.5 border-t border-line/60">
            <span>00:00</span>
            <span>{formatTime(safeDuration * 0.25)}</span>
            <span className="text-accent font-semibold">{formatTime(currentTime)}</span>
            <span>{formatTime(safeDuration * 0.75)}</span>
            <span>{formatTime(duration)}</span>
          </div>

          {/* Interactive Scrub Bar */}
          <input
            aria-label="Timeline position"
            type="range"
            min={0}
            max={duration || 1}
            step={0.05}
            value={currentTime}
            onChange={(e) => onScrub(parseFloat(e.target.value) || 0)}
            className="absolute bottom-0 left-0 right-0 opacity-0 cursor-ew-resize h-4 w-full"
          />
        </div>
      </div>
    </section>
  );
};
