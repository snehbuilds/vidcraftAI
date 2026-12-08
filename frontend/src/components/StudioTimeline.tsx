import React, { useEffect, useRef, useState } from 'react';
import { Scissors, Undo2, Redo2, ZoomIn, Music } from 'lucide-react';
import { Cue } from '../types';
import { Button } from './ui/Button';

interface StudioTimelineProps {
  cues: Cue[];
  selectedCueIdx: number;
  currentTime: number;
  duration: number;
  hasAudio: boolean;
  audioSourceUrl?: string;
  bgmName?: string;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onSplitAtPlayhead?: () => void;
  onTrimCue?: (idx: number, start: number, end: number) => void;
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
  audioSourceUrl,
  bgmName,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onSplitAtPlayhead,
  onTrimCue,
  onSelectCue,
  onScrub,
  onOpenScriptModal,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [trimState, setTrimState] = useState<{
    idx: number;
    edge: 'left' | 'right';
    originX: number;
    origStart: number;
    origEnd: number;
  } | null>(null);

  // Extract real waveform peaks from audio/video URL via Web Audio API
  useEffect(() => {
    if (!audioSourceUrl) {
      setPeaks(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch(audioSourceUrl, { signal: controller.signal });
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(buf);
        const channel = decoded.getChannelData(0);
        const barCount = 140;
        const blockSize = Math.max(1, Math.floor(channel.length / barCount));
        const extracted: number[] = [];
        let maxPeak = 0.01;
        for (let i = 0; i < barCount; i++) {
          let sum = 0;
          const start = i * blockSize;
          for (let j = 0; j < blockSize && start + j < channel.length; j += 8) {
            sum += Math.abs(channel[start + j]);
          }
          const avg = sum / Math.max(1, Math.ceil(blockSize / 8));
          if (avg > maxPeak) maxPeak = avg;
          extracted.push(avg);
        }
        await ctx.close().catch(() => {});
        if (!cancelled) {
          setPeaks(extracted.map((v) => Math.max(0.12, Math.min(1, v / maxPeak))));
        }
      } catch {
        if (!cancelled) setPeaks(null);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [audioSourceUrl]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const safeDuration = Math.max(1, duration);
  const playheadPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  const scrubFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    onScrub(Math.round(ratio * safeDuration * 20) / 20);
  };

  const handleTrimMove = (clientX: number) => {
    if (!trimState || !trackRef.current || !onTrimCue) return;
    const rect = trackRef.current.getBoundingClientRect();
    const deltaSec = ((clientX - trimState.originX) / Math.max(1, rect.width)) * safeDuration;
    if (trimState.edge === 'left') {
      const nextStart = Math.max(
        0,
        Math.min(trimState.origEnd - 0.4, Math.round((trimState.origStart + deltaSec) * 10) / 10),
      );
      onTrimCue(trimState.idx, nextStart, trimState.origEnd);
    } else {
      const nextEnd = Math.max(
        trimState.origStart + 0.4,
        Math.round((trimState.origEnd + deltaSec) * 10) / 10,
      );
      onTrimCue(trimState.idx, trimState.origStart, nextEnd);
    }
  };

  const waveformBars = peaks || Array.from({ length: 120 }, (_, i) =>
    hasAudio ? 0.2 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.21)) * 0.8 : 0.12,
  );

  return (
    <section className="timeline border-t border-line bg-panel px-4 py-3 flex flex-col justify-between select-none">
      {/* NLE Toolbar */}
      <div className="sectionhead flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-3">
          <h3 className="text-[13px] font-bold">Timeline</h3>
          <span className="font-mono tabular-nums text-[11px] text-accent font-semibold">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
          <div className="flex items-center gap-1 border-l border-line pl-2.5">
            <Button
              variant="ghost"
              size="icon"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Cmd+Z)"
              aria-label="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Cmd+Shift+Z)"
              aria-label="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </Button>
            {onSplitAtPlayhead && (
              <Button
                variant="outline"
                size="sm"
                onClick={onSplitAtPlayhead}
                title="Split scene at playhead (S)"
                className="ml-1"
              >
                <Scissors className="w-3 h-3" />
                Split
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted">
            <ZoomIn className="w-3.5 h-3.5" />
            <input
              type="range"
              aria-label="Timeline zoom"
              min={1}
              max={4}
              step={0.25}
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value) || 1)}
              className="w-20 accent-[var(--accent)] cursor-pointer"
            />
            <span className="font-mono tabular-nums w-7">{zoom}×</span>
          </div>
          <small className="hidden md:block text-muted text-[11px]">30 FPS</small>
          <Button onClick={onOpenScriptModal} size="sm" variant="outline" className="text-[11px]">
            Captions
          </Button>
        </div>
      </div>

