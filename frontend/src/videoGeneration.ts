import type { Cue, Project } from './types';
import { hasCurrentCartoonPlan } from './cartoon';

export interface RenderOptions {
  quality: '720p' | '1080p' | '4K';
  fps: 30 | 60;
}

export interface RenderProgress {
  percent: number;
  message: string;
}

interface VoiceResult {
  audio_path: string;
  stream_url: string;
  rms_path: string;
  duration: number;
  cues?: Cue[];
}

interface RenderResult {
  stream_url: string;
  filename: string;
  filesize_mb: number;
}

interface RenderJob extends RenderProgress {
  status: 'running' | 'done' | 'error';
  error?: string;
  warning?: string;
  result?: RenderResult;
}

async function request<T>(base: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`${base.replace(/\/$/, '')}${path}`, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(typeof detail === 'string' ? detail : `Request failed (HTTP ${response.status})`);
  }
  if (!data) throw new Error('The render service returned an empty or invalid response.');
  return data;
}

function voiceSignature(project: Project): string {
  const cues = project.cues.map(({ text, speaker, voice, rate, pitch, character_id }) =>
    project.cartoon ? [text, speaker, voice, rate, pitch, character_id] : [text, speaker, voice, rate, pitch]);
  return JSON.stringify([
    project.provider, project.lang, project.voice, project.speed, cues,
    ...(project.cartoon ? [project.cartoon.characters] : []),
  ]);
}

export function hasCurrentVoiceover(project: Project): boolean {
  return !!(project.audioLocalPath || project.audioPath) && (
    project.generatedVoiceSignature === undefined || project.generatedVoiceSignature === voiceSignature(project)
  );
}

export async function generateVoice(project: Project, base: string): Promise<Partial<Project>> {
  const spokenCues = project.cues.filter((cue) => cue.text.trim());
  if (!spokenCues.length) throw new Error('Add narration to a scene or upload a voiceover.');

  const provider = (project.provider || 'edge_tts').replace('edge-tts', 'edge_tts');
  const language = project.lang || 'en';
  const voice = project.voice || ({ bn: provider === 'deepgram-flux' ? 'flux-afsana-bn' : 'bn-BD-NabanitaNeural', hi: provider === 'deepgram-flux' ? 'flux-ajay-hi' : 'hi-IN-MadhurNeural' }[language] ?? 'en-US-JennyNeural');
  const shared = { provider, language, speed: project.speed || 1, fps: 30 };
  function sceneVoice(cue: Cue): string {
    const person = project.cartoon?.characters.find(member => member.id === cue.character_id);
    if (!person || provider !== 'edge_tts') return cue.voice || voice;
    if (cue.voice) return cue.voice;
    if (language === 'bn') return person.voice;
    const lowerVoice = person.voice.includes('Pradeep');
    if (language === 'hi') return lowerVoice ? 'hi-IN-MadhurNeural' : 'hi-IN-SwaraNeural';
    return lowerVoice ? 'en-US-GuyNeural' : 'en-US-JennyNeural';
  }
  const multiVoice = spokenCues.some((cue) => cue.character_id || cue.voice || cue.speaker || cue.pitch || cue.rate);
  const audio = multiVoice
    ? await request<VoiceResult>(base, '/pipeline/voice-studio-multi', {
        ...shared,
        default_voice: voice,
        segments: spokenCues.map((cue) => ({
          text: cue.text, title: cue.title, environment: cue.environment, speaker: cue.speaker,
          rate: cue.rate, pitch: cue.pitch, voice: sceneVoice(cue),
        })),
      })
    : await request<VoiceResult>(base, '/pipeline/voice-studio', {
        ...shared, voice, align_subtitles: false, text: spokenCues.map((cue) => cue.text).join(' '),
      });

  if (!audio.audio_path || !audio.stream_url || !Number.isFinite(audio.duration) || audio.duration <= 0) {
    throw new Error('Voice generation did not return playable audio.');
  }

  let cues = project.cues;
  const end = cues.at(-1)?.end || 0;
  if (!project.fromSrt && end > 0) {
    // Exact segment timing is usable when every scene participates in synthesis.
    const timings = audio.cues;
    cues = timings?.length === cues.length
      ? cues.map((cue, index) => ({ ...cue, start: timings[index].start, end: timings[index].end }))
      : cues.map((cue) => ({ ...cue, start: cue.start * audio.duration / end, end: cue.end * audio.duration / end }));
  }

  return {
    audioUrl: new URL(audio.stream_url, base).href,
    audioPath: audio.audio_path,
    audioLocalPath: audio.audio_path,
    rmsPath: audio.rms_path,
    generatedVoiceSignature: voiceSignature(project),
    duration: audio.duration,
    cues,
  };
}

