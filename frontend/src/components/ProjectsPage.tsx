import React from 'react';
import { Project } from '../types';
import { STYLES } from '../constants';
import { Plus, ArrowUpRight, Film } from 'lucide-react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';

interface ProjectsPageProps {
  projects: Project[];
  onOpenProject: (idx: number) => void;
  onNewProject: () => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  onOpenProject,
  onNewProject,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="h-full overflow-auto bg-bg select-none">
      <div className="max-w-[1140px] mx-auto px-8 py-9 flex flex-col gap-9">
        {/* Restrained Studio Header */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-line pb-7">
          <div className="max-w-[540px]">
            <h1 className="text-[32px] font-bold tracking-[-0.03em] leading-[1.15] text-text">
              Stories in motion.
            </h1>
            <p className="text-muted text-[13.5px] leading-relaxed mt-2.5">
              Write a script or import subtitles, assign character voices, and render frame-accurate reels locally with Apple Silicon hardware acceleration.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-none">
            <Button
              onClick={onNewProject}
              variant="primary"
              size="lg"
            >
              <Plus className="w-4 h-4 stroke-[2.2]" />
              New project
            </Button>
          </div>
        </section>

        {/* Projects Grid */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight text-text">
              Projects
            </h2>
            <span className="text-muted text-[12px] tabular-nums">
              {projects.length} {projects.length === 1 ? 'reel' : 'reels'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {projects.map((p, i) => {
              const styleOpt = STYLES.find((s) => s.id === p.style) || STYLES[0];
              const dur = p.cues.at(-1)?.end || 0;

              return (
                <Card
                  key={p.id || i}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenProject(i)}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onOpenProject(i); }}
                  className="group cursor-pointer overflow-hidden text-left transition-colors hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div
                    className="h-[152px] w-full flex items-center justify-center relative overflow-hidden bg-field border-b border-line"
                  >
                    {p.thumbnailUrl ? (
                      <img
                        src={p.thumbnailUrl}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted/70 group-hover:text-accent transition-colors">
                        <Film className="w-7 h-7 stroke-[1.5]" />
                        <span className="text-[11px] font-medium">{styleOpt.name}</span>
                      </div>
                    )}
                    <Badge variant="outline" className="absolute right-2.5 top-2.5 bg-chrome/90 font-mono text-text">
                      {p.aspect}
                    </Badge>
                  </div>

                  <div className="p-3.5 flex justify-between items-center w-full gap-2">
                    <div className="min-w-0">
                      <strong className="block text-[13px] font-semibold truncate text-text">
                        {p.name}
                      </strong>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted tabular-nums">
                        <span>{formatTime(dur)}</span>
                        <span className="text-line">/</span>
                        <span>{p.cues.length} scenes</span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors flex-none" />
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