      {/* Multi-Track Area */}
      <div className="tracks flex flex-1 gap-3 min-h-0">
        {/* Track Labels */}
        <div className="tracklabel w-[112px] flex-none flex flex-col justify-around text-[11px] text-muted font-medium py-1">
          <span>▣ Visual ({cues.length})</span>
          <span className="text-[10px]">¶ Captions</span>
          <span>
            ⌁ Audio{' '}
            {hasAudio ? (
              <b className="text-accent">● Synced</b>
            ) : (
              <small className="opacity-60">○ None</small>
            )}
          </span>
          {bgmName && (
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 truncate">
              <Music className="w-3 h-3 flex-none" />
              <span className="truncate">{bgmName}</span>
            </span>
          )}
        </div>

        {/* Scrollable Zoomed Track Container */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden min-w-0">
          <div
            ref={trackRef}
            style={{ width: `${zoom * 100}%` }}
            onPointerDown={(e) => {
              setIsScrubbing(true);
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              scrubFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (trimState) handleTrimMove(e.clientX);
              else if (isScrubbing) scrubFromClientX(e.clientX);
            }}
            onPointerUp={(e) => {
              if (trimState) {
                setTrimState(null);
              }
              if (isScrubbing) {
                setIsScrubbing(false);
              }
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {}
            }}
            className="trackarea relative flex flex-col justify-between h-full py-1 cursor-ew-resize"
          >
            {/* Visual Clips Track with Trim Handles */}
            <div className="relative h-[40px] w-full">
              {cues.map((c, i) => {
                const leftPct = (c.start / safeDuration) * 100;
                const widthPct = Math.max(1.5, ((c.end - c.start) / safeDuration) * 100);
                const isSelected = i === selectedCueIdx;

                return (
                  <div
                    key={i}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onSelectCue(i)}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`clip absolute top-0 bottom-0 rounded-md px-2 py-1 text-[11px] truncate cursor-pointer transition-colors border group ${
                      isSelected
                        ? 'border-accent bg-selected text-text ring-1 ring-accent font-semibold z-[2]'
                        : 'border-line bg-field hover:bg-hover text-muted hover:text-text z-[1]'
                    }`}
                  >
                    {/* Left Trim Handle */}
                    {onTrimCue && (
                      <div
                        title="Drag to trim start"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          trackRef.current?.setPointerCapture(e.pointerId);
                          setTrimState({
                            idx: i,
                            edge: 'left',
                            originX: e.clientX,
                            origStart: c.start,
                            origEnd: c.end,
                          });
                        }}
                        className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-accent/70 rounded-l"
                      />
                    )}
                    <strong className="block text-[9px] opacity-75 leading-none">{i + 1}</strong>
                    <span className="truncate block leading-tight mt-0.5">{c.title || c.text}</span>
                    {/* Right Trim Handle */}
                    {onTrimCue && (
                      <div
                        title="Drag to trim end"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          trackRef.current?.setPointerCapture(e.pointerId);
                          setTrimState({
                            idx: i,
                            edge: 'right',
                            originX: e.clientX,
                            origStart: c.start,
                            origEnd: c.end,
                          });
                        }}
                        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-accent/70 rounded-r"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Captions Track */}
            <div className="relative h-[18px] w-full pointer-events-none">
              {cues.map((c, i) => {
                const leftPct = (c.start / safeDuration) * 100;
                const widthPct = Math.max(1.5, ((c.end - c.start) / safeDuration) * 100);
                return (
                  <div
                    key={i}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className="absolute top-0 bottom-0 rounded bg-accent/15 border border-accent/30 px-1.5 text-[9px] text-accent truncate flex items-center"
                  >
                    {c.caption || c.text}
                  </div>
                );
              })}
            </div>

            {/* Real Audio Waveform Track */}
            <div className="wave flex items-center gap-[2px] h-[30px] w-full px-0.5 pointer-events-none">
              {waveformBars.map((amp, i) => {
                const barPct = (i / waveformBars.length) * 100;
                const passed = barPct <= playheadPercent;
                return (
                  <i
                    key={i}
                    style={{ height: `${Math.max(3, Math.round(amp * 26))}px` }}
                    className={`flex-1 rounded-full ${
                      hasAudio ? (passed ? 'bg-accent' : 'bg-accent/35') : 'bg-muted/20'
                    }`}
                  />
                );
              })}
            </div>

            {/* Playhead Marker */}
            <div
              className="playhead absolute top-0 bottom-0 w-[2px] bg-accent z-10 pointer-events-none shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              style={{ left: `${playheadPercent}%` }}
            >
              <div className="w-2.5 h-2.5 bg-accent rounded-sm rotate-45 -ml-[4px] -mt-[3px] shadow-sm" />
            </div>

            {/* Ruler */}
            <div className="ruler flex justify-between items-center text-[10px] text-muted font-mono tabular-nums pt-1 border-t border-line/60 pointer-events-none">
              <span>00:00</span>
              <span>{formatTime(safeDuration * 0.25)}</span>
              <span>{formatTime(safeDuration * 0.5)}</span>
              <span>{formatTime(safeDuration * 0.75)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
