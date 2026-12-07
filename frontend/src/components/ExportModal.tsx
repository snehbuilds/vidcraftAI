import React, { useState } from 'react';
import { Project } from '../types';
import { RenderOptions, RenderProgress } from '../videoGeneration';
import { X, Sparkles, Download } from 'lucide-react';

interface ExportModalProps {
  project: Project;
  onClose: () => void;
  onRenderVideo: (options: RenderOptions) => Promise<boolean>;
  progress?: RenderProgress | null;
  error?: string;
  isRendering: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  onClose,
  onRenderVideo,
  isRendering,
  progress,
  error,
}) => {
  const [quality, setQuality] = useState<RenderOptions['quality']>('1080p');
  const [fps, setFps] = useState<RenderOptions['fps']>(30);

  const duration = project.cues.at(-1)?.end || 0;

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
      text += `${formatTimestamp(c.start)} --> ${formatTimestamp(c.end)}\n${project.cartoon ? c.caption ?? c.text : c.text}\n\n`;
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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-panel border border-line rounded-2xl w-full max-w-[520px] p-6 flex flex-col gap-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <h2 className="text-xl font-bold text-text">Export video</h2>
          <button onClick={onClose} className="p-1 rounded-lg text-muted hover:text-text hover:bg-hover">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-field border border-line flex flex-col gap-2">
          <div className="flex justify-between items-start">
            <div>
              <strong className="text-base font-bold text-text block">{project.name}</strong>
              <small className="text-muted text-xs block mt-0.5">
                {project.aspect} · {duration.toFixed(1)}s · {project.cues.length} scenes
              </small>
            </div>
            <span className="text-xs font-semibold text-accent bg-selected px-2.5 py-1 rounded-md">
              {project.cartoon ? 'Cartoon' : project.style}
            </span>
          </div>

        </div>

        {!project.torqueSource && <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted block mb-1">Resolution</label>
            <select
              aria-label="Resolution"
              disabled={isRendering}
              value={quality}
              onChange={(e) => setQuality(e.target.value as RenderOptions['quality'])}
              className="w-full bg-field border border-line rounded-lg p-2 text-xs text-text outline-none focus:border-accent"
            >
              <option value="1080p">1080p (Full HD)</option>
              <option value="720p">720p (Fast)</option>
              <option value="4K">4K (Ultra HD)</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-muted block mb-1">Frame rate</label>
            <select
              aria-label="Frame rate"
              disabled={isRendering}
              value={fps}
              onChange={(e) => setFps(e.target.value === '60' ? 60 : 30)}
              className="w-full bg-field border border-line rounded-lg p-2 text-xs text-text outline-none focus:border-accent"
            >
              <option value="30">30 FPS</option>
              <option value="60">60 FPS</option>
            </select>
          </div>
        </div>}
        {progress && <p role="status" className="text-sm text-muted">{progress.percent}% · {progress.message}</p>}
        {error && <p role="alert" className="text-sm text-red-400 break-words">{error}</p>}

        <div className="flex items-center justify-between pt-3 border-t border-line/60">
          <div className="flex gap-2">
            <button
              onClick={() => downloadSubs(false)}
              className="px-3 py-1.5 rounded-lg bg-button hover:bg-hover text-text text-xs flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> SRT
            </button>
            <button
              onClick={() => downloadSubs(true)}
              className="px-3 py-1.5 rounded-lg bg-button hover:bg-hover text-text text-xs flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> VTT
            </button>
          </div>

          <button
            onClick={async () => {
              if (await onRenderVideo({ quality, fps })) onClose();
            }}
            disabled={isRendering}
            className="primary px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isRendering ? 'Rendering...' : '🚀 Render & Export MP4'}
          </button>
        </div>
      </div>
    </div>
  );
};
