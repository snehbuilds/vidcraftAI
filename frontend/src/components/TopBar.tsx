import React from 'react';
import { Plus, ArrowUpRight } from 'lucide-react';
import { isTauri } from '@tauri-apps/api/core';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

interface TopBarProps {
  page: string;
  projectName: string;
  canExport?: boolean;
  renderProgress?: { percent: number; message: string } | null;
  onNewProject: () => void;
  onExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  page,
  projectName,
  canExport = true,
  renderProgress,
  onNewProject,
  onExport,
}) => {
  return (
    <header className={`top app-top border-b border-line bg-chrome select-none ${isTauri() ? 'app-top-native' : ''}`}>
      <div className="brand flex items-center gap-2 font-bold tracking-tight text-[15px]">
        <span className="w-7 h-7 rounded-lg om-brand-gradient flex items-center justify-center text-[#041318] text-xs font-black shadow-sm">
          ▶
        </span>
        <span className="text-text">
          Vid<b className="text-accent font-bold">Craft</b>
        </span>
        <Badge variant="outline">Studio</Badge>
      </div>

      <div className="app-top-title text-text text-xs font-medium truncate" title={page === 'studio' ? projectName : undefined}>
        {page === 'studio' ? projectName : page === 'home' ? 'Projects' : page === 'export' ? 'Exports' : page.charAt(0).toUpperCase() + page.slice(1)}
      </div>

      {renderProgress && (
        <button
          type="button"
          onClick={onExport}
          className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-selected border border-accent/40 text-[11px] text-accent font-mono tabular-nums"
          title={renderProgress.message}
        >
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          <span>Rendering {Math.round(renderProgress.percent)}%</span>
        </button>
      )}

      {page === 'studio' && canExport && (
        <div className="flex-none">
          <Button
            onClick={onExport}
            size="sm"
            variant="outline"
          >
            Export <ArrowUpRight className="w-3.5 h-3.5 text-muted" />
          </Button>
        </div>
      )}

      <Button
        onClick={onNewProject}
        aria-label="New project"
        variant="primary"
        size="sm"
      >
        <Plus className="w-3.5 h-3.5 text-accent" />
        <span className="app-top-new-label">New project</span>
      </Button>
    </header>
  );
};