export async function renderProject(
  project: Project,
  base: string,
  options: RenderOptions,
  updateProject: (patch: Partial<Project>) => void,
  reportProgress: (progress: RenderProgress) => void,
): Promise<{ filename: string; warning?: string }> {
  if (!project.cues.length) throw new Error('Add a scene before rendering.');
  if (project.cartoon && !hasCurrentVoiceover(project)) {
    throw new Error('Generate or upload the voiceover before rendering the cartoon.');
  }
  if (project.cartoon && !hasCurrentCartoonPlan(project)) {
    throw new Error('Generate scene JSON in the Visual inspector before rendering the cartoon.');
  }
  let result: RenderResult;
  let warning: string | undefined;

  if (project.torqueSource) {
    reportProgress({ percent: 15, message: 'Rendering TorqueTalk video…' });
    result = await request(base, '/torque/render', {
      ...project.torqueSource, cues: project.cues, provider: project.provider,
      voice: project.voice, force_voice: !!project.torqueVoiceDirty,
    });
  } else {
    if (!hasCurrentVoiceover(project)) {
      reportProgress({ percent: 5, message: 'Generating voiceover…' });
      let audio;
      try {
        audio = await generateVoice(project, base);
      } catch (error) {
        throw new Error(`Voiceover failed: ${error instanceof Error ? error.message : String(error)}`);
      }
      updateProject(audio);
      project = { ...project, ...audio };
    }

    reportProgress({ percent: 10, message: 'Starting video render…' });
    const { job_id } = await request<{ job_id: string }>(base, '/render/export-video-async', {
      project_id: project.id,
      project_name: project.name,
      aspect: project.aspect || '9:16',
      style: project.style || 'folk',
      cues: project.cues,
      audio_path: project.audioLocalPath || project.audioPath,
      duration: project.duration || project.cues.at(-1)?.end,
      preserve_cue_timing: !!project.fromSrt || !!project.cartoon,
      ...options,
      page_name: project.pageName,
      series_tracker: project.seriesTracker,
      cartoon: project.cartoon && {
        characters: project.cartoon.characters, look: project.cartoon.look, plan: project.cartoon.plan,
      },
      use_agy: !!project.useAgy,
      agy_account: project.agyAccount,
    });
    if (!job_id) throw new Error('The render service did not return a job ID.');

    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const job = await request<RenderJob>(base, `/render/progress/${encodeURIComponent(job_id)}`);
      if (job.status === 'error') throw new Error(job.error || job.message || 'Render failed.');
      if (job.status === 'done') {
        if (!job.result) throw new Error('Render finished without an MP4.');
        result = job.result;
        warning = job.warning;
        break;
      }
      if (job.status !== 'running') throw new Error('The render service returned an unknown job status.');
      reportProgress({ percent: Math.max(10, job.percent), message: job.message });
    }
  }

  if (!result.filename || !result.stream_url) throw new Error('Render finished without a playable MP4.');
  updateProject({
    lastRenderUrl: new URL(result.stream_url, base).href,
    lastRenderFilename: result.filename,
    lastRenderSize: result.filesize_mb,
    ...(project.torqueSource ? { torqueVoiceDirty: false } : {}),
  });
  return { filename: result.filename, warning };
}
