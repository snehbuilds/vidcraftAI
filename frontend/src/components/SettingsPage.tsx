import React, { useState } from 'react';
import { Preferences } from '../types';

interface SettingsPageProps {
  prefs: Preferences;
  onUpdatePrefs: (updated: Partial<Preferences>) => void;
  onCheckSidecar: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  prefs,
  onUpdatePrefs,
  onCheckSidecar,
  onNotify,
}) => {
  return (
    <div className="library max-w-[800px] mx-auto p-11 select-none">
      <div className="heading mb-6">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">PREFERENCES</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Settings.</h1>
        </div>
      </div>

      <div className="flex flex-col gap-4 text-xs">
        {/* Python Sidecar */}
        <div className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
          <h3 className="text-sm font-bold text-text">Python AI Sidecar</h3>
          <p className="text-muted text-xs">
            URL of the local FastAPI Python daemon powering Sarvam AI, IndicF5, and Apple Silicon VideoToolbox.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={prefs.sidecar}
              onChange={(e) => onUpdatePrefs({ sidecar: e.target.value })}
              className="flex-1 bg-field border border-line rounded-lg p-2 text-text outline-none focus:border-accent"
            />
            <button
              onClick={onCheckSidecar}
              className="bg-button hover:bg-hover text-text px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Test connection
            </button>
          </div>
        </div>

        {/* Render Engine */}
        <div className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
          <h3 className="text-sm font-bold text-text">Hardware Acceleration</h3>
          <p className="text-muted text-xs">
            Metal GPU VideoToolbox hardware encoding (Apple Silicon M-Series).
          </p>
          <div className="flex items-center gap-2 text-[#10b981] font-semibold text-xs">
            <i className="w-2 h-2 rounded-full bg-[#10b981]" />
            h264_videotoolbox enabled (~95 FPS real-time render)
          </div>
        </div>

        {/* Script pace */}
        <div className="p-5 rounded-xl bg-panel border border-line flex flex-col gap-3">
          <h3 className="text-sm font-bold text-text">Narration Pace</h3>
          <label className="text-muted text-xs">Estimated Words Per Minute (WPM)</label>
          <input
            type="number"
            min={60}
            max={240}
            value={prefs.wpm}
            onChange={(e) => onUpdatePrefs({ wpm: parseInt(e.target.value) || 145 })}
            className="w-40 bg-field border border-line rounded-lg p-2 text-text outline-none focus:border-accent"
          />
        </div>
      </div>
    </div>
  );
};
