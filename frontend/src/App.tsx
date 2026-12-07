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
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_PROJECTS;
  });

  const [activeProjectIdx, setActiveProjectIdx] = useState<number>(0);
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

  const currentProject = projects[activeProjectIdx] || projects[0];

  const handleUpdateCurrentProject = (updated: Partial<Project>) => {
    const projectID = currentProject.id;
    setProjects((previous) => previous.map((project) => {
      if (project.id !== projectID) return project;
      const voiceChanged = project.torqueSource && (
        (updated.voice !== undefined && updated.voice !== project.voice)
        || (updated.provider !== undefined && updated.provider !== project.provider)
      );
      return {
        ...project,
        ...updated,
        torqueVoiceDirty: updated.torqueVoiceDirty ?? (voiceChanged ? true : project.torqueVoiceDirty),
      };
    }));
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

  const handleCheckSidecar = async () => {
    try {
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/health`, { signal: AbortSignal.timeout(4000) });
      notify(res.ok ? '✅ Sidecar health endpoint online!' : `Sidecar returned status ${res.status}`);
    } catch {
      notify('⚠️ Could not connect to Python sidecar on ' + prefs.sidecar);
    }
  };

  const handleRenderVideo = async (options: RenderOptions = { quality: '1080p', fps: 30 }) => {
    if (renderLock.current) return false;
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

  const projectRender = renderState?.projectID === currentProject.id ? renderState : null;
  const isRenderingVideo = !!renderState?.progress;

  return (
    <div className="flex flex-col h-dvh w-full overflow-hidden bg-bg text-text select-none font-sans">
      <TopBar
        page={page}
        projectName={currentProject?.name || 'Studio'}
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
            />
          )}

          {page === 'studio' && (
            <StudioPage
              key={currentProject.id}
              project={currentProject}
              onUpdateProject={handleUpdateCurrentProject}
              onNotify={notify}
              sidecarUrl={prefs.sidecar}
              onOpenScriptModal={() => setActiveModal('script')}
              onRenderVideo={async () => { await handleRenderVideo(); }}
              isRenderingVideo={isRenderingVideo}
              renderProgress={projectRender?.progress}
              renderError={projectRender?.message}
              onDismissRenderMessage={() => setRenderState((state) => state?.projectID === currentProject.id ? { ...state, message: undefined } : state)}
            />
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
            <VoiceLabPage
              project={currentProject}
              prefs={prefs}
              onUpdateProject={handleUpdateCurrentProject}
              onNavigateSettings={() => setPage('settings')}
              onGenerateVoice={async () => {
                setIsGeneratingLabVoice(true);
                notify('Generating speech from Voice Lab with ' + currentProject.provider + '...');
                try {
                  handleUpdateCurrentProject(await generateVoice(currentProject, prefs.sidecar));
                  notify('Voiceover ready on the Studio timeline.');
                } catch (err: any) {
                  notify(`Voiceover failed: ${err.message}`);
                } finally {
                  setIsGeneratingLabVoice(false);
                }
              }}
              isGeneratingAudio={isGeneratingLabVoice}
              onNotify={notify}
            />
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
        />
      )}

      {activeModal === 'export' && (
        <ExportModal
          project={currentProject}
          onClose={() => setActiveModal('none')}
          onRenderVideo={handleRenderVideo}
          progress={projectRender?.progress}
          error={projectRender?.message}
          isRendering={isRenderingVideo}
        />
      )}

      {activeModal === 'script' && (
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

