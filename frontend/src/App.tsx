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
  const [isRenderingVideo, setIsRenderingVideo] = useState<boolean>(false);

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
    setProjects((prev) => {
      const next = [...prev];
      const current = next[activeProjectIdx];
      const voiceChanged = current?.torqueSource && ((updated.voice !== undefined && updated.voice !== current.voice) || (updated.provider !== undefined && updated.provider !== current.provider));
      next[activeProjectIdx] = { ...current, ...updated, torqueVoiceDirty: updated.torqueVoiceDirty ?? (voiceChanged ? true : current?.torqueVoiceDirty) };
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

  const handleGlobalRenderVideo = async () => {
    if (!currentProject) return;
    setIsRenderingVideo(true);

    let audioPath = currentProject.audioLocalPath || currentProject.audioPath || '';
    let updatedCues = currentProject.cues;
    let dur = currentProject.cues.at(-1)?.end || 0;

    try {
      if (currentProject.torqueSource) {
        notify('Rendering TorqueTalk video with its automotive template...');
        const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/torque/render`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...currentProject.torqueSource, cues: currentProject.cues, provider: currentProject.provider, voice: currentProject.voice, force_voice: !!currentProject.torqueVoiceDirty }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
        handleUpdateCurrentProject({ lastRenderUrl: data.stream_url, lastRenderFilename: data.filename, lastRenderSize: data.filesize_mb, torqueVoiceDirty: false });
        notify(`TorqueTalk video ready: ${data.filename}`);
        return;
      }
      // 1. Synthesize voiceover audio if missing
      if (!audioPath || !currentProject.audioUrl) {
        notify('🎙️ Step 1/2: Synthesizing voiceover audio & lip-sync curve...');
        const fullText = currentProject.cues.map((c) => c.text).join(' ').trim() || 'Welcome to VidCraft Story';

        const audioRes = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/pipeline/voice-studio`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: fullText,
            provider: currentProject.provider || 'edge_tts',
            voice: currentProject.voice || 'bn-BD-NabanitaNeural',
            language: currentProject.lang || 'bn',
            speed: currentProject.speed || 1.0,
            fps: 30,
          }),
        });

        if (audioRes.ok) {
          const audioData = await audioRes.json();
          audioPath = audioData.audio_path || '';
          dur = audioData.duration || dur;

          if (audioData.duration && audioData.duration > 0 && currentProject.cues.length > 0) {
            const oldTotal = currentProject.cues.at(-1)?.end || 0;
            if (oldTotal > 0 && Math.abs(oldTotal - audioData.duration) > 0.4) {
              const scale = audioData.duration / oldTotal;
              updatedCues = currentProject.cues.map((c) => ({
                ...c,
                start: Math.round(c.start * scale * 10) / 10,
                end: Math.round(c.end * scale * 10) / 10,
              }));
            }
          }

          handleUpdateCurrentProject({
            audioUrl: audioData.stream_url,
            audioPath: audioData.audio_path,
            rmsPath: audioData.rms_path,
            duration: dur,
            cues: updatedCues,
          });
        }
      }

      // 2. Render broadcast MP4 video with Apple Silicon VideoToolbox
      notify('🎬 Step 2/2: Rendering broadcast video with Apple Silicon VideoToolbox...');
      const res = await fetch(`${prefs.sidecar.replace(/\/$/, '')}/render/export-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: currentProject.name,
          aspect: currentProject.aspect || '9:16',
          style: currentProject.style || 'folk',
          cues: updatedCues,
          audio_path: audioPath,
          duration: dur,
          fps: 30,
          quality: '1080p',
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      const data = await res.json();
      handleUpdateCurrentProject({
        lastRenderUrl: data.stream_url,
        lastRenderFilename: data.filename,
        lastRenderSize: data.filesize_mb,
      });
      notify(`🎉 Success! Video & audio generated: ${data.filename} (${data.filesize_mb} MB)`);
    } catch (err: any) {
      console.error(err);
      notify(`Video render failed: ${err.message}`);
    } finally {
      setIsRenderingVideo(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg text-text select-none font-sans">
      <TopBar
        page={page}
        projectName={currentProject?.name || 'Studio'}
        onNewProject={() => setActiveModal('newProject')}
        onExport={() => setActiveModal('export')}
        onRenderVideo={handleGlobalRenderVideo}
        isRenderingVideo={isRenderingVideo}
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
          sidecarUrl={prefs.sidecar}
        />
      )}

      {activeModal === 'export' && (
        <ExportModal
          project={currentProject}
          onClose={() => setActiveModal('none')}
          onRenderVideo={handleGlobalRenderVideo}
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
