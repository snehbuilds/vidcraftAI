import React from 'react';
import { Cue } from '../types';
import { Plus, FileText } from 'lucide-react';

interface StudioStoryboardProps {
  cues: Cue[];
  selectedCueIdx: number;
  onSelectCue: (idx: number) => void;
  onAddScene: () => void;
  onOpenScriptModal: () => void;
}

export const StudioStoryboard: React.FC<StudioStoryboardProps> = ({
  cues,
  selectedCueIdx,
  onSelectCue,
  onAddScene,
  onOpenScriptModal,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <aside className="left w-[232px] bg-panel border-r border-line p-4 overflow-y-auto flex flex-col justify-between select-none">
      <div className="flex flex-col gap-3">
        <div className="sectionhead flex items-center justify-between">
          <h3 className="text-[14px] font-bold">Storyboard</h3>
          <small className="text-muted text-[11px] font-medium">{cues.length} scenes</small>
        </div>

        {/* Scene List */}
        <div className="scenelist flex flex-col gap-1.5">
          {cues.map((c, i) => {
            const isSelected = i === selectedCueIdx;
            return (
              <div
                key={i}
                onClick={() => onSelectCue(i)}
                className={`scene flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-accent bg-selected text-text ring-1 ring-accent font-medium'
                    : 'border-transparent hover:bg-hover text-muted hover:text-text'
                }`}
              >
                <div className="mini w-[36px] h-[46px] rounded bg-field border border-line/60 flex items-center justify-center font-mono text-[11px] font-bold text-accent flex-none">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div className="min-w-0 flex-1">
                  <strong className="block text-[12px] truncate text-text">
                    {c.title || c.text}
                  </strong>
                  <small className="text-[10px] text-muted block truncate font-mono">
                    {formatTime(c.start)} – {formatTime(c.end)}
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Buttons */}
      <div className="pt-4 flex flex-col gap-2">
        <button
          onClick={onAddScene}
          className="w-full bg-button hover:bg-hover text-text text-[12px] font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Scene
        </button>
        <button
          onClick={onOpenScriptModal}
          className="w-full bg-field hover:bg-hover text-muted hover:text-text text-[12px] py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 border border-line"
        >
          <FileText className="w-3.5 h-3.5" /> Edit script
        </button>
      </div>
    </aside>
  );
};
