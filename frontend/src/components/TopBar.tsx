import React from 'react';
import { Plus, ArrowUpRight } from 'lucide-react';
import { isTauri } from '@tauri-apps/api/core';

interface TopBarProps {
  page: string;
  projectName: string;
  onNewProject: () => void;
  onExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  page,
  projectName,
  onNewProject,
  onExport,
}) => {
  return (
    <header className={`top app-top border-b border-line bg-chrome select-none ${isTauri() ? 'app-top-native' : ''}`}>
      <div className="brand flex items-center gap-2 font-bold tracking-tight text-[15px]">
        <span className="w-6 h-6 rounded-md om-brand-gradient flex items-center justify-center text-[#041318] text-xs font-black shadow-sm">
          ▶
        </span>
        <span className="text-text">
          Vid<b className="text-accent font-bold">Craft</b>
        </span>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-field border border-line text-muted font-medium">
          Studio
        </span>
      </div>

      <div className="app-top-title text-text text-xs font-medium truncate" title={page === 'studio' ? projectName : undefined}>
        {page === 'studio' ? projectName : page === 'home' ? 'Projects' : page === 'export' ? 'Exports' : page.charAt(0).toUpperCase() + page.slice(1)}
      </div>

      {page === 'studio' && (
        <div className="flex-none">
          <button
            onClick={onExport}
            className="bg-button hover:bg-hover border border-line text-text text-[12px] rounded-md px-2.5 py-1.5 transition-colors flex items-center gap-1"
          >
            Export <ArrowUpRight className="w-3.5 h-3.5 text-muted" />
          </button>
        </div>
      )}

      <button
        onClick={onNewProject}
        aria-label="New project"
        className="flex items-center gap-1.5 bg-button hover:bg-hover border border-line text-text font-semibold text-[12px] flex-none rounded-md px-3 py-1.5 transition-colors"
      >
        <Plus className="w-3.5 h-3.5 text-accent" />
        <span className="app-top-new-label">New project</span>
      </button>
    </header>
  );
};
