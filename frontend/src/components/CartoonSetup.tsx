import React, { useState } from 'react';
import { Sparkles, UserPlus } from 'lucide-react';
import { CARTOON_CAST, CARTOON_CAST_STORAGE_KEY, CARTOON_LOOKS, cartoonRequest } from '../cartoon';
import type { CartoonCharacter, CartoonProject } from '../cartoon';
import type { Cue, Project } from '../types';

interface CartoonSetupProps {
  sidecarUrl: string;
  name: string;
  lang: string;
  aspect: Project['aspect'];
  accounts: string[];
  account: string;
  initialTopic?: string;
  onAccountChange: (account: string) => void;
  onCreate: (title: string, cues: Cue[], cartoon: CartoonProject) => void;
}

const field = 'bg-field border border-line rounded-md px-2 py-1.5 text-xs';
const labels = { storybook: 'Storybook', ink: 'Ink sketch', chibi: 'Chibi' };
const startCharacter = { name: '', role: '', skin: '#af7150', outfit: '#536d87', voice: 'bn-BD-NabanitaNeural', hair: 'short' } as const;

export function CartoonSetup({ sidecarUrl, name, lang, aspect, accounts, account, initialTopic, onAccountChange, onCreate }: CartoonSetupProps) {
  const [custom, setCustom] = useState<CartoonCharacter[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(CARTOON_CAST_STORAGE_KEY) || '[]');
      return Array.isArray(stored) ? stored : [];
    } catch { return []; }
  });
  const [selected, setSelected] = useState<string[]>(['mili', 'emon']);
  const [characterDraft, setCharacterDraft] = useState<Omit<CartoonCharacter, 'id'>>(startCharacter);
  const [adding, setAdding] = useState(false);
  const [topic, setTopic] = useState(initialTopic || '');
  const [seconds, setSeconds] = useState(30);
  const [look, setLook] = useState<CartoonProject['look']>('storybook');
  const [model, setModel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<{ title: string; cues: Cue[]; key: string }>();
  const library = [...CARTOON_CAST, ...custom];
  const characters = selected.flatMap(id => library.filter(person => person.id === id));
  const input = {
    idea: topic.trim(), lang, aspect, target_seconds: seconds, look, account,
    model: model.trim() || undefined, characters,
  };
  const key = JSON.stringify(input);
  const current = draft?.key === key ? draft : undefined;

  function addCharacter() {
    const person = { ...characterDraft, id: `custom-${crypto.randomUUID().slice(0, 12)}`, name: characterDraft.name.trim(), role: characterDraft.role.trim() };
    if (!person.name || !person.role) return;
    const next = [...custom, person];
    try {
      localStorage.setItem(CARTOON_CAST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      setError('This browser could not save the character library. The character is available for this project.');
    }
    setCustom(next);
    setSelected(previous => previous.length < 6 ? [...previous, person.id] : previous);
    setAdding(false);
    setCharacterDraft(startCharacter);
  }

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const result = await cartoonRequest<{ title: string; cues: Cue[] }>(sidecarUrl, 'script', input);
      setDraft({ ...result, key });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-line bg-field/40 p-3">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Choose your cast</h3>
          <button type="button" onClick={() => setAdding(!adding)} className="flex items-center gap-1 text-xs">
            <UserPlus className="h-4 w-4" /> Custom character
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {library.map(person => (
            <button key={person.id} type="button" aria-pressed={selected.includes(person.id)}
              disabled={selected.length >= 6 && !selected.includes(person.id)}
              onClick={() => setSelected(prev => prev.includes(person.id) ? prev.filter(id => id !== person.id) : [...prev, person.id])}
              className={`flex min-w-0 items-center gap-2 border px-2 py-2 text-left ${selected.includes(person.id) ? 'border-accent bg-selected' : 'border-line bg-panel'}`}>
              <span className="flex h-8 w-8 shrink-0 flex-col items-center justify-end overflow-hidden rounded border border-line" aria-hidden="true">
                <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: person.skin }} />
                <span className="h-3 w-6 rounded-t-lg" style={{ backgroundColor: person.outfit }} />
              </span>
              <span className="truncate text-xs font-semibold" title={person.role}>{person.name}</span>
            </button>
          ))}
        </div>
        {adding && (
          <div className="mt-3 grid grid-cols-2 gap-x-3">
            <label>Name<input className={field} value={characterDraft.name} maxLength={60} onChange={e => setCharacterDraft({ ...characterDraft, name: e.target.value })} /></label>
            <label>Role and speaking style<input className={field} value={characterDraft.role} maxLength={160} onChange={e => setCharacterDraft({ ...characterDraft, role: e.target.value })} /></label>
            <label>Hair or headwear<select className={field} value={characterDraft.hair} onChange={e => setCharacterDraft({ ...characterDraft, hair: e.target.value as CartoonCharacter['hair'] })}>
              <option value="short">Short hair</option><option value="bun">Bun</option><option value="scarf">Scarf</option><option value="bald">Bald</option>
            </select></label>
            <label>Bengali voice<select className={field} value={characterDraft.voice} onChange={e => setCharacterDraft({ ...characterDraft, voice: e.target.value })}>
              <option value="bn-BD-NabanitaNeural">Nabanita</option><option value="bn-BD-PradeepNeural">Pradeep</option>
            </select></label>
            <label>Skin tone<input type="color" className="h-8 px-1 py-0" value={characterDraft.skin} onChange={e => setCharacterDraft({ ...characterDraft, skin: e.target.value })} /></label>
            <label>Outfit colour<input type="color" className="h-8 px-1 py-0" value={characterDraft.outfit} onChange={e => setCharacterDraft({ ...characterDraft, outfit: e.target.value })} /></label>
            <button type="button" className="col-span-2 mt-2 text-xs" disabled={!characterDraft.name.trim() || !characterDraft.role.trim()} onClick={addCharacter}>Save character to library</button>
          </div>
        )}
      </section>

      <section>
        <h3 className="font-semibold">Draft the script</h3>
        <label>Story idea<textarea className={field} rows={3} maxLength={4000} value={topic} onChange={e => setTopic(e.target.value)} placeholder="মিলি দাদির হারানো চাবি খুঁজতে বের হয়…" /></label>
        <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-4">
          <label>Target duration<select className={field} value={seconds} onChange={e => setSeconds(Number(e.target.value))}>{[15, 30, 45, 60, 90, 120].map(s => <option key={s} value={s}>{s} seconds</option>)}</select></label>
          <label>Drawing style<select className={field} value={look} onChange={e => setLook(e.target.value as CartoonProject['look'])}>{CARTOON_LOOKS.map(value => <option key={value} value={value}>{labels[value]}</option>)}</select></label>
          <label>Antigravity account<select className={field} value={account} onChange={e => onAccountChange(e.target.value)}>{accounts.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Model (optional)<input className={field} value={model} maxLength={100} onChange={e => setModel(e.target.value)} placeholder="Account default" /></label>
        </div>
        <button type="button" disabled={busy || !topic.trim() || !characters.length} onClick={generate} className="primary mt-2 flex items-center gap-2 text-xs">
          <Sparkles className="h-4 w-4" /> {busy ? 'Antigravity is writing…' : 'Generate script with Antigravity'}
        </button>
        {error && <p role="alert" className="mt-2 break-words text-xs text-red-400">{error}</p>}
      </section>

      {current && (
        <section className="space-y-2">
          <h3 className="font-semibold">Review dialogue and subtitles</h3>
          {current.cues.map((cue, index) => {
            const update = (patch: Partial<Cue>) => setDraft({ ...current, cues: current.cues.map((line, i) => i === index ? { ...line, ...patch } : line) });
            return <div key={index} className="rounded-lg border border-line bg-field/40 p-2">
              <div className="flex items-center gap-2">
                <strong className="min-w-0 flex-1 text-xs">{cue.title}</strong>
                <select aria-label={`Speaker for line ${index + 1}`} value={cue.character_id} className={`${field} w-auto max-w-[50%]`} onChange={e => {
                  const person = characters.find(item => item.id === e.target.value);
                  if (person) update({ character_id: person.id, speaker: person.name });
                }}>{characters.map(person => <option value={person.id} key={person.id}>{person.name}</option>)}</select>
              </div>
              <label className="mt-1">Dialogue<textarea rows={2} maxLength={500} value={cue.text} onChange={e => update({ text: e.target.value })} className={field} /></label>
              <label className="mt-1">Subtitle<input maxLength={280} value={cue.caption || ''} onChange={e => update({ caption: e.target.value })} className={field} /></label>
            </div>;
          })}
          <button type="button" className="primary text-xs" disabled={busy || current.cues.some(c => !c.text.trim())}
            onClick={() => onCreate(name.trim() || current.title, current.cues, { characters, look, model: input.model })}>
            Open in Studio
          </button>
        </section>
      )}
    </div>
  );
}

