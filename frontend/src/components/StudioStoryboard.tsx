import React, { useState } from 'react';
import { Cue } from '../types';
import { Plus, FileText } from 'lucide-react';

interface StudioStoryboardProps {
  cues: Cue[];
  projectName: string;
  audioUrl?: string;
  selectedCueIdx: number;
  onSelectCue: (idx: number) => void;
  onAddScene: () => void;
  onOpenScriptModal: () => void;
}

export const StudioStoryboard: React.FC<StudioStoryboardProps> = ({
  cues,
  projectName,
  audioUrl,
  selectedCueIdx,
  onSelectCue,
  onAddScene,
  onOpenScriptModal,
}) => {
  const [activeTab, setActiveTab] = useState<'Scenes' | 'Media'>('Scenes');
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <aside className="left studio-library bg-panel border-r border-line overflow-y-auto flex flex-col justify-between select-none">
      <div className="flex flex-col gap-3">
        <div className="studio-library-head">
          <span className="studio-library-kicker">PROJECT LIBRARY</span>
          <h3 title={projectName}>{projectName}</h3>
        </div>
        <div className="studio-library-tabs" role="tablist" aria-label="Project library">
          {(['Scenes', 'Media'] as const).map((item) => (
            <button key={item} type="button" role="tab" aria-selected={activeTab === item}
              className={activeTab === item ? 'active' : ''} onClick={() => setActiveTab(item)}>{item}</button>
          ))}
        </div>

        {activeTab === 'Scenes' ? <div className="scenelist flex flex-col gap-1.5">
          {cues.map((c, i) => {
            const isSelected = i === selectedCueIdx;
            return (
              <button type="button"
                key={i}
                onClick={() => onSelectCue(i)}
                aria-current={isSelected ? 'true' : undefined}
                className={`scene flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-accent bg-selected text-text font-medium'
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
              </button>
            );
          })}
        </div> : <div className="studio-media-list">
          <div className="studio-media-heading">PROJECT MEDIA <span>{cues.filter((c) => c.ai_bg).length + (audioUrl ? 1 : 0)}</span></div>
          {audioUrl && <a className="studio-media-item" href={audioUrl} target="_blank" rel="noreferrer"><span className="studio-media-icon">♫</span><span><strong>Voiceover</strong><small>Generated audio · Open</small></span></a>}
          {cues.map((c, i) => c.ai_bg && <button key={i} type="button" className="studio-media-item" onClick={() => onSelectCue(i)}>
            <img src={c.ai_bg} alt="" /><span><strong>{c.title || `Scene ${i + 1}`}</strong><small>Scene background · Select</small></span>
          </button>)}
          {!audioUrl && !cues.some((c) => c.ai_bg) && <p className="studio-library-empty">Generated voice and scene backgrounds appear here. Add a scene background from the Visual inspector.</p>}
        </div>}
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
