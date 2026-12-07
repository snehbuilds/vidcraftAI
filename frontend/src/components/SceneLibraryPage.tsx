import React, { useMemo, useState } from 'react';
import { Film, Plus, Trash2 } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input, Select } from './ui/Input';
import { CARTOON_CAMERAS, CARTOON_ENVIRONMENTS, CARTOON_PROPS } from '../cartoon';

type ScenePreset = { id: string; name: string; environment: string; camera: string; prop: string; description: string };
const STORAGE_KEY = 'vidcraft-scene-presets';
const builtIn: ScenePreset[] = [
  { id: 'hospital-room', name: 'Hospital room', environment: 'home', camera: 'medium', prop: 'cup', description: 'Conversation setup for doctor and patient comedy.' },
  { id: 'railway-call', name: 'Railway phone call', environment: 'street', camera: 'close', prop: 'phone', description: 'Alternating close-ups for a phone conversation.' },
  { id: 'neighbourhood-walk', name: 'Neighbourhood walk', environment: 'village', camera: 'wide', prop: 'bag', description: 'Establishing shot for entrances, walking, and reactions.' },
  { id: 'school-mystery', name: 'School mystery', environment: 'school', camera: 'medium', prop: 'book', description: 'Character-led educational or emotional story scene.' },
  { id: 'night-reaction', name: 'Night reaction', environment: 'night', camera: 'close', prop: 'none', description: 'Dramatic close-up for a reveal or punchline.' },
];

function loadCustom(): ScenePreset[] { try { const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }

export const SceneLibraryPage: React.FC = () => {
  const [custom, setCustom] = useState<ScenePreset[]>(loadCustom);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: '', environment: 'home', camera: 'medium', prop: 'none', description: '' });
  const scenes = useMemo(() => [...builtIn, ...custom], [custom]);
  const save = (next: ScenePreset[]) => { setCustom(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); };
  const add = () => { if (!draft.name.trim()) return; save([...custom, { ...draft, id: `scene-${crypto.randomUUID().slice(0, 10)}`, name: draft.name.trim(), description: draft.description.trim() || 'Reusable scene preset.' }]); setDraft({ name: '', environment: 'home', camera: 'medium', prop: 'none', description: '' }); setAdding(false); };
  return <div className="library max-w-[1160px] mx-auto p-8 md:p-11 select-none">
    <div className="heading flex items-end justify-between gap-4 mb-7"><div><small className="text-muted text-[11px] font-bold tracking-wider">SCENE STUDIO</small><h1 className="text-3xl font-extrabold tracking-tight mt-1">Scene library.</h1><p className="text-muted text-sm mt-2 max-w-2xl">Reusable locations, camera language, props, and pacing presets for Antigravity-directed scenes.</p></div><Button variant="primary" onClick={() => setAdding(v => !v)}><Plus className="h-4 w-4" /> New preset</Button></div>
    {adding && <Card className="mb-6"><CardHeader><CardTitle>Create a scene preset</CardTitle><CardDescription>Presets can be used as direction when generating scene JSON.</CardDescription></CardHeader><CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3"><label className="text-xs text-muted">Name<Input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="Tea stall reveal" /></label><label className="text-xs text-muted">Description<Input value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Warm setup for a funny reveal" /></label><label className="text-xs text-muted">Environment<Select value={draft.environment} onChange={e => setDraft({ ...draft, environment: e.target.value })}>{CARTOON_ENVIRONMENTS.map(v => <option key={v}>{v}</option>)}</Select></label><label className="text-xs text-muted">Camera<Select value={draft.camera} onChange={e => setDraft({ ...draft, camera: e.target.value })}>{CARTOON_CAMERAS.map(v => <option key={v}>{v}</option>)}</Select></label><label className="text-xs text-muted">Prop<Select value={draft.prop} onChange={e => setDraft({ ...draft, prop: e.target.value })}>{CARTOON_PROPS.map(v => <option key={v}>{v}</option>)}</Select></label><div className="md:col-span-2 flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!draft.name.trim()} onClick={add}>Save preset</Button></div></CardContent></Card>}
    <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><Film className="h-4 w-4 text-accent" /> {scenes.length} reusable scene presets</div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{scenes.map(scene => <Card key={scene.id}><div className="h-28 flex items-end p-4 bg-gradient-to-br from-selected via-field to-panel"><div className="flex items-center gap-2"><span className="text-3xl">{scene.environment === 'night' ? '🌙' : scene.environment === 'school' ? '🏫' : scene.environment === 'village' ? '🏘️' : scene.environment === 'street' ? '🚉' : '🏠'}</span><div><CardTitle>{scene.name}</CardTitle><span className="text-[10px] text-muted capitalize">{scene.environment} · {scene.camera} shot</span></div></div></div><CardContent className="p-4"><CardDescription>{scene.description}</CardDescription><div className="mt-3 flex items-center justify-between text-[11px] text-muted"><span>Prop: {scene.prop}</span>{scene.id.startsWith('scene-') && <Button variant="ghost" size="icon" aria-label={`Delete ${scene.name}`} onClick={() => save(custom.filter(item => item.id !== scene.id))}><Trash2 className="h-4 w-4 text-red-300" /></Button>}</div></CardContent></Card>)}</div>
  </div>;
};

