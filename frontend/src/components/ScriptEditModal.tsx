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
    setCues([...cues, { start: lastEnd, end: lastEnd + 4, text: 'New narration', title: `Scene ${cues.length + 1}` }]);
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

              <textarea
                rows={2}
                value={c.text}
                onChange={(e) => handleUpdate(i, { text: e.target.value })}
                className="flex-1 bg-panel border border-line rounded-lg p-2 text-xs text-text outline-none leading-relaxed resize-y"
              />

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
