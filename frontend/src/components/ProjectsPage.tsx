import React, { useState } from 'react';
import { Project } from '../types';
import { STYLES } from '../constants';
import { Plus, ArrowUpRight, Film, Search, LayoutGrid, List, Trash2 } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';

interface ProjectsPageProps {
  projects: Project[];
  onOpenProject: (idx: number) => void;
  onNewProject: () => void;
  onDeleteProject: (idx: number) => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  onOpenProject,
  onNewProject,
  onDeleteProject,
}) => {
  const [query, setQuery] = useState('');
  const [aspectFilter, setAspectFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const filtered = projects
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => {
      const matchesQuery = p.name.toLowerCase().includes(query.toLowerCase());
      const matchesAspect = aspectFilter === 'all' || p.aspect === aspectFilter;
      return matchesQuery && matchesAspect;
    });

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
              <span>Workspace</span>
              <span>/</span>
              <span className="text-text">Projects</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Production Workspace
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-4 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2 tabular-nums">
              <span>
                <strong className="text-text">{projects.length}</strong>{' '}
                {projects.length === 1 ? 'Project' : 'Projects'}
              </span>
              <span className="h-3 w-px bg-line" />
              <span>Hardware: VideoToolbox</span>
            </div>
            <Button onClick={onNewProject} variant="primary" size="md">
              <Plus className="w-4 h-4" />
              New Project
            </Button>
          </div>
        </div>
      </header>

      {/* Toolbar & Content */}
      <main className="w-full flex-1 px-6 lg:px-8 py-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects..."
                className="pl-8 h-8 bg-panel"
              />
            </div>

            <div className="inline-flex rounded-lg border border-line bg-panel p-0.5 gap-0.5">
              {(['all', '9:16', '16:9', '1:1'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspectFilter(a)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border-0 transition-colors ${
                    aspectFilter === a
                      ? 'bg-selected text-accent'
                      : 'bg-transparent text-muted hover:text-text hover:bg-hover'
                  }`}
                >
                  {a === 'all' ? 'All Ratios' : a}
                </button>
              ))}
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-line bg-panel p-0.5 gap-0.5">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md border-0 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-selected text-accent'
                  : 'bg-transparent text-muted hover:text-text'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Table view"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md border-0 transition-colors ${
                viewMode === 'table'
                  ? 'bg-selected text-accent'
                  : 'bg-transparent text-muted hover:text-text'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-line bg-panel p-12 text-center flex flex-col items-center gap-2">
            <Film className="w-8 h-8 text-muted/50" />
            <div className="text-sm font-semibold text-text">No matching projects</div>
            <p className="text-xs text-muted">
              Try clearing your search filter or create a new production reel.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filtered.map(({ p, idx }) => {
              const styleOpt = STYLES.find((s) => s.id === p.style) || STYLES[0];
              const dur = p.cues.at(-1)?.end || 0;

              return (
                <div
                  key={p.id || idx}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenProject(idx)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') onOpenProject(idx);
                  }}
                  className="group cursor-pointer rounded-lg border border-line bg-panel overflow-hidden text-left transition-colors hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex flex-col"
                >
                  <div className="h-36 w-full flex items-center justify-center relative overflow-hidden bg-field border-b border-line">
                    {p.thumbnailUrl ? (
                      <img src={p.thumbnailUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-muted/70 group-hover:text-accent transition-colors">
                        <Film className="w-6 h-6 stroke-[1.5]" />
                        <span className="text-[11px] font-medium">{styleOpt.name}</span>
                      </div>
                    )}
                    <Badge
                      variant="outline"
                      className="absolute right-2.5 top-2.5 bg-chrome/90 font-mono text-text"
                    >
                      {p.aspect}
                    </Badge>
                  </div>

                  <div className="p-3.5 flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate text-text">{p.name}</div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted font-mono tabular-nums">
                        <span>{formatTime(dur)}</span>
                        <span className="text-line">/</span>
                        <span>{p.cues.length} scenes</span>
                        <span className="text-line">/</span>
                        <span className="uppercase">{p.lang}</span>
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1 flex-none"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      {confirmDeleteIdx === idx ? (
                        <>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setConfirmDeleteIdx(null);
                              onDeleteProject(idx);
                            }}
                          >
                            Delete
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteIdx(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${p.name}`}
                            title="Delete project"
                            onClick={() => setConfirmDeleteIdx(idx)}
                            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                          <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors flex-none" />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-line bg-panel overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-field/40 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  <th className="py-2.5 px-5">Project Name</th>
                  <th className="py-2.5 px-4">Style Engine</th>
                  <th className="py-2.5 px-4">Aspect</th>
                  <th className="py-2.5 px-4">Language</th>
                  <th className="py-2.5 px-4">Scenes</th>
                  <th className="py-2.5 px-4">Duration</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {filtered.map(({ p, idx }) => {
                  const styleOpt = STYLES.find((s) => s.id === p.style) || STYLES[0];
                  const dur = p.cues.at(-1)?.end || 0;
                  return (
                    <tr
                      key={p.id || idx}
                      onClick={() => onOpenProject(idx)}
                      className="cursor-pointer hover:bg-hover/40 transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-text">{p.name}</td>
                      <td className="py-3 px-4 text-muted">{styleOpt.name}</td>
                      <td className="py-3 px-4 font-mono">
                        <Badge variant="outline">{p.aspect}</Badge>
                      </td>
                      <td className="py-3 px-4 uppercase font-mono text-muted">{p.lang}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-muted">
                        {p.cues.length}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-muted">
                        {formatTime(dur)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div
                          className="inline-flex items-center justify-end gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {confirmDeleteIdx === idx ? (
                            <>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setConfirmDeleteIdx(null);
                                  onDeleteProject(idx);
                                }}
                              >
                                Confirm
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmDeleteIdx(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => onOpenProject(idx)}>
                                Open <ArrowUpRight className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${p.name}`}
                                title="Delete project"
                                onClick={() => setConfirmDeleteIdx(idx)}
                                className="text-muted hover:text-red-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};
