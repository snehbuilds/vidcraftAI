import { useEffect, useRef, useState } from 'react';
import { Clipboard, FileJson, X } from 'lucide-react';
import { cartoonPlanInput, cartoonRequest, cartoonSceneRequest } from '../cartoon';
import type { CartoonPlan, CartoonProject } from '../cartoon';
import type { Project } from '../types';
import { Button } from './ui/Button';
import { Textarea } from './ui/Input';

interface SceneJsonDialogProps {
  project: Project;
  cartoon: CartoonProject;
  sidecarUrl: string;
  onApply: (cartoon: CartoonProject) => void;
  onClose: () => void;
}

export function SceneJsonDialog({ project, cartoon, sidecarUrl, onApply, onClose }: SceneJsonDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState('');
  const [problem, setProblem] = useState('');
  const [prompt, setPrompt] = useState('');
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState<'prompt' | 'import' | null>(null);
  const request = cartoonSceneRequest(project, cartoon);
  const matches = project.cues.length;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector('textarea')?.focus();
    return () => element?.close();
  }, []);

  async function copyPrompt() {
    setPending('prompt');
    setProblem('');
    setCopied(false);
    try {
      const result = await cartoonRequest<{ prompt: string }>(sidecarUrl, 'scene-prompt', request);
      setPrompt(result.prompt);
      try {
        await navigator.clipboard.writeText(result.prompt);
        setCopied(true);
      } catch {
        // The read-only prompt remains available when clipboard access is unavailable.
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setPending(null);
    }
  }

  async function applyScene() {
    setPending('import');
    setProblem('');
    try {
      const plan = await cartoonRequest<CartoonPlan>(sidecarUrl, 'scene-import', { ...request, source });
      onApply({ ...cartoon, plan, planInput: cartoonPlanInput(project.cues) });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setPending(null);
    }
  }

  return (
    <dialog ref={dialog} className="scene-import" aria-labelledby="scene-import-title"
      onCancel={e => { e.preventDefault(); if (!pending) onClose(); }}>
      <header className="scene-import-header">
        <div className="flex items-center gap-3">
          <FileJson className="shrink-0 text-accent" aria-hidden="true" />
          <h2 id="scene-import-title">Paste scene JSON</h2>
        </div>
        <Button type="button" aria-label="Close scene editor" variant="ghost" size="icon" disabled={!!pending} onClick={onClose}><X /></Button>
      </header>
      <div className="scene-import-body">
        <div className="min-w-0">
          <label htmlFor="scene-json-source" className="mt-0">Scene JSON</label>
          <Textarea id="scene-json-source" spellCheck={false} autoCapitalize="off" autoComplete="off"
            maxLength={250_000} rows={12} disabled={!!pending} value={source}
            onChange={e => setSource(e.target.value)}
            placeholder={'{\n  "version": 1,\n  "shots": […]\n}'} />
          {problem && <p role="alert" className="mt-2 break-words text-sm text-red-400">{problem}</p>}
        </div>
        <aside aria-label="Scene requirements" className="scene-import-guide">
          <h3>Use this project’s script</h3>
          <p>Paste a VidCraft scene export or the JSON reply from Claude. Include one shot per script line in the same order.</p>
          <div className="text-sm font-semibold">{matches} {matches === 1 ? 'shot' : 'shots'} required</div>
          <ul>
            {cartoon.characters.map(person => <li key={person.id}><span>{person.name}</span><code>{person.id}</code></li>)}
          </ul>
          <Button type="button" size="sm" variant="secondary" disabled={!!pending || !matches} onClick={copyPrompt}>
            <Clipboard className="h-4 w-4 shrink-0" /> {pending === 'prompt' ? 'Preparing prompt…' : 'Copy prompt for Claude'}
          </Button>
          {copied && <p role="status">Prompt copied. Paste it into Claude, then bring the JSON reply back here.</p>}
          {prompt && !copied && <><label htmlFor="scene-copy-prompt">Copy this prompt</label><textarea id="scene-copy-prompt" readOnly rows={5} value={prompt} onFocus={e => e.target.select()} /></>}
        </aside>
      </div>
      <footer className="scene-import-footer">
        <p>{cartoon.plan ? 'Applying replaces the current shots for this project.' : 'Applying opens the scene preview.'}</p>
        <div className="flex gap-2">
          <button type="button" disabled={!!pending} onClick={onClose}>Cancel</button>
          <button type="button" className="primary" disabled={!!pending || !source.trim() || !matches} onClick={applyScene}>
            {pending === 'import' ? 'Checking JSON…' : 'Apply and preview'}
          </button>
        </div>
      </footer>
    </dialog>
  );
}

