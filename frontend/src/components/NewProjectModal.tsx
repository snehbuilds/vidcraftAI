import React, { useState } from 'react';
import { Project, Cue } from '../types';
import { PRIMARY_LANGUAGES, STYLES, VOICES } from '../constants';
import { Sparkles, FileText, Upload, X, CheckCircle2, RotateCcw } from 'lucide-react';

interface NewProjectModalProps {
  onClose: () => void;
  onCreateProject: (project: Project) => void;
  sidecarUrl?: string;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  onClose,
  onCreateProject,
  sidecarUrl = 'http://127.0.0.1:8765',
}) => {
  const [name, setName] = useState('');
  const [lang, setLang] = useState('bn');
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [style, setStyle] = useState('folk');
  const [mode, setMode] = useState<'idea' | 'script' | 'import' | 'torque'>('idea');
  const [vehicleA, setVehicleA] = useState('');
  const [vehicleB, setVehicleB] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'bike'>('bike');
  const [budget, setBudget] = useState('');
  const [torqueBusy, setTorqueBusy] = useState(false);
  const [torqueError, setTorqueError] = useState('');

  // Idea Mode state
  const [ideaText, setIdeaText] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [generatedCues, setGeneratedCues] = useState<Cue[]>([]);

  // Script Mode state
  const [rawScriptText, setRawScriptText] = useState('');

  // Upload/SRT Mode state
  const [srtText, setSrtText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  // Branding options (Optional)
  const [pageName, setPageName] = useState('');
  const [seriesTracker, setSeriesTracker] = useState('');

  const quickIdeas = [
    { label: '১% রুল (Finance)', text: 'প্রতিদিন ১০০ টাকা খরচ বনাম সঞ্চয়, ১% নিয়মে এক বছরে ৩৬,৫০০ টাকার ব্যবধান' },
    { label: 'চুপ থাকতে শেখো (Life)', text: 'চুপ থাকতে শেখো, সবাইকে সব কথা বুঝিয়ে বলার দরকার নেই, নীরবতাই আসল শক্তি' },
    { label: 'কাফকার রূপান্তর (Story)', text: 'ফ্রাঞ্জ কাফকার দ্য মেটামরফোসিস: চাকরি চলে গেলে পরিবারের আসল চেহারা ও শিক্ষা' },
    { label: 'AI Coding Tools', text: 'Claude Code ও AI কোডিংয়ে ৪টি সেরা প্লাগইন যা ডেভেলপারদের কাজ সহজ করে' },
    { label: 'সকালের শৃঙ্খলা', text: 'সকালে বিছানা ছাড়া থেকে শুরু করে সারাদিনের উৎপাদনশীলতা ও লক্ষ্যের গল্প' },
  ];

  // Helper to parse SRT text
  const parseSRT = (text: string): Cue[] => {
    const blocks = text.trim().split(/\n\s*\n/);
    const parsed: Cue[] = [];

    const timeToSeconds = (tStr: string): number => {
      const match = tStr.trim().match(/(\d+):(\d+):(\d+)[,\.](\d+)/);
      if (!match) return 0;
      const [_, h, m, s, ms] = match;
      return parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(s) + parseInt(ms) / 1000;
    };

    for (const b of blocks) {
      const lines = b.trim().split('\n');
      if (lines.length >= 2) {
        const timeLineIdx = lines[0].includes('-->') ? 0 : 1;
        if (lines[timeLineIdx] && lines[timeLineIdx].includes('-->')) {
          const [startStr, endStr] = lines[timeLineIdx].split('-->');
          const cueText = lines.slice(timeLineIdx + 1).join(' ').trim();
          if (cueText) {
            parsed.push({
              start: Math.round(timeToSeconds(startStr) * 100) / 100,
              end: Math.round(timeToSeconds(endStr) * 100) / 100,
              text: cueText,
              title: `Scene ${parsed.length + 1}`,
            });
          }
        }
      }
    }
    return parsed;
  };

  // Generate Script with AI sidecar
  const handleGenerateScript = async () => {
    const prompt = ideaText.trim();
    if (!prompt) return;

    setIsGeneratingScript(true);
    try {
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/ai/generate-script`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: prompt,
          lang: lang,
          scenes_count: 5,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.cues && data.cues.length > 0) {
          setGeneratedCues(data.cues);
          if (!name.trim() && data.title) {
            setName(data.title);
          }
        }
      } else {
        throw new Error('Server returned ' + res.status);
      }
    } catch {
      // Local fallback generator if sidecar is offline
      const lines = prompt
        .split(/(?<=[.!?।])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

      let cur = 0;
      const fallbackCues: Cue[] = (lines.length > 0 ? lines : [
        'প্রতিদিনের ছোট সিদ্ধান্তই একদিন মানুষের সবচেয়ে বড় রূপান্তর ঘটায়।',
        'যখন মানুষ নিজের লক্ষ্যে অটল থাকে, পথ নিজে থেকেই তৈরি হয়ে যায়।',
        'সবাই যখন বাধা দেখে, দূরদর্শী মানুষ তখন সুযোগের সন্ধান পায়।',
        'আজকের এই একটি পদক্ষেপই বদলে দিতে পারে তোমার পুরো আগামী।'
      ]).map((text, i) => {
        const dur = Math.max(3, Math.min(6, text.length * 0.12));
        const cue: Cue = {
          start: Math.round(cur * 10) / 10,
          end: Math.round((cur + dur) * 10) / 10,
          text,
          title: `Scene ${i + 1}`,
          environment: ['living_room', 'street', 'office', 'bedroom_night'][i % 4],
        };
        cur += dur;
        return cue;
      });
      setGeneratedCues(fallbackCues);
      if (!name.trim()) setName(prompt.slice(0, 30));
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // Handle File Upload (.srt, .vtt, .txt)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        setSrtText(content);
        const parsed = parseSRT(content);
        if (parsed.length > 0) {
          setGeneratedCues(parsed);
        } else {
          setRawScriptText(content);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleCreate = async () => {
    if (mode === 'torque') {
      setTorqueError('');
      setTorqueBusy(true);
      try {
        const response = await fetch(`${sidecarUrl.replace(/\/$/, '')}/torque/create-comparison`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: vehicleCategory, vehicle_a: vehicleA, vehicle_b: vehicleB, budget }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || `HTTP ${response.status}`);
        onCreateProject(data.project);
        onClose();
      } catch (error: any) {
        setTorqueError(error.message || 'Could not create TorqueTalk project');
      } finally {
        setTorqueBusy(false);
      }
      return;
    }
    const projName = name.trim() || (ideaText ? ideaText.slice(0, 32) : 'Untitled Video Project');
    let cues: Cue[] = [];

    if (mode === 'idea' && generatedCues.length > 0) {
      cues = generatedCues;
    } else if (mode === 'import' && srtText.trim()) {
      cues = parseSRT(srtText);
      if (cues.length === 0) {
        // Fallback simple line parser
        const lines = srtText.split(/\n+/).map((s) => s.trim()).filter(Boolean);
        let cur = 0;
        cues = lines.map((text, i) => {
          const dur = Math.max(2.5, Math.min(6, text.length * 0.1));
          const c: Cue = {
            start: Math.round(cur * 10) / 10,
            end: Math.round((cur + dur) * 10) / 10,
            text,
            title: `Scene ${i + 1}`,
          };
          cur += dur;
          return c;
        });
      }
    } else {
      // Script mode or raw text
      const source = rawScriptText || ideaText;
      const lines = source
        .split(/(?<=[.!?।])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (lines.length > 0) {
        let cur = 0;
        cues = lines.map((text, i) => {
          const dur = Math.max(2.5, Math.min(6, text.length * 0.1));
          const cue: Cue = {
            start: Math.round(cur * 10) / 10,
            end: Math.round((cur + dur) * 10) / 10,
            text,
            title: `Scene ${i + 1}`,
            environment: ['living_room', 'street', 'office', 'bedroom_night'][i % 4],
          };
          cur += dur;
          return cue;
        });
      } else {
        cues = [
          { start: 0, end: 3.8, text: 'প্রতিদিনের একটি ছোট সিদ্ধান্ত তোমার জীবন বদলে দিতে পারে।', title: 'Scene 1', environment: 'living_room' },
          { start: 3.8, end: 7.5, text: 'অর্থ ও শৃঙ্খলা একদিনে আসে না, নিয়মিত অভ্যাসের মাধ্যমে গড়ে ওঠে।', title: 'Scene 2', environment: 'office' },
          { start: 7.5, end: 11.2, text: 'নিজের ভবিষ্যৎ তৈরি করতে আজ থেকেই দৃঢ় সিদ্ধান্ত নাও।', title: 'Scene 3', environment: 'bedroom_night' },
        ];
      }
    }

    const defaultVoice = VOICES[lang]?.[0] || 'Nabanita';

    const newProj: Project = {
      id: String(Date.now()),
      name: projName,
      lang,
      aspect,
      style,
      provider: 'edge_tts',
      voice: defaultVoice,
      cues,
      pageName: pageName.trim() || undefined,
      seriesTracker: seriesTracker.trim() || undefined,
    };

    onCreateProject(newProj);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-panel border border-line rounded-2xl w-full max-w-[720px] max-h-[92vh] overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line/60 pb-3">
          <div>
            <small className="text-accent text-[11px] font-bold tracking-wider">PROJECT SETUP / 01</small>
            <h2 className="text-xl font-bold text-text mt-0.5">Create New Video Project</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-muted hover:text-text hover:bg-hover transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Project Name */}
        {mode !== 'torque' && <div>
          <label className="text-xs text-muted block mb-1">Project Name</label>
          <input
            type="text"
            placeholder="e.g. The 1% Rule (Bengali Explainer)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent font-medium"
          />
        </div>}

        {/* Format & Language Row */}
        {mode !== 'torque' && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                ['9:16', 'Portrait', 'Shorts / Reels'],
                ['16:9', 'Landscape', 'YouTube'],
                ['1:1', 'Square', 'Social Feed'],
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
                  <strong className="text-xs block text-accent">{asp}</strong>
                  <span className="text-[11px] text-text block font-medium">{lbl}</span>
                  <span className="text-[9px] text-muted block">{sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>}

        {/* Visual Style Selection */}
        {mode !== 'torque' && <div>
          <label className="text-xs text-muted block mb-1.5">Visual Art Style</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'folk', name: '2D Bangla Story', icon: '🎭', desc: 'sus.lessons & Likhche Sahid' },
              { id: 'stick', name: 'Stickman Story', icon: '✳', desc: 'Fast cartoon character' },
              { id: 'tech', name: 'Tech Explainer', icon: '⚡', desc: 'Dark neon HUD' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStyle(st.id)}
                className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all ${
                  style === st.id
                    ? 'border-accent bg-selected text-text ring-1 ring-accent shadow-sm'
                    : 'border-line bg-field hover:bg-hover text-muted hover:text-text'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-lg">{st.icon}</span>
                  <strong className="text-xs">{st.name}</strong>
                </div>
                <span className="text-[10px] text-muted">{st.desc}</span>
              </button>
            ))}
          </div>
        </div>}

        {/* INPUT MODE TABS */}
        <div className="pt-2 border-t border-line/60">
          <div className="flex items-center gap-2 mb-3 bg-field p-1 rounded-xl border border-line">
            {[
              { id: 'idea', label: '💡 Idea & Brief (AI Script)', desc: 'Generate from topic' },
              { id: 'script', label: '✍️ Full Script', desc: 'Write or paste text' },
              { id: 'import', label: '📁 Upload / SRT', desc: 'Import subtitles' },
              { id: 'torque', label: '🏍️ TorqueTalk', desc: 'Car or bike comparison' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as any)}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all flex flex-col items-center gap-0.5 ${
                  mode === m.id
                    ? 'bg-selected text-accent shadow-sm border border-accent/40'
                    : 'text-muted hover:text-text hover:bg-hover'
                }`}
              >
                <span>{m.label}</span>
                <span className="text-[10px] font-normal opacity-75">{m.desc}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: IDEA & BRIEF MODE */}
          {mode === 'torque' && (
            <div className="flex flex-col gap-3 p-3 rounded-xl border border-accent/30 bg-selected/40">
              <p className="text-xs text-muted">Create a Hindi automotive comparison with TorqueTalk's native Remotion template. The starter script is manual, so creation uses no AI credits.</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-muted">Vehicle A<input value={vehicleA} onChange={(e) => setVehicleA(e.target.value)} placeholder="Classic 350" className="mt-1 w-full bg-field border border-line rounded-lg p-2 text-text" /></label>
                <label className="text-xs text-muted">Vehicle B<input value={vehicleB} onChange={(e) => setVehicleB(e.target.value)} placeholder="Honda CB350" className="mt-1 w-full bg-field border border-line rounded-lg p-2 text-text" /></label>
                <label className="text-xs text-muted">Category<select value={vehicleCategory} onChange={(e) => setVehicleCategory(e.target.value as 'car' | 'bike')} className="mt-1 w-full bg-field border border-line rounded-lg p-2 text-text"><option value="bike">Bike</option><option value="car">Car</option></select></label>
                <label className="text-xs text-muted">Budget badge<input value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="₹2.2 LAKH" className="mt-1 w-full bg-field border border-line rounded-lg p-2 text-text" /></label>
              </div>
              {torqueError && <p className="text-xs text-red-400">{torqueError}</p>}
            </div>
          )}
          {mode === 'idea' && (
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-muted block mb-1">Enter your Idea, Brief, or Theme</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Describe the 1% savings rule comparing two friends over a year with compound interest and discipline..."
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent leading-relaxed resize-y"
                />
              </div>

              {/* Quick Preset Ideas Chips */}
              <div>
                <span className="text-[11px] text-muted block mb-1.5 font-medium">Quick Inspiration:</span>
                <div className="flex flex-wrap gap-1.5">
                  {quickIdeas.map((qi, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setIdeaText(qi.text);
                        if (!name) setName(qi.label);
                      }}
                      className="px-2.5 py-1 rounded-full bg-field hover:bg-selected hover:text-accent border border-line text-[11px] text-muted transition-colors"
                    >
                      + {qi.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button: Generate Script with AI */}
              <button
                type="button"
                onClick={handleGenerateScript}
                disabled={isGeneratingScript || !ideaText.trim()}
                className="bg-accent hover:bg-accent-hover text-on-accent font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                {isGeneratingScript ? 'Synthesizing 5-Scene Script with AI...' : '✨ Generate Multi-Scene Script'}
              </button>

              {/* Generated Cues Preview */}
              {generatedCues.length > 0 && (
                <div className="p-3 bg-field/60 border border-line rounded-xl flex flex-col gap-2 max-h-48 overflow-y-auto">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-semibold text-text flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10b981]" /> Generated {generatedCues.length} Scenes
                    </span>
                    <button
                      type="button"
                      onClick={() => setGeneratedCues([])}
                      className="text-muted hover:text-red-400 text-[10px]"
                    >
                      Clear
                    </button>
                  </div>
                  {generatedCues.map((c, i) => (
                    <div key={i} className="text-[11px] p-2 bg-panel rounded-lg border border-line/70 flex gap-2">
                      <span className="font-bold text-accent shrink-0">{i + 1}.</span>
                      <span className="text-text flex-1">{c.text}</span>
                      <span className="text-muted text-[10px] shrink-0 font-mono">{c.start}s–{c.end}s</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FULL SCRIPT MODE */}
          {mode === 'script' && (
            <div className="flex flex-col gap-2">
              <label className="text-xs text-muted block">Paste or Type Narration Script</label>
              <textarea
                rows={6}
                placeholder="Type your narration here. Each period (.) or Bengali danda (।) will automatically create a new scene on your timeline..."
                value={rawScriptText}
                onChange={(e) => setRawScriptText(e.target.value)}
                className="w-full bg-field border border-line rounded-lg p-2.5 text-xs text-text outline-none focus:border-accent leading-relaxed font-sans resize-y"
              />
              <div className="text-[11px] text-muted flex justify-between">
                <span>
                  Scenes estimated:{' '}
                  <b className="text-text font-bold">
                    {rawScriptText.split(/(?<=[.!?।])\s+|\n+/).filter((s) => s.trim()).length || 0}
                  </b>
                </span>
                <span>Auto-flex scene timing enabled</span>
              </div>
            </div>
          )}

          {/* TAB 3: UPLOAD / SRT MODE */}
          {mode === 'import' && (
            <div className="flex flex-col gap-3">
              <div className="border-2 border-dashed border-line hover:border-accent rounded-xl p-5 text-center flex flex-col items-center justify-center gap-2 bg-field/40 transition-colors">
                <Upload className="w-6 h-6 text-accent" />
                <div className="text-xs">
                  <label className="text-accent font-semibold cursor-pointer hover:underline">
                    Click to upload
                    <input
                      type="file"
                      accept=".srt,.vtt,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>{' '}
                  or drag and drop your .srt / .vtt file
                </div>
                {uploadedFileName && (
                  <span className="text-[11px] text-[#10b981] font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {uploadedFileName} loaded
                  </span>
                )}
              </div>

              <div>
                <label className="text-[11px] text-muted block mb-1 font-medium">Or paste raw SRT contents:</label>
                <textarea
                  rows={4}
                  placeholder={`1\n00:00:01,000 --> 00:00:04,500\nমা, দাদাকে বলো ঘরটা ছেড়ে দিতে।`}
                  value={srtText}
                  onChange={(e) => setSrtText(e.target.value)}
                  className="w-full bg-field border border-line rounded-lg p-2 text-xs font-mono text-text outline-none focus:border-accent leading-relaxed resize-y"
                />
              </div>
            </div>
          )}
        </div>

        {/* Optional Branding Settings */}
        {mode !== 'torque' && <div className="p-3 bg-field/50 border border-line rounded-xl grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="text-muted block mb-1 text-[11px]">Top Brand Pill (Optional)</label>
            <input
              type="text"
              placeholder="e.g. sus.lessons or @channel"
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              className="w-full bg-panel border border-line rounded-lg p-2 text-xs text-text outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-muted block mb-1 text-[11px]">Series Tag / Tracker (Optional)</label>
            <input
              type="text"
              placeholder="e.g. ৩০ দিনে ৩০টা বই • দিন ১/৩০"
              value={seriesTracker}
              onChange={(e) => setSeriesTracker(e.target.value)}
              className="w-full bg-panel border border-line rounded-lg p-2 text-xs text-text outline-none focus:border-accent"
            />
          </div>
        </div>}

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-line/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-button hover:bg-hover text-text text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={torqueBusy || (mode === 'torque' && (!vehicleA.trim() || !vehicleB.trim() || !budget.trim()))}
            className="primary px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> {torqueBusy ? 'Creating TorqueTalk project...' : 'Open in Studio & Prepare →'}
          </button>
        </div>
      </div>
    </div>
  );
};
