import React, { useState, useEffect, useRef } from 'react';
import { Project, Preferences, Cue } from './types';
import { DEFAULT_PROJECTS } from './constants';
import { TopBar } from './components/TopBar';
import { RailNav } from './components/RailNav';
import { ProjectsPage } from './components/ProjectsPage';
import { StudioPage } from './components/StudioPage';
import { StylesPage } from './components/StylesPage';
import { VoiceLabPage } from './components/VoiceLabPage';
import { ExportsPage } from './components/ExportsPage';
import { SettingsPage } from './components/SettingsPage';
import { NewProjectModal } from './components/NewProjectModal';
import { ExportModal } from './components/ExportModal';
import { ScriptEditModal } from './components/ScriptEditModal';
import { CharacterLibraryPage } from './components/CharacterLibraryPage';
import { SceneLibraryPage } from './components/SceneLibraryPage';

import { generateVoice, renderProject, RenderOptions, RenderProgress } from './videoGeneration';

export const App: React.FC = () => {
  const [page, setPage] = useState<'home' | 'studio' | 'styles' | 'voice' | 'characters' | 'scenes' | 'export' | 'settings'>('home');
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const stored = localStorage.getItem('atelier-projects');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return DEFAULT_PROJECTS;
  });

  const [activeProjectIdx, setActiveProjectIdx] = useState<number | null>(null);
  const [prefs, setPrefs] = useState<Preferences>(() => {
    const def: Preferences = {
      theme: 'dark',
      uiFont: 'system',
      uiSize: 13,
      defaultProvider: 'sarvam',
      wpm: 145,
      currency: 'USD',
      budget: 0,
      spent: 0,
      scriptProvider: 'Ollama',
      scriptModel: '',
      sidecar: 'http://127.0.0.1:8765',
      engine: 'Canvas CDP',
      mcp: 'stdio',
      configs: {},
    };
    try {
      const stored = localStorage.getItem('vidcraft-prefs-v2') || localStorage.getItem('atelier-prefs-v2');
      if (stored) return { ...def, ...JSON.parse(stored) };
    } catch {}
    return def;
  });

  const [activeModal, setActiveModal] = useState<'none' | 'newProject' | 'export' | 'script'>('none');
  const [toast, setToast] = useState<string | null>(null);
  const renderLock = useRef(false);
  const [isGeneratingLabVoice, setIsGeneratingLabVoice] = useState(false);
  const [renderState, setRenderState] = useState<{
    projectID: string;
    progress: RenderProgress | null;
    message?: string;
  } | null>(null);
  const [historyMap, setHistoryMap] = useState<
    Record<string, { past: Project[]; future: Project[] }>
  >({});

  useEffect(() => {
    fetch(`${prefs.sidecar.replace(/\/$/, '')}/torque/projects`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('TorqueTalk unavailable')))
      .then((data: { projects: Project[] }) => {
        setProjects((previous) => {
          const discovered = new Map(data.projects.map((project) => [project.id, project]));
          const existing = new Set(previous.map((project) => project.id));
          const added = data.projects.filter((project) => !existing.has(project.id));
          const updated = previous.map((project) => {
            const source = discovered.get(project.id);
            return source?.thumbnailUrl && project.thumbnailUrl !== source.thumbnailUrl
              ? { ...project, thumbnailUrl: source.thumbnailUrl }
              : project;
          });
          return added.length || updated.some((project, index) => project !== previous[index]) ? [...updated, ...added] : previous;
        });
      })
      .catch(() => {});
  }, [prefs.sidecar]);

  // Save projects to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('atelier-projects', JSON.stringify(projects));
    } catch {}
  }, [projects]);

  // Save prefs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('vidcraft-prefs-v2', JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const currentProject: Project | null =
    activeProjectIdx !== null ? projects[activeProjectIdx] ?? null : null;

  const handleUpdateCurrentProject = (updated: Partial<Project>, recordHistory = true) => {
    if (!currentProject) return;
    const projectID = currentProject.id;
    const snapshot = currentProject;
    if (recordHistory) {
      setHistoryMap((prev) => {
        const entry = prev[projectID] || { past: [], future: [] };
        return {
          ...prev,
          [projectID]: {
            past: [...entry.past.slice(-29), snapshot],
            future: [],
          },
        };
      });
    }
    setProjects((previous) => {
      const next = previous.map((project) => {
        if (project.id !== projectID) return project;
        const voiceChanged =
          project.torqueSource &&
          ((updated.voice !== undefined && updated.voice !== project.voice) ||
            (updated.provider !== undefined && updated.provider !== project.provider));
        return {
          ...project,
          ...updated,
          torqueVoiceDirty:
            updated.torqueVoiceDirty ?? (voiceChanged ? true : project.torqueVoiceDirty),
        };
      });
      try {
        localStorage.setItem('atelier-projects', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const projectHistory = currentProject ? historyMap[currentProject.id] : undefined;
  const canUndo = !!projectHistory?.past.length;
  const canRedo = !!projectHistory?.future.length;

  const handleUndo = () => {
    if (!currentProject || !projectHistory?.past.length) return;
    const previousState = projectHistory.past[projectHistory.past.length - 1];
    const nextPast = projectHistory.past.slice(0, -1);
    setHistoryMap((prev) => ({
      ...prev,
      [currentProject.id]: {
        past: nextPast,
        future: [currentProject, ...(prev[currentProject.id]?.future || [])].slice(0, 30),
      },
    }));
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === currentProject.id ? previousState : p));
      try {
        localStorage.setItem('atelier-projects', JSON.stringify(next));
      } catch {}
      return next;
    });
    notify('Undo');
  };

  const handleRedo = () => {
    if (!currentProject || !projectHistory?.future.length) return;
    const nextState = projectHistory.future[0];
    const nextFuture = projectHistory.future.slice(1);
    setHistoryMap((prev) => ({
      ...prev,
      [currentProject.id]: {
        past: [...(prev[currentProject.id]?.past || []), currentProject].slice(-30),
        future: nextFuture,
      },
    }));
    setProjects((prev) => {
      const next = prev.map((p) => (p.id === currentProject.id ? nextState : p));
      try {
        localStorage.setItem('atelier-projects', JSON.stringify(next));
      } catch {}
      return next;
    });
    notify('Redo');
  };

  const handleOpenProject = (idx: number) => {
    setActiveProjectIdx(idx);
    setPage('studio');
  };

  const handleCreateProject = (newProj: Project) => {
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectIdx(0);
    setPage('studio');
    notify(`Created project: ${newProj.name}`);
  };

  const handleDeleteProject = (idx: number) => {
    const target = projects[idx];
    setProjects((prev) => prev.filter((_, i) => i !== idx));
    setActiveProjectIdx((prevIdx) => {
      if (prevIdx === null) return null;
      if (prevIdx === idx) return null;
      if (prevIdx > idx) return prevIdx - 1;
      return prevIdx;
    });
    if (target) notify(`Deleted project: ${target.name}`);
  };

  const handleCheckSidecar = async () => {
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/health`, { signal: AbortSignal.timeout(4000) });
      notify(res.ok ? '✅ Sidecar health endpoint online!' : `Sidecar returned status ${res.status}`);
    } catch {
      notify('⚠️ Could not connect to Python sidecar on ' + prefs.sidecar);
    }
  };

  const handleGenerateVoiceForCurrentProject = async () => {
    if (!currentProject) return false;
    setIsGeneratingLabVoice(true);
    notify(`Generating speech with ${currentProject.provider}...`);
    try {
      handleUpdateCurrentProject(await generateVoice(currentProject, prefs.sidecar));
      notify('Voiceover ready on the Studio timeline.');
      return true;
    } catch (err: any) {
      notify(`Voiceover failed: ${err.message}`);
      return false;
    } finally {
      setIsGeneratingLabVoice(false);
    }
  };

  const handleRenderVideo = async (options: RenderOptions = { quality: '1080p', fps: 30 }) => {
    if (!currentProject || renderLock.current) return false;
    renderLock.current = true;
    const project = currentProject;
    const updateProject = (patch: Partial<Project>) => {
      setProjects((previous) => previous.map((item) => item.id === project.id ? { ...item, ...patch } : item));
    };

    try {
      const result = await renderProject(project, prefs.sidecar, options, updateProject, (progress) => {
        setRenderState({ projectID: project.id, progress });
      });
      setRenderState({ projectID: project.id, progress: null, message: result.warning });
      notify(result.warning ? `Video ready with a warning: ${result.warning}` : `Video ready: ${result.filename}`);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setRenderState({ projectID: project.id, progress: null, message });
      notify(`Video render failed: ${message}`);
      return false;
    } finally {
      renderLock.current = false;
    }
  };

  const projectRender = currentProject && renderState?.projectID === currentProject.id ? renderState : null;
  const isRenderingVideo = !!renderState?.progress;

  return (
    <div className="flex flex-col h-dvh w-full overflow-hidden bg-bg text-text select-none font-sans">
      <TopBar
        page={page}
        projectName={currentProject ? currentProject.name : 'No project open'}
        canExport={!!currentProject}
        renderProgress={renderState?.progress || null}
        onNewProject={() => setActiveModal('newProject')}
        onExport={() => setActiveModal('export')}
      />

      <div className="app-workspace flex flex-1 min-h-0">
        <RailNav page={page} onNavigate={(p) => setPage(p as any)} />

        <main className="flex-1 min-w-0 min-h-0 overflow-auto">
          {page === 'home' && (
            <ProjectsPage
              projects={projects}
              onOpenProject={handleOpenProject}
              onNewProject={() => setActiveModal('newProject')}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {page === 'studio' && (
            currentProject ? (
              <StudioPage
                key={currentProject.id}
                project={currentProject}
                onUpdateProject={handleUpdateCurrentProject}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onNotify={notify}
                sidecarUrl={prefs.sidecar}
                onOpenScriptModal={() => setActiveModal('script')}
                onRenderVideo={async () => { await handleRenderVideo(); }}
                isRenderingVideo={isRenderingVideo}
                renderProgress={projectRender?.progress}
                renderError={projectRender?.message}
                onDismissRenderMessage={() => setRenderState((state) => state?.projectID === currentProject.id ? { ...state, message: undefined } : state)}
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-bg p-6">
                <div className="max-w-md w-full rounded-xl border border-line bg-panel p-8 text-center flex flex-col items-center gap-4">
                  <div className="w-12 h-12 rounded-xl border border-line bg-field flex items-center justify-center text-accent text-xl font-bold">
                    ▶
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-text">No project open in Studio</h2>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      Create a new video project or open an existing project from your workspace to start editing.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveModal('newProject')}
                      className="h-9 px-4 rounded-md bg-accent text-on-accent hover:bg-accent-hover text-xs font-semibold border-0"
                    >
                      Create New Project
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('home')}
                      className="h-9 px-4 rounded-md bg-button text-text hover:bg-hover border border-line text-xs font-medium"
                    >
                      Select Existing Project
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {page === 'styles' && (
            <StylesPage
              currentStyle={currentProject?.style || 'stick'}
              onSelectStyle={(s) => {
                handleUpdateCurrentProject({ style: s });
                notify(`Style changed to: ${s}`);
              }}
            />
          )}

          {page === 'characters' && <CharacterLibraryPage />}
          {page === 'scenes' && <SceneLibraryPage />}

          {page === 'voice' && (
            currentProject ? (
              <VoiceLabPage
                project={currentProject}
                prefs={prefs}
                onUpdateProject={handleUpdateCurrentProject}
                onNavigateSettings={() => setPage('settings')}
                onGenerateVoice={async () => {
                  await handleGenerateVoiceForCurrentProject();
                }}
                isGeneratingAudio={isGeneratingLabVoice}
                onNotify={notify}
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-bg p-6">
                <div className="max-w-md w-full rounded-xl border border-line bg-panel p-8 text-center flex flex-col items-center gap-4">
                  <h2 className="text-base font-bold text-text">No project selected</h2>
                  <p className="text-xs text-muted leading-relaxed">
                    Create a new project or select an existing project before configuring Voice Lab.
                  </p>
                  <div className="flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveModal('newProject')}
                      className="h-9 px-4 rounded-md bg-accent text-on-accent hover:bg-accent-hover text-xs font-semibold border-0"
                    >
                      Create New Project
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('home')}
                      className="h-9 px-4 rounded-md bg-button text-text hover:bg-hover border border-line text-xs font-medium"
                    >
                      Select Project
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {page === 'export' && (
            <ExportsPage
              sidecarUrl={prefs.sidecar}
              onOpenExportModal={() => setActiveModal('export')}
            />
          )}

          {page === 'settings' && (
            <SettingsPage
              prefs={prefs}
              onUpdatePrefs={(p) => setPrefs((prev) => ({ ...prev, ...p }))}
              onCheckSidecar={handleCheckSidecar}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* MODALS */}
      {activeModal === 'newProject' && (
        <NewProjectModal
          onClose={() => setActiveModal('none')}
          onCreateProject={handleCreateProject}
          sidecarUrl={prefs.sidecar}
          prefs={prefs}
        />
      )}

      {activeModal === 'export' && currentProject && (
        <ExportModal
          project={currentProject}
          onClose={() => setActiveModal('none')}
          onRenderVideo={handleRenderVideo}
          onGenerateVoice={handleGenerateVoiceForCurrentProject}
          isGeneratingVoice={isGeneratingLabVoice}
          onOpenStudioVisual={() => {
            setActiveModal('none');
            setPage('studio');
          }}
          isRendering={isRenderingVideo}
          progress={projectRender?.progress}
          error={projectRender?.message}
        />
      )}

      {activeModal === 'script' && currentProject && (
        <ScriptEditModal
          project={currentProject}
          onClose={() => setActiveModal('none')}
          onSaveCues={(cues: Cue[]) => {
            handleUpdateCurrentProject({ cues });
            notify('Saved script timestamps');
          }}
        />
      )}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-selected border border-accent text-accent px-4 py-2 rounded-xl text-xs font-semibold shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2">
          {toast}
        </div>
      )}
    </div>
  );
};
export default App;

