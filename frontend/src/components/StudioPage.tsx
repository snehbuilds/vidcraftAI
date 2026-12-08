import React, { useState, useEffect, useRef } from 'react';
import { Project, Cue, MediaAsset, AudioMixSettings } from '../types';
import { generateVoice, RenderProgress } from '../videoGeneration';
import { SceneJsonDialog } from './SceneJsonDialog';
import { StudioStoryboard } from './StudioStoryboard';
import { StudioStage } from './StudioStage';
import { StudioInspector } from './StudioInspector';
import { StudioTimeline } from './StudioTimeline';

interface StudioPageProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onNotify: (msg: string) => void;
  sidecarUrl: string;
  onOpenScriptModal: () => void;
  onRenderVideo: () => Promise<void>;
  isRenderingVideo: boolean;
  renderProgress?: RenderProgress | null;
  renderError?: string;
  onDismissRenderMessage: () => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({
  project,
  onUpdateProject,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onNotify,
  sidecarUrl,
  onOpenScriptModal,
  onRenderVideo,
  isRenderingVideo,
  renderProgress,
  renderError,
  onDismissRenderMessage,
}) => {
  const [isDirectingScenes, setIsDirectingScenes] = useState(false);
  const [isSceneJsonOpen, setSceneJsonOpen] = useState(false);
  const studioStateKey = `vidcraft-studio-state:${project.id}`;
  const [selectedCueIdx, setSelectedCueIdx] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(studioStateKey) || '{}');
      return typeof saved.selectedCueIdx === 'number'
        ? Math.min(Math.max(0, saved.selectedCueIdx), Math.max(0, project.cues.length - 1))
        : 0;
    } catch {
      return 0;
    }
  });
  const [currentTime, setCurrentTime] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(studioStateKey) || '{}');
      return typeof saved.currentTime === 'number' ? saved.currentTime : 0;
    } catch {
      return 0;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [tab, setTab] = useState<'Visual' | 'Voice' | 'Video/Audio' | 'Script'>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(studioStateKey) || '{}');
      if (['Visual', 'Voice', 'Video/Audio', 'Script'].includes(saved.tab)) return saved.tab;
    } catch {}
    return 'Visual';
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(
        studioStateKey,
        JSON.stringify({ selectedCueIdx, currentTime, tab }),
      );
    } catch {}
  }, [studioStateKey, selectedCueIdx, currentTime, tab]);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isRenderedVideoActive, setIsRenderedVideoActive] = useState(() => !!project.lastRenderUrl);

  const [panelSizes, setPanelSizes] = useState<{
    left: number;
    right: number;
    bottom: number;
  }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('vidcraft-studio-layout') || '{}');
      return {
        left: typeof saved.left === 'number' ? Math.min(460, Math.max(180, saved.left)) : 240,
        right: typeof saved.right === 'number' ? Math.min(540, Math.max(220, saved.right)) : 300,
        bottom: typeof saved.bottom === 'number' ? Math.min(460, Math.max(150, saved.bottom)) : 210,
      };
    } catch {
      return { left: 240, right: 300, bottom: 210 };
    }
  });
  const [resizingPane, setResizingPane] = useState<'left' | 'right' | 'bottom' | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('vidcraft-studio-layout', JSON.stringify(panelSizes));
    } catch {}
  }, [panelSizes]);

  const startResize = (pane: 'left' | 'right' | 'bottom', e: React.PointerEvent) => {
    e.preventDefault();
    setResizingPane(pane);
    const startX = e.clientX;
    const startY = e.clientY;
    const startSizes = { ...panelSizes };

    const onMove = (ev: PointerEvent) => {
      if (pane === 'left') {
        const nextLeft = Math.min(460, Math.max(180, startSizes.left + (ev.clientX - startX)));
        setPanelSizes((s) => ({ ...s, left: Math.round(nextLeft) }));
      } else if (pane === 'right') {
        const nextRight = Math.min(540, Math.max(220, startSizes.right - (ev.clientX - startX)));
        setPanelSizes((s) => ({ ...s, right: Math.round(nextRight) }));
      } else {
        const nextBottom = Math.min(460, Math.max(150, startSizes.bottom - (ev.clientY - startY)));
        setPanelSizes((s) => ({ ...s, bottom: Math.round(nextBottom) }));
      }
    };

    const onUp = () => {
      setResizingPane(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const playbackStartRef = useRef(0);

  const cueEnd = project.cues.at(-1)?.end || 0;
  const duration = project.cartoon ? Math.max(cueEnd, project.duration || 0) : cueEnd;
  const currentCue = project.cues[selectedCueIdx] || project.cues[0];

  useEffect(() => {
    if (project.lastRenderUrl) setIsRenderedVideoActive(true);
    else setIsRenderedVideoActive(false);
  }, [project.lastRenderUrl]);

  // Sync HTML5 Audio element & volume
  useEffect(() => {
    if (!project.audioUrl) return;

    const audio = new Audio(project.audioUrl);
    audio.volume = Math.min(1, Math.max(0, project.audioMix?.voiceVolume ?? 1));
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [project.audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.min(1, Math.max(0, project.audioMix?.voiceVolume ?? 1));
    }
  }, [project.audioMix?.voiceVolume]);

  // Sync BGM audio element with auto-ducking
  useEffect(() => {
    if (!project.audioMix?.bgmUrl) {
      bgmRef.current?.pause();
      bgmRef.current = null;
      return;
    }
    const bgm = new Audio(project.audioMix.bgmUrl);
    bgm.loop = true;
    bgmRef.current = bgm;
    return () => {
      bgm.pause();
      bgmRef.current = null;
    };
  }, [project.audioMix?.bgmUrl]);

  useEffect(() => {
    const bgm = bgmRef.current;
    if (!bgm) return;
    const baseVol = project.audioMix?.bgmVolume ?? 0.25;
    const ducked = project.audioMix?.autoDuck !== false && !!project.audioUrl;
    bgm.volume = Math.min(1, Math.max(0, ducked ? baseVol * 0.45 : baseVol));
    if (isPlaying) {
      bgm.currentTime = currentTime % Math.max(1, bgm.duration || 60);
      bgm.play().catch(() => {});
    } else {
      bgm.pause();
    }
  }, [isPlaying, project.audioMix?.bgmVolume, project.audioMix?.autoDuck, project.audioUrl]);

  // Update selected cue when currentTime changes
  useEffect(() => {
    const idx = project.cues.findIndex((c) => currentTime >= c.start && currentTime < c.end);
    if (idx !== -1 && idx !== selectedCueIdx) {
      setSelectedCueIdx(idx);
    }
  }, [currentTime, project.cues]);

  // Animation Loop for timeline playback (when not driven by rendered <video>)
  useEffect(() => {
    if (!isPlaying || isRenderedVideoActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioRef.current && !audioRef.current.paused) audioRef.current.pause();
      return;
    }

    if (audioRef.current) {
      const start = playbackStartRef.current;
      audioRef.current.currentTime = Math.min(start, audioRef.current.duration || start);
      audioRef.current.play().catch(() => {});
    }

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      setCurrentTime((prev) => {
        let nextTime = prev;
        if (audioRef.current && !audioRef.current.paused && !audioRef.current.ended) {
          nextTime = audioRef.current.currentTime;
        } else {
          nextTime = prev + delta;
        }

        if (nextTime >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return nextTime;
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, duration]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      playbackStartRef.current = currentTime >= duration ? 0 : currentTime;
      if (currentTime >= duration) setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const handleSelectCue = (idx: number) => {
    setSelectedCueIdx(idx);
    const cue = project.cues[idx];
    if (cue) {
      setCurrentTime(cue.start);
      if (audioRef.current) audioRef.current.currentTime = cue.start;
    }
  };

  const handleScrub = (time: number) => {
    setCurrentTime(time);
    if (audioRef.current) audioRef.current.currentTime = time;
  };

  const handleAddScene = () => {
    const end = cueEnd;
    const character = project.cartoon?.characters[0];
    const newCue: Cue = {
      start: end,
      end: end + 4,
      text: 'New narration',
      title: 'New scene',
      character_id: character?.id,
      speaker: character?.name,
    };
    const newCues = [...project.cues, newCue];
    onUpdateProject({ cues: newCues });
    setSelectedCueIdx(newCues.length - 1);
    setCurrentTime(end);
    setTab('Script');
    onNotify('Added new scene to timeline');
  };

  const handleUpdateCue = (idx: number, updated: Partial<Cue>) => {
    const newCues = [...project.cues];
    newCues[idx] = { ...newCues[idx], ...updated };
    onUpdateProject({ cues: newCues });
  };

  const handleTrimCue = (idx: number, start: number, end: number) => {
    const newCues = [...project.cues];
    if (!newCues[idx]) return;
    newCues[idx] = { ...newCues[idx], start, end };
    onUpdateProject({ cues: newCues });
  };

  const handleSplitAtPlayhead = () => {
    const idx = project.cues.findIndex((c) => currentTime > c.start + 0.3 && currentTime < c.end - 0.3);
    const targetIdx = idx !== -1 ? idx : selectedCueIdx;
    const cue = project.cues[targetIdx];
    if (!cue) return;
    const splitTime =
      idx !== -1
        ? Math.round(currentTime * 10) / 10
        : Math.round(((cue.start + cue.end) / 2) * 10) / 10;
    if (splitTime <= cue.start + 0.2 || splitTime >= cue.end - 0.2) {
      onNotify('Move playhead inside a scene to split.');
      return;
    }
    const words = cue.text.trim().split(/\s+/);
    const ratio = (splitTime - cue.start) / Math.max(0.1, cue.end - cue.start);
    const splitWord = Math.max(1, Math.min(words.length - 1, Math.round(words.length * ratio)));
    const firstText = words.length > 1 ? words.slice(0, splitWord).join(' ') : cue.text;
    const secondText = words.length > 1 ? words.slice(splitWord).join(' ') : cue.text;
    const first: Cue = { ...cue, end: splitTime, text: firstText };
    const second: Cue = {
      ...cue,
      start: splitTime,
      text: secondText,
      title: cue.title ? `${cue.title} (2)` : `Scene ${targetIdx + 2}`,
    };
    const nextCues = [
      ...project.cues.slice(0, targetIdx),
      first,
      second,
      ...project.cues.slice(targetIdx + 1),
    ];
    onUpdateProject({ cues: nextCues });
    setSelectedCueIdx(targetIdx + 1);
    onNotify(`Split scene at ${splitTime.toFixed(1)}s`);
  };

  // NLE Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo?.();
        else onUndo?.();
        return;
      }
      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (e.key.toLowerCase() === 'k') setIsPlaying(false);
        else handleTogglePlay();
      } else if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        handleScrub(Math.max(0, currentTime - 1));
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleScrub(Math.min(duration, currentTime + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleScrub(Math.max(0, Math.round((currentTime - 0.1) * 10) / 10));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleScrub(Math.min(duration, Math.round((currentTime + 0.1) * 10) / 10));
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleGenerateVoice = async () => {
    setIsGeneratingAudio(true);
    onNotify('Generating voiceover…');
    try {
      onUpdateProject(await generateVoice(project, sidecarUrl));
      onNotify('Voiceover ready. Preview it in Studio before rendering.');
      setTab(project.cartoon ? 'Visual' : 'Video/Audio');
    } catch (e: any) {
      console.error(e);
      onNotify(`Voiceover generation failed: ${e.message}`);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleUploadVoice = async (file: File) => {
    setIsGeneratingAudio(true);
    onNotify(`Uploading voiceover ${file.name}...`);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read audio file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/voice/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          data_base64: dataBase64,
          fps: 30,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data.audio_path || !data.stream_url || !(data.duration > 0)) {
        throw new Error('Choose a playable audio file with a valid duration.');
      }
      let updatedCues = project.cues;
      if (!project.fromSrt && data.duration && data.duration > 0 && project.cues.length > 0) {
        const oldTotal = project.cues.at(-1)?.end || 0;
        if (oldTotal > 0 && Math.abs(oldTotal - data.duration) > 0.5) {
          const scale = data.duration / oldTotal;
          updatedCues = project.cues.map((c) => ({
            ...c,
            start: Math.round(c.start * scale * 10) / 10,
            end: Math.round(c.end * scale * 10) / 10,
          }));
        }
      }

      onUpdateProject({
        audioUrl: data.stream_url,
        audioPath: data.audio_path,
        audioLocalPath: data.audio_path,
        generatedVoiceSignature: undefined,
        rmsPath: data.rms_path,
        duration: data.duration,
        cues: updatedCues,
      });
      onNotify(`🎙️ Uploaded ${file.name} (${data.duration || 0}s) & extracted lip-sync!`);
      setTab(project.cartoon ? 'Visual' : 'Video/Audio');
    } catch (e: any) {
      console.error(e);
      onNotify(`Voice upload failed: ${e.message}`);
    } finally {
      setIsGeneratingAudio(false);
    }
  };


  return (
    <div
      ref={editorRef}
      className="editor relative"
      style={{
        gridTemplateColumns: `${panelSizes.left}px minmax(260px, 1fr) ${panelSizes.right}px`,
        gridTemplateRows: `minmax(240px, 1fr) ${panelSizes.bottom}px`,
      }}
    >
      {/* Left Library Resizer */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize project library"
        title="Drag to resize library (double-click to reset)"
        onPointerDown={(e) => startResize('left', e)}
        onDoubleClick={() => setPanelSizes((s) => ({ ...s, left: 240 }))}
        style={{ left: `${panelSizes.left - 3}px`, bottom: `${panelSizes.bottom}px` }}
        className={`hidden md:block absolute top-0 w-[6px] z-30 cursor-col-resize transition-colors ${
          resizingPane === 'left' ? 'bg-accent' : 'hover:bg-accent/50'
        }`}
      />

      {/* Right Inspector Resizer */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize inspector"
        title="Drag to resize inspector (double-click to reset)"
        onPointerDown={(e) => startResize('right', e)}
        onDoubleClick={() => setPanelSizes((s) => ({ ...s, right: 300 }))}
        style={{ right: `${panelSizes.right - 3}px`, bottom: `${panelSizes.bottom}px` }}
        className={`hidden md:block absolute top-0 w-[6px] z-30 cursor-col-resize transition-colors ${
          resizingPane === 'right' ? 'bg-accent' : 'hover:bg-accent/50'
        }`}
      />

      {/* Bottom Timeline Resizer */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize timeline"
        title="Drag to resize timeline (double-click to reset)"
        onPointerDown={(e) => startResize('bottom', e)}
        onDoubleClick={() => setPanelSizes((s) => ({ ...s, bottom: 210 }))}
        style={{ bottom: `${panelSizes.bottom - 3}px` }}
        className={`hidden md:block absolute left-0 right-0 h-[6px] z-30 cursor-row-resize transition-colors ${
          resizingPane === 'bottom' ? 'bg-accent' : 'hover:bg-accent/50'
        }`}
      />
      <StudioStoryboard
        cues={project.cues}
        projectName={project.name}
        audioUrl={project.audioUrl}
        sidecarUrl={sidecarUrl}
        mediaBin={project.mediaBin}
        audioMix={project.audioMix}
        selectedCueIdx={selectedCueIdx}
        onSelectCue={handleSelectCue}
        onAddScene={handleAddScene}
        onOpenScriptModal={onOpenScriptModal}
        onAddMediaAsset={(asset: MediaAsset) =>
          onUpdateProject({ mediaBin: [...(project.mediaBin || []), asset] })
        }
        onRemoveMediaAsset={(id: string) =>
          onUpdateProject({ mediaBin: (project.mediaBin || []).filter((m) => m.id !== id) })
        }
        onAssignSceneBg={(url: string) => {
          handleUpdateCue(selectedCueIdx, { ai_bg: url });
          onNotify(`Assigned background to Scene ${selectedCueIdx + 1}`);
        }}
        onUpdateAudioMix={(patch: Partial<AudioMixSettings>) =>
          onUpdateProject({
            audioMix: {
              voiceVolume: 1,
              bgmVolume: 0.25,
              autoDuck: true,
              ...project.audioMix,
              ...patch,
            },
          })
        }
      />

      <StudioStage
        project={project}
        sidecarUrl={sidecarUrl}
        currentCue={currentCue}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onTimeSync={(t) => setCurrentTime(t)}
        onPlaybackEnded={() => {
          setIsPlaying(false);
          setCurrentTime(duration);
        }}
        onPreviewModeChange={(mode) => {
          setIsPlaying(false);
          setIsRenderedVideoActive(mode === 'rendered' && !!project.lastRenderUrl);
        }}
        onPrevScene={() => handleSelectCue(Math.max(0, selectedCueIdx - 1))}
        onNextScene={() => handleSelectCue(Math.min(project.cues.length - 1, selectedCueIdx + 1))}
        onUpdateProject={onUpdateProject}
        onRenderVideo={onRenderVideo}
        isRenderingVideo={isRenderingVideo}
        renderProgress={renderProgress}
        renderError={renderError}
        onDismissError={onDismissRenderMessage}
        onPasteSceneJson={() => setSceneJsonOpen(true)}
        isDirectingScenes={isDirectingScenes}
        onOpenSceneTools={() => {
          setTab('Visual');
          document.getElementById('studio-inspector')?.scrollIntoView({ block: 'nearest' });
        }}
      />

      <StudioInspector
        project={project}
        selectedCueIdx={selectedCueIdx}
        tab={tab}
        onTabChange={setTab}
        onUpdateProject={onUpdateProject}
        onUpdateCue={handleUpdateCue}
        onGenerateVoice={handleGenerateVoice}
        onUploadVoice={handleUploadVoice}
        onRenderVideo={onRenderVideo}
        onOpenScriptModal={onOpenScriptModal}
        isRenderingVideo={isRenderingVideo}
        isGeneratingAudio={isGeneratingAudio}
        sidecarUrl={sidecarUrl}
        onNotify={onNotify}
        onPasteSceneJson={() => setSceneJsonOpen(true)}
        isDirectingScenes={isDirectingScenes}
        onDirectingChange={setIsDirectingScenes}
      />

      {isSceneJsonOpen && project.cartoon && <SceneJsonDialog
        project={project} cartoon={project.cartoon} sidecarUrl={sidecarUrl}
        onClose={() => setSceneJsonOpen(false)}
        onApply={(cartoon) => {
          onUpdateProject({ cartoon });
          setSceneJsonOpen(false);
          setTab('Visual');
          onNotify('Scene JSON applied.');
        }}
      />}

      <StudioTimeline
        cues={project.cues}
        selectedCueIdx={selectedCueIdx}
        currentTime={currentTime}
        duration={duration}
        hasAudio={!!project.audioUrl || !!project.lastRenderUrl}
        audioSourceUrl={project.audioUrl || project.lastRenderUrl}
        bgmName={project.audioMix?.bgmName}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={onUndo}
        onRedo={onRedo}
        onSplitAtPlayhead={handleSplitAtPlayhead}
        onTrimCue={handleTrimCue}
        onSelectCue={handleSelectCue}
        onScrub={handleScrub}
        onOpenScriptModal={onOpenScriptModal}
      />
    </div>
  );
};
