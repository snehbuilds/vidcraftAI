import React, { useState } from 'react';
import { Project, Cue } from '../types';
import { PRIMARY_LANGUAGES } from '../constants';
import { Sparkles, FileText, Upload, X } from 'lucide-react';

interface NewProjectModalProps {
  onClose: () => void;
  onCreateProject: (project: Project) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ onClose, onCreateProject }) => {
  const [name, setName] = useState('');
  const [lang, setLang] = useState('hi');
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [mode, setMode] = useState<'idea' | 'script' | 'import'>('idea');
  const [rawText, setRawText] = useState('');

  const handleCreate = () => {
    const projName = name.trim() || 'Untitled Video';
    let cues: Cue[] = [];

    const lines = rawText
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (lines.length > 0) {
      let cur = 0;
      cues = lines.map((text, i) => {
        const dur = Math.max(2, Math.min(6, text.length * 0.1));
        const cue: Cue = {
          start: Math.round(cur * 10) / 10,
          end: Math.round((cur + dur) * 10) / 10,
          text,
          title: `Scene ${i + 1}`,
        };
        cur += dur;
        return cue;
      });
    } else {
      cues = [
        { start: 0, end: 3.5, text: 'Every great journey starts with a simple step.', title: 'The First Step' },
        { start: 3.5, end: 7.0, text: 'When you show up every day, momentum takes over.', title: 'Momentum' },
        { start: 7.0, end: 11.0, text: 'Before you know it, your transformation is complete.', title: 'Success' },
      ];
    }

    const newProj: Project = {
      id: String(Date.now()),
      name: projName,
      lang,
      aspect,
      style: 'stick',
      provider: 'edge-tts',
      voice: 'Jenny',
      cues,
    };

    onCreateProject(newProj);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-panel border border-line rounded-2xl w-full max-w-[620px] max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <div>
            <small className="text-muted text-[10px] font-bold tracking-wider">NEW PROJECT / 01</small>
            <h2 className="text-xl font-bold text-text mt-0.5">Make something new.</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted hover:text-text hover:bg-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="text-xs text-muted block mb-1">Project name</label>
          <input
            type="text"
            placeholder="e.g. Stickman Habits Reel"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted block mb-1.5">Language</label>
            <div className="grid grid-cols-3 gap-1.5">
              {PRIMARY_LANGUAGES.map(([id, glyph, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLang(id)}
                  className={`p-2 rounded-lg border text-center transition-all ${
                    lang === id
                      ? 'border-accent bg-selected text-text font-semibold ring-1 ring-accent'
                      : 'border-line bg-field text-muted hover:text-text hover:bg-hover'
                  }`}
                >
                  <span className="text-base block text-accent">{glyph}</span>
                  <span className="text-[11px] block">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted block mb-1.5">Format</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                ['9:16', 'Portrait', 'Shorts'],
                ['16:9', 'Landscape', 'YouTube'],
                ['1:1', 'Square', 'Feed'],
              ].map(([asp, lbl, sub]) => (
                <button
                  key={asp}
                  type="button"
                  onClick={() => setAspect(asp as any)}
                  className={`p-2 rounded-lg border text-center transition-all ${
                    aspect === asp
                      ? 'border-accent bg-selected text-text font-semibold ring-1 ring-accent'
                      : 'border-line bg-field text-muted hover:text-text hover:bg-hover'
                  }`}
                >
                  <strong className="text-xs block">{asp}</strong>
                  <span className="text-[10px] text-muted block">{lbl}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs text-muted block mb-1.5">Narration / Idea</label>
          <textarea
            rows={4}
            placeholder="Write or paste your script sentences here..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent leading-relaxed resize-y"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-line/60">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-button hover:bg-hover text-text text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="primary px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> Create project →
          </button>
        </div>
      </div>
    </div>
  );
};
