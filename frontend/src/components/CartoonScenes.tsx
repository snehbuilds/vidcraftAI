import React, { useEffect, useRef, useState } from 'react';
import { Download, FileJson, Sparkles } from 'lucide-react';
import {
  CARTOON_ACTIONS, CARTOON_CAMERAS, CARTOON_ENVIRONMENTS, CARTOON_EXPRESSIONS, CARTOON_PROPS,
  cartoonPlanInput, cartoonRequest, cartoonSceneRequest, hasCurrentCartoonPlan,
} from '../cartoon';
import type { CartoonActor, CartoonPlan, CartoonShot } from '../cartoon';
import type { Cue, Project } from '../types';
import { hasCurrentVoiceover } from '../videoGeneration';

interface CartoonScenesProps {
  project: Project;
  selectedCueIdx: number;
  sidecarUrl: string;
  isRenderingVideo: boolean;
  onUpdateProject: (patch: Partial<Project>) => void;
  onUpdateCue: (index: number, patch: Partial<Cue>) => void;
  onOpenVoice: () => void;
  onRenderVideo: () => Promise<void>;
  busy: boolean;
  onDirectingChange: (active: boolean) => void;
  onPasteSceneJson: () => void;
  onNotify?: (message: string) => void;
}

export function CartoonScenes({
  project, selectedCueIdx, sidecarUrl, isRenderingVideo, onUpdateProject, onUpdateCue, onOpenVoice, onRenderVideo, onPasteSceneJson, onNotify, busy, onDirectingChange,
}: CartoonScenesProps) {
  const [error, setError] = useState('');
  const cartoon = project.cartoon!;
  const cue = project.cues[selectedCueIdx];
  const ready = hasCurrentCartoonPlan(project);
  const voiceReady = hasCurrentVoiceover(project);
  const shot = ready ? cartoon.plan?.shots[selectedCueIdx] : undefined;

  async function generateScenes() {
    onDirectingChange(true);
    setError('');
    try {
      const plan = await cartoonRequest<CartoonPlan>(sidecarUrl, 'scenes', cartoonSceneRequest(project, cartoon));
      onUpdateProject({ cartoon: { ...cartoon, plan, planInput: cartoonPlanInput(project.cues) } });
      onNotify?.('Scene JSON ready. Play the cartoon or adjust the selected shot.');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      onDirectingChange(false);
    }
  }

  function updateShot(updated: Partial<CartoonShot>) {
    if (!cartoon.plan || !shot) return;
    const shots = cartoon.plan.shots.map((item, index) => index === selectedCueIdx ? { ...item, ...updated } : item);
    onUpdateProject({ cartoon: { ...cartoon, plan: { version: 1, shots } } });
  }

  function updateActor(index: number, updated: Partial<CartoonActor>) {
    if (shot) updateShot({ actors: shot.actors.map((actor, i) => index === i ? { ...actor, ...updated } : actor) });
  }

  function download() {
    const blob = new Blob([JSON.stringify({
      aspect: project.aspect, look: cartoon.look, characters: cartoon.characters,
      cues: project.cues, plan: cartoon.plan,
    }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'scene.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-semibold text-text">Scene source</h4>
        {ready && <span className="text-muted">{cartoon.plan?.shots.length} shots</span>}
      </div>
      <button type="button" className="scene-paste-toolbar w-full" onClick={onPasteSceneJson}
        disabled={isRenderingVideo || busy}><FileJson className="h-4 w-4" /> Paste scene JSON</button>
      {!voiceReady && <button onClick={onOpenVoice} className="w-full border border-line text-left">
        Generate or upload the voiceover
      </button>}
      {!ready && cartoon.plan && <p className="text-muted">The script changed. Paste or generate matching scenes.</p>}
      <button type="button" className="primary flex w-full items-center justify-center gap-2 text-xs"
        disabled={busy || isRenderingVideo || !voiceReady || !project.cues.length} onClick={generateScenes}>
        <Sparkles className="w-4 h-4" />
        {busy ? 'Antigravity is directing…' : ready ? 'Regenerate scene JSON' : 'Generate scene JSON'}
      </button>
      {error && <p role="alert" className="break-words text-red-400">{error}</p>}
      {ready && <button type="button" className="flex w-full items-center gap-2 border border-line text-left" onClick={download}><Download className="w-4 h-4" /> Download scene.json</button>}
      {ready && voiceReady && <div className="rounded-lg border border-accent/30 bg-selected p-3">
        <strong className="block text-accent">Headless Antigravity pipeline</strong>
        <span className="mt-1 block text-[11px] text-muted">Uses the selected cast, scene JSON, voiceover, and deterministic renderer to create the final MP4.</span>
        <button type="button" className="primary mt-2 flex w-full items-center justify-center gap-2 text-xs" disabled={busy || isRenderingVideo} onClick={onRenderVideo}>
          <Sparkles className="h-4 w-4" /> {isRenderingVideo ? 'Rendering video…' : 'Create video with Antigravity'}
        </button>
      </div>}

      {shot && cue && <fieldset disabled={busy || isRenderingVideo} className="space-y-2">
        <legend className="mb-2 font-semibold">{cue.title || `Scene ${selectedCueIdx + 1}`}</legend>
        <label className="mt-0">Location<select value={shot.environment} onChange={e => updateShot({ environment: e.target.value as CartoonShot['environment'] })}>
          {CARTOON_ENVIRONMENTS.map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>
        <label className="mt-0">Camera<select value={shot.camera} onChange={e => updateShot({ camera: e.target.value as CartoonShot['camera'] })}>
          {CARTOON_CAMERAS.map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>
        {shot.actors.map((actor, index) => {
          const person = cartoon.characters.find(item => item.id === actor.character_id);
          return <div key={actor.character_id} className="rounded-md border border-line p-2">
            <strong>{person?.name}</strong>
            <label className="mt-1">Position
              <input type="range" min={0.15} max={0.85} step={0.01} value={actor.x} onChange={e => updateActor(index, { x: Number(e.target.value) })} />
            </label>
            <div className="grid grid-cols-2 gap-1">
              <label className="mt-0">Action<select value={actor.action} onChange={e => updateActor(index, { action: e.target.value as CartoonActor['action'] })}>
                {CARTOON_ACTIONS.map(value => <option key={value} value={value}>{value}</option>)}
              </select></label>
              <label className="mt-0">Expression<select value={actor.expression} onChange={e => updateActor(index, { expression: e.target.value as CartoonActor['expression'] })}>
                {CARTOON_EXPRESSIONS.map(value => <option key={value} value={value}>{value}</option>)}
              </select></label>
            </div>
            <label className="mt-1">Prop<select value={actor.prop ?? 'none'} onChange={e => updateActor(index, { prop: e.target.value as CartoonActor['prop'] })}>
              {CARTOON_PROPS.map(value => <option key={value} value={value}>{value}</option>)}
            </select></label>
          </div>;
        })}
        <label className="mt-0">Subtitle<textarea rows={2} maxLength={280} value={cue.caption ?? cue.text} onChange={e => onUpdateCue(selectedCueIdx, { caption: e.target.value })} /></label>
      </fieldset>}
    </div>
  );
}

export function CartoonPreview({ project, duration, currentTime, sidecarUrl }: { project: Project; duration: number; currentTime: number; sidecarUrl: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const origin = new URL(sidecarUrl).origin;
  const doc = {
    aspect: project.aspect, duration, cues: project.cues,
    characters: project.cartoon?.characters, look: project.cartoon?.look, plan: project.cartoon?.plan,
  };

  function sendDocument() {
    ref.current?.contentWindow?.postMessage({ type: 'vidcraft-cartoon-document', document: doc }, origin);
  }
  function seek() {
    ref.current?.contentWindow?.postMessage({ type: 'vidcraft-cartoon-seek', time: currentTime }, origin);
  }
  useEffect(sendDocument, [project.cartoon, project.cues, project.aspect, duration, origin]);
  useEffect(seek, [currentTime, origin]);

  return <iframe ref={ref} title="Cartoon scene preview"
    src={`${sidecarUrl.replace(/\/$/, '')}/ai/cartoon/player/`}
    onLoad={() => { sendDocument(); seek(); }}
    className="studio-frame border-0 bg-black" />;
}

