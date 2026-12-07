import React, { useState, useEffect, useRef } from 'react';
import { Project, Cue } from '../types';
import { generateVoice, RenderProgress } from '../videoGeneration';
import { SceneJsonDialog } from './SceneJsonDialog';
import { StudioStoryboard } from './StudioStoryboard';
import { StudioStage } from './StudioStage';
import { StudioInspector } from './StudioInspector';
import { StudioTimeline } from './StudioTimeline';

interface StudioPageProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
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
  const [selectedCueIdx, setSelectedCueIdx] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [tab, setTab] = useState<'Visual' | 'Voice' | 'Video/Audio' | 'Script'>('Visual');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const playbackStartRef = useRef(0);

  const cueEnd = project.cues.at(-1)?.end || 0;
  const duration = project.cartoon ? Math.max(cueEnd, project.duration || 0) : cueEnd;
  const currentCue = project.cues[selectedCueIdx] || project.cues[0];

  // Sync HTML5 Audio element
  useEffect(() => {
    if (!project.audioUrl) return;

    const audio = new Audio(project.audioUrl);
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [project.audioUrl]);

  // Update selected cue when currentTime changes
  useEffect(() => {
    const idx = project.cues.findIndex((c) => currentTime >= c.start && currentTime < c.end);
    if (idx !== -1 && idx !== selectedCueIdx) {
      setSelectedCueIdx(idx);
    }
  }, [currentTime, project.cues]);

  // Animation Loop for timeline playback
  useEffect(() => {
    if (!isPlaying) {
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
    <div className="editor">
      <StudioStoryboard
        cues={project.cues}
        projectName={project.name}
        audioUrl={project.audioUrl}
        selectedCueIdx={selectedCueIdx}
        onSelectCue={handleSelectCue}
        onAddScene={handleAddScene}
        onOpenScriptModal={onOpenScriptModal}
      />

      <StudioStage
        project={project}
        sidecarUrl={sidecarUrl}
        currentCue={currentCue}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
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
        hasAudio={!!project.audioUrl}
        onSelectCue={handleSelectCue}
        onScrub={handleScrub}
        onOpenScriptModal={onOpenScriptModal}
      />
    </div>
  );
};
