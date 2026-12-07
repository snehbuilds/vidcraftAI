import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';
import { CARTOON_CAST, CARTOON_CAST_STORAGE_KEY } from '../cartoon';
import type { CartoonCharacter } from '../cartoon';

const emptyDraft: Omit<CartoonCharacter, 'id'> = {
  name: '', role: '', voice: 'bn-BD-NabanitaNeural', skin: '#af7150', outfit: '#536d87', hair: 'short',
};

function loadCustomCast(): CartoonCharacter[] {
  try {
    const value = JSON.parse(localStorage.getItem(CARTOON_CAST_STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export const CharacterLibraryPage: React.FC = () => {
  const [custom, setCustom] = useState<CartoonCharacter[]>(loadCustomCast);
  const [draft, setDraft] = useState(emptyDraft);
  const [adding, setAdding] = useState(false);
  const library = useMemo(() => [...CARTOON_CAST, ...custom], [custom]);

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
    <div className="library max-w-[1160px] mx-auto p-8 md:p-11 select-none">
      <div className="heading flex items-end justify-between gap-4 mb-7">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">CHARACTER STUDIO</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Character library.</h1>
          <p className="text-muted text-sm mt-2 max-w-2xl">Reusable cast members for Antigravity scripts, dialogue voices, expressions, props, and scene direction.</p>
        </div>
        <Button variant="primary" onClick={() => setAdding((value) => !value)}><Plus className="h-4 w-4" /> New character</Button>
      </div>

      {adding && <Card className="mb-6">
        <CardHeader><CardTitle>Create a reusable character</CardTitle><CardDescription>This character will appear in Cartoon projects and Antigravity scene prompts.</CardDescription></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-xs text-muted">Name<Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Doctor Riya" /></label>
          <label className="text-xs text-muted">Role and speaking style<Input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="Calm doctor with dry humour" /></label>
          <label className="text-xs text-muted">Voice<select className="mt-1 flex h-9 w-full rounded-md border border-line bg-field px-3 text-sm text-text" value={draft.voice} onChange={(e) => setDraft({ ...draft, voice: e.target.value })}><option value="bn-BD-NabanitaNeural">Bengali · Nabanita</option><option value="bn-BD-PradeepNeural">Bengali · Pradeep</option><option value="hi-IN-MadhurNeural">Hindi · Madhur</option><option value="hi-IN-SwaraNeural">Hindi · Swara</option></select></label>
          <label className="text-xs text-muted">Hair or headwear<select className="mt-1 flex h-9 w-full rounded-md border border-line bg-field px-3 text-sm text-text" value={draft.hair} onChange={(e) => setDraft({ ...draft, hair: e.target.value as CartoonCharacter['hair'] })}><option value="short">Short hair</option><option value="bun">Bun</option><option value="scarf">Scarf</option><option value="bald">Bald</option></select></label>
          <label className="text-xs text-muted">Skin tone<input type="color" className="mt-1 h-9 w-full rounded-md border border-line bg-field p-1" value={draft.skin} onChange={(e) => setDraft({ ...draft, skin: e.target.value })} /></label>
          <label className="text-xs text-muted">Outfit colour<input type="color" className="mt-1 h-9 w-full rounded-md border border-line bg-field p-1" value={draft.outfit} onChange={(e) => setDraft({ ...draft, outfit: e.target.value })} /></label>
          <div className="md:col-span-2 flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!draft.name.trim() || !draft.role.trim()} onClick={addCharacter}>Save character</Button></div>
        </CardContent>
      </Card>}

      <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-accent" /> {library.length} reusable characters</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {library.map((person) => <Card key={person.id} className="overflow-hidden">
          <div className="h-28 bg-field relative flex items-end justify-center overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at 50% 20%, ${person.outfit}, transparent 60%)` }} />
            <div className="relative flex flex-col items-center"><span className="h-14 w-14 rounded-full border-4 border-field" style={{ backgroundColor: person.skin }} /><span className="h-10 w-24 rounded-t-[3rem]" style={{ backgroundColor: person.outfit }} /></div>
          </div>
          <CardContent className="p-4"><div className="flex items-start justify-between gap-2"><div><CardTitle>{person.name}</CardTitle><CardDescription className="mt-1">{person.role}</CardDescription></div>{person.id.startsWith('custom-') && <Button variant="ghost" size="icon" aria-label={`Delete ${person.name}`} onClick={() => save(custom.filter((item) => item.id !== person.id))}><Trash2 className="h-4 w-4 text-red-300" /></Button>}</div><div className="mt-3 flex items-center justify-between text-[11px] text-muted"><span>{person.voice}</span><span className="capitalize">{person.hair}</span></div></CardContent>
        </Card>)}
      </div>
    </div>
  );
};

