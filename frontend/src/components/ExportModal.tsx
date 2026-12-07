import React, { useState } from 'react';
import { Project } from '../types';
import { RenderOptions, RenderProgress } from '../videoGeneration';
import { X, Sparkles, Download } from 'lucide-react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Select } from './ui/Input';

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
      <Card className="w-full max-w-[520px] p-6 flex flex-col gap-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <h2 className="text-xl font-bold text-text">Export video</h2>
          <Button onClick={onClose} variant="ghost" size="icon" aria-label="Close export dialog">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 rounded-xl bg-field border border-line flex flex-col gap-2">
          <div className="flex justify-between items-start">
            <div>
              <strong className="text-base font-bold text-text block">{project.name}</strong>
              <small className="text-muted text-xs block mt-0.5">
                {project.aspect} · {duration.toFixed(1)}s · {project.cues.length} scenes
              </small>
            </div>
            <Badge variant="accent" className="rounded-md px-2.5 py-1">
              {project.cartoon ? 'Cartoon' : project.style}
            </Badge>
          </div>

        </div>

        {!project.torqueSource && <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted block mb-1">Resolution</label>
            <Select
              aria-label="Resolution"
              disabled={isRendering}
              value={quality}
              onChange={(e) => setQuality(e.target.value as RenderOptions['quality'])}
              className="text-xs"
            >
              <option value="1080p">1080p (Full HD)</option>
              <option value="720p">720p (Fast)</option>
              <option value="4K">4K (Ultra HD)</option>
            </Select>
          </div>

          <div>
            <label className="text-xs text-muted block mb-1">Frame rate</label>
            <Select
              aria-label="Frame rate"
              disabled={isRendering}
              value={fps}
              onChange={(e) => setFps(e.target.value === '60' ? 60 : 30)}
              className="text-xs"
            >
              <option value="30">30 FPS</option>
              <option value="60">60 FPS</option>
            </Select>
          </div>
        </div>}
        {progress && <p role="status" className="text-sm text-muted">{progress.percent}% · {progress.message}</p>}
        {error && <p role="alert" className="text-sm text-red-400 break-words">{error}</p>}

        <div className="flex items-center justify-between pt-3 border-t border-line/60">
          <div className="flex gap-2">
            <Button
              onClick={() => downloadSubs(false)}
              size="sm"
            >
              <Download className="w-3 h-3" /> SRT
            </Button>
            <Button
              onClick={() => downloadSubs(true)}
              size="sm"
            >
              <Download className="w-3 h-3" /> VTT
            </Button>
          </div>

          <Button
            onClick={async () => {
              if (await onRenderVideo({ quality, fps })) onClose();
            }}
            disabled={isRendering}
            variant="primary"
            size="lg"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isRendering ? 'Rendering...' : '🚀 Render & Export MP4'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

