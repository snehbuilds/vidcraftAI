import React, { useState, useEffect, useRef } from 'react';
import { Project, Cue } from '../types';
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
}

export const StudioPage: React.FC<StudioPageProps> = ({
  project,
  onUpdateProject,
  onNotify,
  sidecarUrl,
  onOpenScriptModal,
}) => {
  const [selectedCueIdx, setSelectedCueIdx] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [tab, setTab] = useState<'Visual' | 'Voice' | 'Video/Audio' | 'Script'>('Visual');
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const duration = project.cues.at(-1)?.end || 0;
  const currentCue = project.cues[selectedCueIdx] || project.cues[0];

  // Sync HTML5 Audio element
  useEffect(() => {
    if (project.audioUrl) {
      if (!audioRef.current || audioRef.current.src !== project.audioUrl) {
        audioRef.current = new Audio(project.audioUrl);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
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
      audioRef.current.currentTime = Math.min(currentTime, audioRef.current.duration || currentTime);
      audioRef.current.play().catch(() => {});
    }

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      setCurrentTime((prev) => {
        let nextTime = prev;
        if (audioRef.current && !audioRef.current.paused) {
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
    const end = duration;
    const newCue: Cue = {
      start: end,
      end: end + 4,
      text: 'New narration',
      title: 'New scene',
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
    const fullText = project.cues.map((c) => c.text).join(' ').trim() || 'Welcome to VidCraft';
    onNotify(`Generating voiceover audio with ${project.provider}...`);

    try {
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/pipeline/voice-studio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: fullText,
          provider: project.provider || 'sarvam',
          voice: project.voice || 'Jenny',
          language: project.lang || 'en',
          speed: project.speed || 1.0,
          fps: 30,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.stream_url) {
        // Automatically sync cue durations to the generated audio duration
        let updatedCues = project.cues;
        if (data.duration && data.duration > 0 && project.cues.length > 0) {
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
          rmsPath: data.rms_path,
          duration: data.duration,
          cues: updatedCues,
        });
        onNotify(`🎉 Voiceover (${data.duration || 0}s) ready! Click 'Generate Video' to render.`);
        setTab('Video/Audio');
      }
    } catch (e: any) {
      console.error(e);
      onNotify(`Voiceover generation failed: ${e.message}`);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleRenderVideo = async () => {
    setIsRenderingVideo(true);

    let audioPath = project.audioLocalPath || project.audioPath || '';
    let updatedCues = project.cues;
    let dur = duration;

    try {
      if (project.torqueSource) {
        onNotify('Rendering TorqueTalk video with its automotive template...');
        const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/torque/render`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...project.torqueSource, cues: project.cues, provider: project.provider, voice: project.voice, force_voice: !!project.torqueVoiceDirty }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
        onUpdateProject({ lastRenderUrl: data.stream_url, lastRenderFilename: data.filename, lastRenderSize: data.filesize_mb, torqueVoiceDirty: false });
        onNotify(`TorqueTalk video ready: ${data.filename}`);
        setTab('Video/Audio');
        return;
      }
      // 1. Synthesize audio first if not present
      if (!audioPath || !project.audioUrl) {
        onNotify('🎙️ Step 1/2: Synthesizing voiceover audio & mouth lip-sync...');
        const fullText = project.cues.map((c) => c.text).join(' ').trim() || 'Welcome to VidCraft Story';

        const audioRes = await fetch(`${sidecarUrl.replace(/\/$/, '')}/pipeline/voice-studio`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: fullText,
            provider: project.provider || 'edge_tts',
            voice: project.voice || 'bn-BD-NabanitaNeural',
            language: project.lang || 'bn',
            speed: project.speed || 1.0,
            fps: 30,
          }),
        });

        if (audioRes.ok) {
          const audioData = await audioRes.json();
          audioPath = audioData.audio_path || '';
          dur = audioData.duration || dur;

          if (audioData.duration && audioData.duration > 0 && project.cues.length > 0) {
            const oldTotal = project.cues.at(-1)?.end || 0;
            if (oldTotal > 0 && Math.abs(oldTotal - audioData.duration) > 0.4) {
              const scale = audioData.duration / oldTotal;
              updatedCues = project.cues.map((c) => ({
                ...c,
                start: Math.round(c.start * scale * 10) / 10,
                end: Math.round(c.end * scale * 10) / 10,
              }));
            }
          }

          onUpdateProject({
            audioUrl: audioData.stream_url,
            audioPath: audioData.audio_path,
            rmsPath: audioData.rms_path,
            duration: dur,
            cues: updatedCues,
          });
        }
      }

      // 2. Render broadcast video with Apple Silicon VideoToolbox
      onNotify('🎬 Step 2/2: Rendering broadcast video with Apple Silicon VideoToolbox...');
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/render/export-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: project.name,
          aspect: project.aspect || '9:16',
          style: project.style || 'folk',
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
      onUpdateProject({
        lastRenderUrl: data.stream_url,
        lastRenderFilename: data.filename,
        lastRenderSize: data.filesize_mb,
      });
      onNotify(`🎉 Video & audio generated: ${data.filename} (${data.filesize_mb} MB)`);
      setTab('Video/Audio');
    } catch (e: any) {
      console.error(e);
      onNotify(`Video render failed: ${e.message}`);
    } finally {
      setIsRenderingVideo(false);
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
        currentCue={currentCue}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onPrevScene={() => handleSelectCue(Math.max(0, selectedCueIdx - 1))}
        onNextScene={() => handleSelectCue(Math.min(project.cues.length - 1, selectedCueIdx + 1))}
        onUpdateProject={onUpdateProject}
        onRenderVideo={handleRenderVideo}
        isRenderingVideo={isRenderingVideo}
      />

      <StudioInspector
        project={project}
        selectedCueIdx={selectedCueIdx}
        tab={tab}
        onTabChange={setTab}
        onUpdateProject={onUpdateProject}
        onUpdateCue={handleUpdateCue}
        onGenerateVoice={handleGenerateVoice}
        onRenderVideo={handleRenderVideo}
        onOpenScriptModal={onOpenScriptModal}
        isRenderingVideo={isRenderingVideo}
        isGeneratingAudio={isGeneratingAudio}
        sidecarUrl={sidecarUrl}
        onNotify={onNotify}
      />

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
