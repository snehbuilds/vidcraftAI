import React, { useMemo, useState } from 'react';
import { Camera, Film, MapPin, Package, Plus, Search, Trash2, X } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';
import { Label } from './ui/Label';
import { CARTOON_CAMERAS, CARTOON_ENVIRONMENTS, CARTOON_PROPS } from '../cartoon';

type ScenePreset = {
  id: string;
  name: string;
  environment: string;
  camera: string;
  prop: string;
  description: string;
};

const STORAGE_KEY = 'vidcraft-scene-presets';

const builtIn: ScenePreset[] = [
  {
    id: 'hospital-room',
    name: 'Hospital room',
    environment: 'home',
    camera: 'medium',
    prop: 'cup',
    description: 'Conversation setup for doctor and patient comedy.',
  },
  {
    id: 'railway-call',
    name: 'Railway phone call',
    environment: 'street',
    camera: 'close',
    prop: 'phone',
    description: 'Alternating close-ups for a phone conversation.',
  },
  {
    id: 'neighbourhood-walk',
    name: 'Neighbourhood walk',
    environment: 'village',
    camera: 'wide',
    prop: 'bag',
    description: 'Establishing shot for entrances, walking, and reactions.',
  },
  {
    id: 'school-mystery',
    name: 'School mystery',
    environment: 'school',
    camera: 'medium',
    prop: 'book',
    description: 'Character-led educational or emotional story scene.',
  },
  {
    id: 'night-reaction',
    name: 'Night reaction',
    environment: 'night',
    camera: 'close',
    prop: 'none',
    description: 'Dramatic close-up for a reveal or punchline.',
  },
];

function loadCustom(): ScenePreset[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const SceneLibraryPage: React.FC = () => {
  const [custom, setCustom] = useState<ScenePreset[]>(loadCustom);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState({
    name: '',
    environment: 'home',
    camera: 'medium',
    prop: 'none',
    description: '',
  });

  const scenes = useMemo(() => [...builtIn, ...custom], [custom]);
  const filtered = useMemo(
    () =>
      scenes.filter(
        (s) =>
          s.name.toLowerCase().includes(query.toLowerCase()) ||
          s.environment.toLowerCase().includes(query.toLowerCase()) ||
          s.description.toLowerCase().includes(query.toLowerCase()),
      ),
    [scenes, query],
  );

  const save = (next: ScenePreset[]) => {
    setCustom(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const add = () => {
    if (!draft.name.trim()) return;
    save([
      ...custom,
      {
        ...draft,
        id: `scene-${crypto.randomUUID().slice(0, 10)}`,
        name: draft.name.trim(),
        description: draft.description.trim() || 'Reusable scene preset.',
      },
    ]);
    setDraft({ name: '', environment: 'home', camera: 'medium', prop: 'none', description: '' });
    setAdding(false);
  };

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
              <span>Assets</span>
              <span>/</span>
              <span className="text-text">Scene Library</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Scene Direction Presets
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2 tabular-nums">
              <Film className="w-3.5 h-3.5 text-accent" />
              <span>{scenes.length} presets</span>
            </div>
            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scenes..."
                className="pl-8 h-8 bg-field"
              />
            </div>
            <Button variant="primary" size="md" onClick={() => setAdding((v) => !v)}>
              {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {adding ? 'Close Form' : 'New Preset'}
            </Button>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-6 lg:px-8 py-6 flex flex-col gap-6">
        {adding && (
          <div className="rounded-lg border border-line bg-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line bg-field/40">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                Create Scene Preset
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                Used as direction templates when generating scene JSON.
              </p>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div className="flex flex-col gap-1.5">
                <Label>Preset Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Tea stall reveal"
                />
              </div>
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <Label>Description</Label>
                <Input
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Warm setup for a funny reveal"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Environment</Label>
                <Select
                  value={draft.environment}
                  onChange={(e) => setDraft({ ...draft, environment: e.target.value })}
                >
                  {CARTOON_ENVIRONMENTS.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Select>
              </div>
              <div className="flex gap-2">
                <div className="flex-1 flex flex-col gap-1.5">
                  <Label>Camera</Label>
                  <Select
                    value={draft.camera}
                    onChange={(e) => setDraft({ ...draft, camera: e.target.value })}
                  >
                    {CARTOON_CAMERAS.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </div>
                <div className="flex-1 flex flex-col gap-1.5">
                  <Label>Prop</Label>
                  <Select
                    value={draft.prop}
                    onChange={(e) => setDraft({ ...draft, prop: e.target.value })}
                  >
                    {CARTOON_PROPS.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="md:col-span-5 flex justify-end gap-2 pt-2 border-t border-line">
                <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" disabled={!draft.name.trim()} onClick={add}>
                  Save Preset
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {filtered.map((scene) => {
            const isCustom = scene.id.startsWith('scene-');
            return (
              <div
                key={scene.id}
                className="rounded-lg border border-line bg-panel overflow-hidden flex flex-col justify-between"
              >
                <div className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-text truncate">{scene.name}</div>
                      <div className="text-[11px] text-muted mt-1 leading-relaxed">
                        {scene.description}
                      </div>
                    </div>
                    <Badge variant={isCustom ? 'accent' : 'outline'} className="flex-none">
                      {isCustom ? 'Custom' : 'Built-in'}
                    </Badge>
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t border-line bg-field/40 flex items-center justify-between gap-2 text-[11px] text-muted font-mono">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 capitalize">
                      <MapPin className="w-3 h-3 text-accent" />
                      {scene.environment}
                    </span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <Camera className="w-3 h-3 text-muted" />
                      {scene.camera}
                    </span>
                    <span className="inline-flex items-center gap-1 capitalize">
                      <Package className="w-3 h-3 text-muted" />
                      {scene.prop}
                    </span>
                  </div>
                  {isCustom && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${scene.name}`}
                      onClick={() => save(custom.filter((item) => item.id !== scene.id))}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
