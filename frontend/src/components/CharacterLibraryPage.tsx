import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Users, X } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Input, Select } from './ui/Input';
import { Label } from './ui/Label';
import { CARTOON_CAST, CARTOON_CAST_STORAGE_KEY } from '../cartoon';
import type { CartoonCharacter } from '../cartoon';

const emptyDraft: Omit<CartoonCharacter, 'id'> = {
  name: '',
  role: '',
  voice: 'bn-BD-NabanitaNeural',
  skin: '#af7150',
  outfit: '#536d87',
  hair: 'short',
};

function loadCustomCast(): CartoonCharacter[] {
  try {
    const value = JSON.parse(localStorage.getItem(CARTOON_CAST_STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export const CharacterLibraryPage: React.FC = () => {
  const [custom, setCustom] = useState<CartoonCharacter[]>(loadCustomCast);
  const [draft, setDraft] = useState(emptyDraft);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');

  const library = useMemo(() => [...CARTOON_CAST, ...custom], [custom]);
  const filtered = useMemo(
    () =>
      library.filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.role.toLowerCase().includes(query.toLowerCase()),
      ),
    [library, query],
  );

  const save = (next: CartoonCharacter[]) => {
    setCustom(next);
    localStorage.setItem(CARTOON_CAST_STORAGE_KEY, JSON.stringify(next));
  };

  const addCharacter = () => {
    const name = draft.name.trim();
    const role = draft.role.trim();
    if (!name || !role) return;
    save([...custom, { ...draft, name, role, id: `custom-${crypto.randomUUID().slice(0, 12)}` }]);
    setDraft(emptyDraft);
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
              <span className="text-text">Character Library</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Cast &amp; Character Directory
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2 tabular-nums">
              <Users className="w-3.5 h-3.5 text-accent" />
              <span>{library.length} characters</span>
            </div>
            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cast..."
                className="pl-8 h-8 bg-field"
              />
            </div>
            <Button variant="primary" size="md" onClick={() => setAdding((v) => !v)}>
              {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {adding ? 'Close Form' : 'New Character'}
            </Button>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-6 lg:px-8 py-6 flex flex-col gap-6">
        {adding && (
          <div className="rounded-lg border border-line bg-panel overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line bg-field/40">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                Create Reusable Character
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                Available across Cartoon projects and Antigravity scene prompts.
              </p>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 items-end">
              <div className="flex flex-col gap-1.5">
                <Label>Name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Doctor Riya"
                />
              </div>
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <Label>Role &amp; Speaking Style</Label>
                <Input
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  placeholder="Calm doctor with dry humour"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Default Voice</Label>
                <Select
                  value={draft.voice}
                  onChange={(e) => setDraft({ ...draft, voice: e.target.value })}
                >
                  <option value="bn-BD-NabanitaNeural">Bengali · Nabanita</option>
                  <option value="bn-BD-PradeepNeural">Bengali · Pradeep</option>
                  <option value="hi-IN-MadhurNeural">Hindi · Madhur</option>
                  <option value="hi-IN-SwaraNeural">Hindi · Swara</option>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Hair / Headwear</Label>
                <Select
                  value={draft.hair}
                  onChange={(e) =>
                    setDraft({ ...draft, hair: e.target.value as CartoonCharacter['hair'] })
                  }
                >
                  <option value="short">Short hair</option>
                  <option value="bun">Bun</option>
                  <option value="scarf">Scarf</option>
                  <option value="bald">Bald</option>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex flex-col gap-1.5">
                  <Label>Skin</Label>
                  <input
                    type="color"
                    className="h-9 w-full rounded-md border border-line bg-field p-1 cursor-pointer"
                    value={draft.skin}
                    onChange={(e) => setDraft({ ...draft, skin: e.target.value })}
                  />
                </div>
                <div className="flex-1 flex flex-col gap-1.5">
                  <Label>Outfit</Label>
                  <input
                    type="color"
                    className="h-9 w-full rounded-md border border-line bg-field p-1 cursor-pointer"
                    value={draft.outfit}
                    onChange={(e) => setDraft({ ...draft, outfit: e.target.value })}
                  />
                </div>
              </div>
              <div className="md:col-span-3 lg:col-span-6 flex justify-end gap-2 pt-2 border-t border-line">
                <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!draft.name.trim() || !draft.role.trim()}
                  onClick={addCharacter}
                >
                  Save Character
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {filtered.map((person) => {
            const isCustom = person.id.startsWith('custom-');
            return (
              <div
                key={person.id}
                className="rounded-lg border border-line bg-panel overflow-hidden flex flex-col"
              >
                <div className="h-24 bg-field border-b border-line relative flex items-end justify-center overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      background: `radial-gradient(circle at 50% 20%, ${person.outfit}, transparent 60%)`,
                    }}
                  />
                  <div className="relative flex flex-col items-center">
                    <span
                      className="h-11 w-11 rounded-full border-4 border-field"
                      style={{ backgroundColor: person.skin }}
                    />
                    <span
                      className="h-8 w-20 rounded-t-[2.5rem]"
                      style={{ backgroundColor: person.outfit }}
                    />
                  </div>
                  <Badge
                    variant={isCustom ? 'accent' : 'outline'}
                    className="absolute right-2.5 top-2.5 bg-chrome/90"
                  >
                    {isCustom ? 'Custom' : 'Built-in'}
                  </Badge>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-text truncate">{person.name}</div>
                      <p className="text-[11px] text-muted mt-0.5 line-clamp-2">{person.role}</p>
                    </div>
                    {isCustom && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${person.name}`}
                        onClick={() => save(custom.filter((item) => item.id !== person.id))}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-400" />
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted pt-2 border-t border-line/60">
                    <span className="truncate">{person.voice}</span>
                    <span className="capitalize flex-none">{person.hair}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
