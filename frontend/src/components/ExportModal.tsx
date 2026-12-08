import React, { useState } from 'react';
import { Project } from '../types';
import { hasCurrentVoiceover, RenderOptions, RenderProgress } from '../videoGeneration';
import { hasCurrentCartoonPlan } from '../cartoon';
import {
  X,
  Sparkles,
  Download,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  ArrowRight,
} from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Label } from './ui/Label';
import { Select } from './ui/Input';
import { Progress } from './ui/Progress';

interface ExportModalProps {
  project: Project;
  onClose: () => void;
  onRenderVideo: (options: RenderOptions) => Promise<boolean>;
  onGenerateVoice?: () => Promise<boolean>;
  isGeneratingVoice?: boolean;
  onOpenStudioVisual?: () => void;
  progress?: RenderProgress | null;
  error?: string;
  isRendering: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  onClose,
  onRenderVideo,
  onGenerateVoice,
  isGeneratingVoice = false,
  onOpenStudioVisual,
  isRendering,
  progress,
  error,
}) => {
  const [quality, setQuality] = useState<RenderOptions['quality']>('1080p');
  const [fps, setFps] = useState<RenderOptions['fps']>(30);
  const [preset, setPreset] = useState<'shorts' | 'reels' | 'youtube' | '4k'>(
    project.aspect === '16:9' ? 'youtube' : 'shorts',
  );

  const applyPreset = (id: 'shorts' | 'reels' | 'youtube' | '4k') => {
    setPreset(id);
    if (id === '4k') {
      setQuality('4K');
      setFps(60);
    } else if (id === 'reels') {
      setQuality('1080p');
      setFps(60);
    } else {
      setQuality('1080p');
      setFps(30);
    }
  };

  const duration = project.cues.at(-1)?.end || 0;
  const hasScenes = project.cues.length > 0;
  const voiceReady = hasCurrentVoiceover(project);
  const cartoonPlanReady = !project.cartoon || hasCurrentCartoonPlan(project);
  const canRender =
    hasScenes &&
    (!project.cartoon || (voiceReady && cartoonPlanReady)) &&
    !isRendering &&
    !isGeneratingVoice;

  const downloadSubs = (isVtt: boolean) => {
    const ext = isVtt ? 'vtt' : 'srt';
    let text = isVtt ? 'WEBVTT\n\n' : '';
    project.cues.forEach((c, i) => {
      if (!isVtt) text += `${i + 1}\n`;
      const formatTimestamp = (s: number) => {
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = Math.floor(s % 60);
        const ms = Math.floor((s % 1) * 1000);
        const delim = isVtt ? '.' : ',';
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}${delim}${String(ms).padStart(3, '0')}`;
      };
      text += `${formatTimestamp(c.start)} --> ${formatTimestamp(c.end)}\n${project.cartoon ? (c.caption ?? c.text) : c.text}\n\n`;
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `captions.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-[560px] rounded-xl border border-line bg-panel shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line bg-field/40 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
              <span>Pipeline</span>
              <span>/</span>
              <span className="text-text">Export Video</span>
            </div>
            <h2 className="text-base font-bold text-text mt-0.5">Render &amp; Export MP4</h2>
          </div>
          <Button onClick={onClose} variant="ghost" size="icon" aria-label="Close export dialog">
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Project Summary */}
          <div className="p-4 rounded-lg bg-field border border-line flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-text truncate">{project.name}</div>
              <div className="text-[11px] text-muted font-mono tabular-nums mt-0.5">
                {project.aspect} · {duration.toFixed(1)}s · {project.cues.length} scenes
              </div>
            </div>
            <Badge variant="accent" className="flex-none">
              {project.cartoon ? 'Cartoon' : project.style}
            </Badge>
          </div>

          {/* Pre-Flight Readiness Checklist */}
          <div className="rounded-lg border border-line bg-field/40 divide-y divide-line overflow-hidden">
            <div className="px-4 py-2 bg-field/60 text-[10px] font-semibold uppercase tracking-wider text-muted">
              Pre-Flight Readiness
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {hasScenes ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-none" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-none" />
                )}
                <span className="text-text">Timeline Scenes</span>
              </div>
              <span className="text-[11px] font-mono text-muted">
                {hasScenes ? `${project.cues.length} ready` : 'Add a scene first'}
              </span>
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {voiceReady || !project.cartoon ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-none" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-none" />
                )}
                <span className="text-text">Voiceover Audio</span>
              </div>
              {voiceReady ? (
                <span className="text-[11px] font-mono text-emerald-500">
                  Synced ({(project.duration || duration).toFixed(1)}s)
                </span>
              ) : project.cartoon && onGenerateVoice ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isGeneratingVoice || !hasScenes}
                  onClick={onGenerateVoice}
                >
                  <Volume2 className="w-3 h-3" />
                  {isGeneratingVoice ? 'Generating...' : 'Generate Voiceover'}
                </Button>
              ) : (
                <span className="text-[11px] text-muted">Auto-generated on render</span>
              )}
            </div>

            {project.cartoon && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {cartoonPlanReady ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-none" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-none" />
                  )}
                  <span className="text-text">Cartoon Scene Plan</span>
                </div>
                {cartoonPlanReady ? (
                  <span className="text-[11px] font-mono text-emerald-500">Ready</span>
                ) : (
                  <Button variant="outline" size="sm" onClick={onOpenStudioVisual}>
                    Direct in Studio
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Platform Presets & Quality */}
          {!project.torqueSource && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Platform Export Preset (-14 LUFS Loudness)</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'shorts', label: 'YT Shorts', sub: '1080p · 30' },
                      { id: 'reels', label: 'Reels/TikTok', sub: '1080p · 60' },
                      { id: 'youtube', label: 'YouTube HD', sub: '1080p · 30' },
                      { id: '4k', label: 'Master 4K', sub: '4K · 60' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isRendering}
                      onClick={() => applyPreset(p.id)}
                      className={`p-2 rounded-md border text-center transition-colors ${
                        preset === p.id
                          ? 'border-accent bg-selected text-text font-semibold'
                          : 'border-line bg-field text-muted hover:text-text hover:bg-hover'
                      }`}
                    >
                      <div className="text-[11px] text-text">{p.label}</div>
                      <div className="text-[9px] font-mono text-muted mt-0.5">{p.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="export-quality">Resolution</Label>
                  <Select
                    id="export-quality"
                    aria-label="Resolution"
                    disabled={isRendering}
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as RenderOptions['quality'])}
                  >
                    <option value="1080p">1080p (Full HD)</option>
                    <option value="720p">720p (Fast)</option>
                    <option value="4K">4K (Ultra HD)</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="export-fps">Frame Rate</Label>
                  <Select
                    id="export-fps"
                    aria-label="Frame rate"
                    disabled={isRendering}
                    value={fps}
                    onChange={(e) => setFps(e.target.value === '60' ? 60 : 30)}
                  >
                    <option value="30">30 FPS</option>
                    <option value="60">60 FPS</option>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Render Progress */}
          {progress && (
            <div className="flex flex-col gap-2" role="status">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text font-medium">{progress.message}</span>
                <span className="font-mono tabular-nums text-accent font-semibold">
                  {Math.round(progress.percent)}%
                </span>
              </div>
              <Progress value={progress.percent} />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400 break-words"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-line bg-field/40 flex items-center justify-between gap-3">
          <div className="flex gap-2">
            <Button onClick={() => downloadSubs(false)} variant="outline" size="sm">
              <Download className="w-3 h-3" /> SRT
            </Button>
            <Button onClick={() => downloadSubs(true)} variant="outline" size="sm">
              <Download className="w-3 h-3" /> VTT
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {isRendering && (
              <Button variant="outline" size="md" onClick={onClose}>
                Run in Background
              </Button>
            )}
            <Button
              onClick={async () => {
                if (await onRenderVideo({ quality, fps })) onClose();
              }}
              disabled={!canRender}
              variant="primary"
              size="md"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isRendering ? 'Rendering...' : 'Render & Export MP4'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
