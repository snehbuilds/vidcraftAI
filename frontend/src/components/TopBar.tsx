import React from 'react';
import { Sparkles, Video } from 'lucide-react';

interface TopBarProps {
  page: string;
  projectName: string;
  onNewProject: () => void;
  onExport: () => void;
  onRenderVideo?: () => void;
  isRenderingVideo?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  page,
  projectName,
  onNewProject,
  onExport,
  onRenderVideo,
  isRenderingVideo,
}) => {
  return (
    <header className="top h-[52px] flex items-center gap-[18px] pl-[82px] pr-[18px] border-b border-line bg-chrome select-none">
      <div className="brand flex items-center gap-2.5 font-bold tracking-tight text-[17px]">
        <img
          src="assets/logo_mark.png"
          alt="VidCraft"
          className="w-6 h-6 rounded object-cover shadow-[0_2px_8px_rgba(183,160,250,0.3)]"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
        <span>
          Vid<b className="text-accent font-bold">Craft</b>
        </span>
      </div>

      <div className="flex-1" />

      <span className="text-muted text-[13px] font-medium">
        {page === 'studio' ? projectName : page.charAt(0).toUpperCase() + page.slice(1)}
      </span>

      <div className="flex-1" />

      <small className="text-[#10b981] text-[11px] font-medium flex items-center gap-1.5">
        <i className="w-1.5 h-1.5 rounded-full bg-[#10b981] inline-block" />
        Hardware Engine Ready
      </small>

      {page === 'studio' && (
        <div className="flex items-center gap-2">
          {onRenderVideo && (
            <button
              onClick={onRenderVideo}
              disabled={isRenderingVideo}
              className="flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-on-accent font-bold text-[13px] rounded-lg px-3.5 py-1.5 transition-colors shadow-sm disabled:opacity-50"
            >
              <Video className="w-3.5 h-3.5" />
              {isRenderingVideo ? 'Generating Audio & Video...' : '🎬 Generate Video & Audio'}
            </button>
          )}
          <button
            onClick={onExport}
            className="bg-button hover:bg-hover text-text text-[13px] rounded-lg px-3 py-1.5 transition-colors"
          >
            Export ↗
          </button>
        </div>
      )}

      <button
        onClick={onNewProject}
        className="primary flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-on-accent font-bold text-[13px] rounded-lg px-3.5 py-1.5 transition-colors shadow-sm"
      >
        <Sparkles className="w-3.5 h-3.5" />
        New project
      </button>
    </header>
  );
};
