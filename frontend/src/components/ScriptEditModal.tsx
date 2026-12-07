import React, { useState } from 'react';
import { Project, Cue } from '../types';
import { X, Plus, Trash2 } from 'lucide-react';

interface ScriptEditModalProps {
  project: Project;
  onClose: () => void;
  onSaveCues: (cues: Cue[]) => void;
}

export const ScriptEditModal: React.FC<ScriptEditModalProps> = ({
  project,
  onClose,
  onSaveCues,
}) => {
  const [cues, setCues] = useState<Cue[]>(project.cues.map((c) => ({ ...c })));

  const handleUpdate = (idx: number, updated: Partial<Cue>) => {
    const next = [...cues];
    next[idx] = { ...next[idx], ...updated };
    setCues(next);
  };

  const handleDelete = (idx: number) => {
    if (cues.length <= 1) return;
    setCues(cues.filter((_, i) => i !== idx));
  };

  const handleAdd = () => {
    const lastEnd = cues.at(-1)?.end || 0;
    const character = project.cartoon?.characters[0];
    setCues([...cues, {
      start: lastEnd, end: lastEnd + 4, text: 'New narration', title: `Scene ${cues.length + 1}`,
      character_id: character?.id, speaker: character?.name,
    }]);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-panel border border-line rounded-2xl w-full max-w-[680px] max-h-[85vh] flex flex-col shadow-2xl p-6">
        <div className="flex items-center justify-between border-b border-line/60 pb-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-text">Edit narration & timestamps</h2>
            <small className="text-muted text-xs">Adjust individual scene timings and texts</small>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-muted hover:text-text hover:bg-hover">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
          {cues.map((c, i) => (
            <div key={i} className="p-3 bg-field border border-line rounded-xl flex items-start gap-3">
              <div className="flex flex-col gap-1 w-24">
                <input
                  type="number"
                  step="0.1"
                  value={c.start}
                  onChange={(e) => handleUpdate(i, { start: parseFloat(e.target.value) || 0 })}
                  className="bg-panel border border-line rounded px-2 py-1 text-xs text-text outline-none font-mono"
                  placeholder="Start"
                />
                <input
                  type="number"
                  step="0.1"
                  value={c.end}
                  onChange={(e) => handleUpdate(i, { end: parseFloat(e.target.value) || 0 })}
                  className="bg-panel border border-line rounded px-2 py-1 text-xs text-text outline-none font-mono"
                  placeholder="End"
                />
              </div>

              <div className="flex-1 flex flex-col gap-1.5">
                <textarea
                  rows={2}
                  value={c.text}
                  onChange={(e) => handleUpdate(i, { text: e.target.value })}
                  className="w-full bg-panel border border-line rounded-lg p-2 text-xs text-text outline-none leading-relaxed resize-y"
                />
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-muted">Character:</span>
                  {project.cartoon ? (
                    <select aria-label="Speaker" value={c.character_id || ''} onChange={e => {
                      const character = project.cartoon?.characters.find(person => person.id === e.target.value);
                      if (character) handleUpdate(i, { character_id: character.id, speaker: character.name, voice: undefined });
                    }}>
                      {!c.character_id && <option value="" disabled>Choose a cast member</option>}
                      {project.cartoon.characters.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                    </select>
                  ) : <select
                    value={c.speaker || 'default'}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'default') {
                        handleUpdate(i, { speaker: undefined, voice: undefined, pitch: undefined });
                      } else if (val === 'char1_madhur') {
                        handleUpdate(i, { speaker: 'char1_madhur', voice: 'hi-IN-MadhurNeural', pitch: '+0Hz' });
                      } else if (val === 'char2_swara') {
                        handleUpdate(i, { speaker: 'char2_swara', voice: 'hi-IN-SwaraNeural', pitch: '+0Hz' });
                      } else if (val === 'char2_deep') {
                        handleUpdate(i, { speaker: 'char2_deep', voice: 'hi-IN-MadhurNeural', pitch: '-14Hz' });
                      } else if (val === 'char1_pradeep') {
                        handleUpdate(i, { speaker: 'char1_pradeep', voice: 'bn-BD-PradeepNeural', pitch: '+0Hz' });
                      } else if (val === 'char2_nabanita') {
                        handleUpdate(i, { speaker: 'char2_nabanita', voice: 'bn-BD-NabanitaNeural', pitch: '+0Hz' });
                      }
                    }}
                    className="bg-panel border border-line rounded px-2 py-1 text-[11px] text-text outline-none"
                  >
                    <option value="default">Project Default Voice</option>
                    <option value="char1_madhur">Char 1 · Madhur (HI Male)</option>
                    <option value="char2_swara">Char 2 · Swara (HI Female)</option>
                    <option value="char2_deep">Char 2 · Deep Male (HI -14Hz)</option>
                    <option value="char1_pradeep">Char 1 · Pradeep (BN Male)</option>
                    <option value="char2_nabanita">Char 2 · Nabanita (BN Female)</option>
                  </select>}
                </div>
              </div>

              <button
                onClick={() => handleDelete(i)}
                className="p-2 text-muted hover:text-red-400 hover:bg-hover rounded-lg transition-colors"
                title="Delete scene"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-line/60 mt-4">
          <button
            onClick={handleAdd}
            className="px-3 py-1.5 rounded-lg bg-button hover:bg-hover text-text text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add scene
          </button>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-button hover:bg-hover text-text text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onSaveCues(cues);
                onClose();
              }}
              className="primary px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs"
            >
              Save script
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
