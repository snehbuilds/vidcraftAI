import React, { useRef, useState } from 'react';
import { Cue, MediaAsset, AudioMixSettings } from '../types';
import { Plus, FileText, Upload, Image as ImageIcon, Music, Trash2 } from 'lucide-react';

interface StudioStoryboardProps {
  cues: Cue[];
  projectName: string;
  audioUrl?: string;
  sidecarUrl?: string;
  mediaBin?: MediaAsset[];
  audioMix?: AudioMixSettings;
  selectedCueIdx: number;
  onSelectCue: (idx: number) => void;
  onAddScene: () => void;
  onOpenScriptModal: () => void;
  onAddMediaAsset?: (asset: MediaAsset) => void;
  onRemoveMediaAsset?: (id: string) => void;
  onAssignSceneBg?: (url: string) => void;
  onUpdateAudioMix?: (patch: Partial<AudioMixSettings>) => void;
}

export const StudioStoryboard: React.FC<StudioStoryboardProps> = ({
  cues,
  projectName,
  audioUrl,
  sidecarUrl = 'http://127.0.0.1:8765',
  mediaBin = [],
  audioMix = { voiceVolume: 1, bgmVolume: 0.25, autoDuck: true },
  selectedCueIdx,
  onSelectCue,
  onAddScene,
  onOpenScriptModal,
  onAddMediaAsset,
  onRemoveMediaAsset,
  onAssignSceneBg,
  onUpdateAudioMix,
}) => {
  const [activeTab, setActiveTab] = useState<'Scenes' | 'Media'>('Scenes');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleImportFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(async (file) => {
      const kind: MediaAsset['kind'] = file.type.startsWith('audio/')
        ? 'audio'
        : file.type.startsWith('video/')
          ? 'video'
          : 'image';
      let url = URL.createObjectURL(file);
      if (kind === 'image') {
        try {
          const dataBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Read error'));
            reader.readAsDataURL(file);
          });
          const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/media/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: file.name, data_base64: dataBase64 }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.stream_url) url = data.stream_url;
          }
        } catch {}
      }
      onAddMediaAsset?.({
        id: `media-${crypto.randomUUID().slice(0, 8)}`,
        name: file.name,
        kind,
        url,
      });
    });
    e.target.value = '';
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
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={activeTab === item}
              className={activeTab === item ? 'active' : ''}
              onClick={() => setActiveTab(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {activeTab === 'Scenes' ? (
          <div className="scenelist flex flex-col gap-1.5">
            {cues.map((c, i) => {
              const isSelected = i === selectedCueIdx;
              return (
                <button
                  type="button"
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
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,audio/*,video/*"
              onChange={handleImportFiles}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-accent/50 bg-selected/40 hover:bg-selected text-accent text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Media / BGM
            </button>

            {/* Audio Mixer */}
            <div className="rounded-lg border border-line bg-field/60 p-2.5 flex flex-col gap-2 text-[11px]">
              <div className="font-semibold text-text flex items-center justify-between">
                <span>Audio Mixer</span>
                <label className="inline-flex items-center gap-1 text-[10px] text-muted m-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioMix.autoDuck !== false}
                    onChange={(e) => onUpdateAudioMix?.({ autoDuck: e.target.checked })}
                    className="w-auto"
                  />
                  Auto-Duck
                </label>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted w-12">Voice</span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={audioMix.voiceVolume ?? 1}
                  onChange={(e) =>
                    onUpdateAudioMix?.({ voiceVolume: parseFloat(e.target.value) })
                  }
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="font-mono w-8 text-right">
                  {Math.round((audioMix.voiceVolume ?? 1) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted w-12">BGM</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioMix.bgmVolume ?? 0.25}
                  onChange={(e) =>
                    onUpdateAudioMix?.({ bgmVolume: parseFloat(e.target.value) })
                  }
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="font-mono w-8 text-right">
                  {Math.round((audioMix.bgmVolume ?? 0.25) * 100)}%
                </span>
              </div>
            </div>

            {/* Imported & Generated Assets */}
            <div className="flex flex-col gap-1.5">
              {mediaBin.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-lg border border-line bg-field p-2 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {asset.kind === 'image' ? (
                      <ImageIcon className="w-3.5 h-3.5 text-accent flex-none" />
                    ) : (
                      <Music className="w-3.5 h-3.5 text-emerald-400 flex-none" />
                    )}
                    <span className="truncate text-text">{asset.name}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-none">
                    {asset.kind === 'image' && (
                      <button
                        type="button"
                        onClick={() => onAssignSceneBg?.(asset.url)}
                        className="px-1.5 py-0.5 rounded bg-button hover:bg-hover text-[10px] text-accent border-0"
                        title="Apply to selected scene"
                      >
                        Use BG
                      </button>
                    )}
                    {asset.kind === 'audio' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAudioMix?.({ bgmUrl: asset.url, bgmName: asset.name })
                        }
                        className="px-1.5 py-0.5 rounded bg-button hover:bg-hover text-[10px] text-emerald-400 border-0"
                        title="Set as project background music"
                      >
                        Set BGM
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveMediaAsset?.(asset.id)}
                      className="p-1 rounded bg-transparent text-muted hover:text-red-400 border-0"
                      aria-label={`Remove ${asset.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="studio-media-list">
              <div className="studio-media-heading">
                GENERATED{' '}
                <span>{cues.filter((c) => c.ai_bg).length + (audioUrl ? 1 : 0)}</span>
              </div>
              {audioUrl && (
                <div className="studio-media-item">
                  <span className="studio-media-icon">♫</span>
                  <span>
                    <strong>Voiceover</strong>
                    <small>Synced to timeline</small>
                  </span>
                </div>
              )}
              {cues.map(
                (c, i) =>
                  c.ai_bg && (
                    <button
                      key={i}
                      type="button"
                      className="studio-media-item"
                      onClick={() => onSelectCue(i)}
                    >
                      <img src={c.ai_bg} alt="" />
                      <span>
                        <strong>{c.title || `Scene ${i + 1}`}</strong>
                        <small>Scene background · Select</small>
                      </span>
                    </button>
                  ),
              )}
            </div>
          </div>
        )}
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
