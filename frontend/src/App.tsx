import React, { useState, useEffect } from 'react';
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

export const App: React.FC = () => {
  const [page, setPage] = useState<'home' | 'studio' | 'styles' | 'voice' | 'export' | 'settings'>('home');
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
    setProjects((prev) => {
      const next = [...prev];
      next[activeProjectIdx] = { ...next[activeProjectIdx], ...updated };
      return next;
    });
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

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg text-text select-none font-sans">
      <TopBar
        page={page}
        projectName={currentProject?.name || 'Studio'}
        onNewProject={() => setActiveModal('newProject')}
        onExport={() => setActiveModal('export')}
      />

      <div className="flex flex-1 min-h-0">
        <RailNav page={page} onNavigate={(p) => setPage(p as any)} />

        <main className="flex-1 min-w-0 overflow-auto">
          {page === 'home' && (
            <ProjectsPage
              projects={projects}
              onOpenProject={handleOpenProject}
              onNewProject={() => setActiveModal('newProject')}
            />
          )}

          {page === 'studio' && (
            <StudioPage
              project={currentProject}
              onUpdateProject={handleUpdateCurrentProject}
              onNotify={notify}
              sidecarUrl={prefs.sidecar}
              onOpenScriptModal={() => setActiveModal('script')}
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

          {page === 'voice' && (
            <VoiceLabPage
              project={currentProject}
              prefs={prefs}
              onUpdateProject={handleUpdateCurrentProject}
              onNavigateSettings={() => setPage('settings')}
              onGenerateVoice={async () => {
                notify('Generating speech from Voice Lab with ' + currentProject.provider + '...');
                try {
                  const fullText = currentProject.cues.map((c) => c.text).join(' ').trim() || 'Welcome to VidCraft';
                  const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/pipeline/voice-studio`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      text: fullText,
                      provider: currentProject.provider || 'sarvam',
                      voice: currentProject.voice || 'Jenny',
                      language: currentProject.lang || 'en',
                      speed: currentProject.speed || 1.0,
                      fps: 30,
                    }),
                  });
                  if (!res.ok) throw new Error(`HTTP ${res.status}`);
                  const data = await res.json();
                  if (data.stream_url) {
                    handleUpdateCurrentProject({
                      audioUrl: data.stream_url,
                      audioPath: data.audio_path,
                      rmsPath: data.rms_path,
                      duration: data.duration,
                    });
                    notify(`🎉 Voiceover (${data.duration || 0}s) generated & added to timeline!`);
                  }
                } catch (err: any) {
                  notify(`Voiceover failed: ${err.message}`);
                }
              }}
              isGeneratingAudio={false}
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
        />
      )}

      {activeModal === 'export' && (
        <ExportModal
          project={currentProject}
          onClose={() => setActiveModal('none')}
          onRenderVideo={async () => {
            notify('Rendering broadcast video with Apple Silicon VideoToolbox...');
            try {
              const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/render/export-video`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  project_name: currentProject.name,
                  aspect: currentProject.aspect || '9:16',
                  style: currentProject.style || 'stick',
                  cues: currentProject.cues,
                  audio_path: currentProject.audioLocalPath || currentProject.audioPath || '',
                  duration: currentProject.cues.at(-1)?.end || 0,
                  fps: 30,
                  quality: '1080p',
                }),
              });
              const data = await res.json();
              handleUpdateCurrentProject({
                lastRenderUrl: data.stream_url,
                lastRenderFilename: data.filename,
                lastRenderSize: data.filesize_mb,
              });
              notify(`🎉 Render complete: ${data.filename} (${data.filesize_mb} MB)`);
            } catch (err: any) {
              notify(`Render failed: ${err.message}`);
            }
          }}
          isRendering={false}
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
