import React, { useState, useEffect, useMemo } from 'react';
import { Project, Cue, Preferences } from '../types';
import { CartoonSetup } from './CartoonSetup';
import {
  OTHER_LANGUAGES,
  PRIMARY_LANGUAGES,
  PROVIDERS,
  STYLES,
  getDefaultVoice,
} from '../constants';
import {
  Sparkles,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Search,
  Clock,
} from 'lucide-react';
import { StyleVisualPreview } from './StyleVisualPreview';
import { Button } from './ui/Button';
import { Input, Select, Textarea } from './ui/Input';
import { Label } from './ui/Label';
import { Badge } from './ui/Badge';
import { Separator } from './ui/Separator';

interface NewProjectModalProps {
  onClose: () => void;
  onCreateProject: (project: Project) => void;
  sidecarUrl?: string;
  prefs?: Preferences;
}

type ContentSource = 'idea' | 'script' | 'import';
type VideoType = 'style' | 'cartoon' | 'torque';

const RECENT_STYLES_KEY = 'vidcraft-recent-styles';

function loadRecentStyles(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_STYLES_KEY) || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return ['folk', 'stick', 'cartoon', 'gsap'];
}

function recordRecentStyle(id: string) {
  try {
    const next = [id, ...loadRecentStyles().filter((item) => item !== id)].slice(0, 4);
    localStorage.setItem(RECENT_STYLES_KEY, JSON.stringify(next));
  } catch {}
}

type UnifiedOption = {
  id: string;
  name: string;
  desc: string;
  kind: VideoType;
};

const ALL_TYPE_OPTIONS: UnifiedOption[] = [
  {
    id: 'cartoon',
    name: '2D Cartoon Cast',
    desc: 'Character dialogue & scenes',
    kind: 'cartoon',
  },
  ...STYLES.map((s) => ({
    id: s.id,
    name: s.name,
    desc: s.id === 'torque' ? 'Automotive comparison / spotlight' : s.id,
    kind: 'style' as const,
  })),
];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  onClose,
  onCreateProject,
  sidecarUrl = 'http://127.0.0.1:8765',
  prefs,
}) => {
  const defaultProvider = prefs?.defaultProvider || 'edge-tts';
  const defaultScriptEngine =
    prefs?.scriptProvider === 'Antigravity (Headless)' ? 'antigravity' : 'local';
  const wpm = prefs?.wpm || 145;

  // Wizard Step
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Project Setup & Content
  const [name, setName] = useState('');
  const [lang, setLang] = useState('bn');
  const [showAllLangs, setShowAllLangs] = useState(false);
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [provider, setProvider] = useState(defaultProvider);
  const [voice, setVoice] = useState(() => getDefaultVoice(defaultProvider, 'bn'));
  const [voiceTouched, setVoiceTouched] = useState(false);
  const [contentSource, setContentSource] = useState<ContentSource>('idea');

  // Step 1: Idea Mode
  const [ideaText, setIdeaText] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [scriptError, setScriptError] = useState('');
  const [generatedCues, setGeneratedCues] = useState<Cue[]>([]);
  const [scriptEngine, setScriptEngine] = useState<'local' | 'antigravity'>(defaultScriptEngine);
  const [agyAccounts, setAgyAccounts] = useState<string[]>(['default']);
  const [agyAccount, setAgyAccount] = useState<string>('default');

  // Step 1: Script & SRT Mode
  const [rawScriptText, setRawScriptText] = useState('');
  const [srtText, setSrtText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isDraggingSrt, setIsDraggingSrt] = useState(false);

  // Step 1: Branding
  const [pageName, setPageName] = useState('');
  const [seriesTracker, setSeriesTracker] = useState('');
  const [showBranding, setShowBranding] = useState(false);

  // Step 2: Type & Visual Style
  const [videoType, setVideoType] = useState<VideoType>('style');
  const [style, setStyle] = useState('folk');
  const [styleQuery, setStyleQuery] = useState('');
  const [recentIds] = useState<string[]>(loadRecentStyles);

  // Step 2: Optional TorqueTalk Remotion Comparison Template
  const [useTorqueTemplate, setUseTorqueTemplate] = useState(false);
  const [vehicleA, setVehicleA] = useState('');
  const [vehicleB, setVehicleB] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'bike'>('bike');
  const [budget, setBudget] = useState('');
  const [torqueBusy, setTorqueBusy] = useState(false);
  const [torqueError, setTorqueError] = useState('');

  // Auto-fill Vehicle A / B if name or idea has "X vs Y"
  useEffect(() => {
    const source = `${name} ${ideaText}`.trim();
    const vsMatch = source.match(/(.+?)\s+vs\.?\s+(.+)/i);
    if (vsMatch) {
      if (!vehicleA) setVehicleA(vsMatch[1].trim());
      if (!vehicleB) setVehicleB(vsMatch[2].split(/[,\n]/)[0].trim());
    }
  }, [name, ideaText]);

  useEffect(() => {
    if (!voiceTouched) {
      setVoice(getDefaultVoice(provider, lang));
    }
  }, [provider, lang, voiceTouched]);

  useEffect(() => {
    fetch(`${sidecarUrl.replace(/\/$/, '')}/ai/agy/accounts`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.accounts?.length) {
          setAgyAccounts(d.accounts.map((a: any) => a.name));
          if (d.active_account) setAgyAccount(d.active_account);
        }
      })
      .catch(() => {});
  }, [sidecarUrl]);

  const quickIdeas = [
    {
      label: '১% রুল (Finance)',
      text: 'প্রতিদিন ১০০ টাকা খরচ বনাম সঞ্চয়, ১% নিয়মে এক বছরে ৩৬,৫০০ টাকার ব্যবধান',
    },
    {
      label: 'চুপ থাকতে শেখো (Life)',
      text: 'চুপ থাকতে শেখো, সবাইকে সব কথা বুঝিয়ে বলার দরকার নেই, নীরবতাই আসল শক্তি',
    },
    {
      label: 'কাফকার রূপান্তর (Story)',
      text: 'ফ্রাঞ্জ কাফকার দ্য মেটামরফোসিস: চাকরি চলে গেলে পরিবারের আসল চেহারা ও শিক্ষা',
    },
    {
      label: 'AI Coding Tools',
      text: 'Claude Code ও AI কোডিংয়ে ৪টি সেরা প্লাগইন যা ডেভেলপারদের কাজ সহজ করে',
    },
    {
      label: 'সকালের শৃঙ্খলা',
      text: 'সকালে বিছানা ছাড়া থেকে শুরু করে সারাদিনের উৎপাদনশীলতা ও লক্ষ্যের গল্প',
    },
  ];

  const parseSRT = (text: string): Cue[] => {
    const blocks = text.trim().split(/\n\s*\n/);
    const parsed: Cue[] = [];

    const timeToSeconds = (tStr: string): number => {
      const match = tStr.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
      if (!match) return 0;
      const [, h, m, s, ms] = match;
      return (
        parseInt(h, 10) * 3600 +
        parseInt(m, 10) * 60 +
        parseInt(s, 10) +
        parseInt(ms, 10) / 1000
      );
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

  const buildLocalOutline = (sourceText: string): Cue[] => {
    const lines = sourceText
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const seed =
      lines.length > 0
        ? lines
        : [
            'প্রতিদিনের ছোট সিদ্ধান্তই একদিন মানুষের সবচেয়ে বড় রূপান্তর ঘটায়।',
            'যখন মানুষ নিজের লক্ষ্যে অটল থাকে, পথ নিজে থেকেই তৈরি হয়ে যায়।',
            'সবাই যখন বাধা দেখে, দূরদর্শী মানুষ তখন সুযোগের সন্ধান পায়।',
            'আজকের এই একটি পদক্ষেপই বদলে দিতে পারে তোমার পুরো আগামী।',
          ];

    let cur = 0;
    return seed.map((text, i) => {
      const words = text.split(/\s+/).filter(Boolean).length;
      const dur = Math.max(2.5, Math.min(8, Math.round((words / (wpm / 60)) * 10) / 10 || 3.5));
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
  };

  const handleGenerateScript = async () => {
    const prompt = ideaText.trim();
    if (!prompt) return;

    setIsGeneratingScript(true);
    setScriptError('');
    try {
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/ai/generate-script`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: prompt,
          lang,
          scenes_count: 5,
          provider: scriptEngine,
          account: scriptEngine === 'antigravity' ? agyAccount : undefined,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || `Sidecar returned HTTP ${res.status}`);
      }
      if (!data?.cues?.length) {
        throw new Error('AI script generator returned no scenes.');
      }

      setGeneratedCues(data.cues);
      if (!name.trim() && data.title) {
        setName(data.title);
      }
    } catch (e: any) {
      setScriptError(
        e?.message ||
          'Could not reach sidecar AI script generator. Check System settings or use local outline.',
      );
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const loadSrtFile = (file: File) => {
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadSrtFile(file);
  };

  const scriptMetrics = useMemo(() => {
    const looksLikeSrt = /\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(rawScriptText);
    if (looksLikeSrt) {
      const cues = parseSRT(rawScriptText);
      const dur = cues.at(-1)?.end || 0;
      return { isSrt: true, scenes: cues.length, seconds: dur };
    }
    const lines = rawScriptText
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const words = rawScriptText.trim().split(/\s+/).filter(Boolean).length;
    const seconds = words ? Math.round((words / (wpm / 60)) * 10) / 10 : 0;
    return { isSrt: false, scenes: lines.length, seconds };
  }, [rawScriptText, wpm]);

  const filteredOptions = useMemo(
    () =>
      ALL_TYPE_OPTIONS.filter(
        (s) =>
          s.name.toLowerCase().includes(styleQuery.toLowerCase()) ||
          s.id.toLowerCase().includes(styleQuery.toLowerCase()) ||
          s.desc.toLowerCase().includes(styleQuery.toLowerCase()),
      ),
    [styleQuery],
  );

  const recentOptions = useMemo(
    () =>
      recentIds
        .map((id) => ALL_TYPE_OPTIONS.find((opt) => opt.id === id))
        .filter((opt): opt is UnifiedOption => Boolean(opt)),
    [recentIds],
  );

  const selectOption = (opt: UnifiedOption) => {
    setVideoType(opt.kind);
    if (opt.kind === 'style') {
      setStyle(opt.id);
    }
  };

  const handleCreate = async () => {
    if (videoType === 'style' && style === 'torque' && useTorqueTemplate) {
      setTorqueError('');
      setTorqueBusy(true);
      try {
        const response = await fetch(`${sidecarUrl.replace(/\/$/, '')}/torque/create-comparison`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: vehicleCategory,
            vehicle_a: vehicleA,
            vehicle_b: vehicleB,
            budget,
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || `HTTP ${response.status}`);
        recordRecentStyle('torque');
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

    if (contentSource === 'idea' && generatedCues.length > 0) {
      cues = generatedCues;
    } else if (contentSource === 'import' && srtText.trim()) {
      cues = parseSRT(srtText);
      if (cues.length === 0) {
        cues = buildLocalOutline(srtText);
      }
    } else {
      const source = rawScriptText || ideaText;
      const looksLikeSrt = /\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(source);
      const parsedFromScript = looksLikeSrt ? parseSRT(source) : [];
      cues = parsedFromScript.length > 0 ? parsedFromScript : buildLocalOutline(source);
    }

    const newProj: Project = {
      id: String(Date.now()),
      name: projName,
      lang,
      aspect,
      style,
      provider,
      voice: voice.trim() || getDefaultVoice(provider, lang),
      cues,
      pageName: pageName.trim() || undefined,
      seriesTracker: seriesTracker.trim() || undefined,
      fromSrt:
        contentSource === 'import' ||
        /\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(rawScriptText || ideaText),
      useAgy: scriptEngine === 'antigravity',
      agyAccount: scriptEngine === 'antigravity' ? agyAccount : undefined,
    };

    recordRecentStyle(style);
    onCreateProject(newProj);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-panel border border-line rounded-xl w-full max-w-[960px] max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header with Stepper */}
        <div className="px-6 py-4 border-b border-line bg-field/40 flex flex-wrap items-center justify-between gap-4 flex-none">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
              <span>Workspace</span>
              <span>/</span>
              <span className="text-text">New Project</span>
            </div>
            <h2 className="text-base font-bold tracking-tight text-text mt-0.5">
              {step === 1 ? 'Step 1 — Content & Project Setup' : 'Step 2 — Video Type & Visual Style'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-line bg-field p-1 gap-1 text-xs">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-3 py-1 rounded-md font-medium transition-colors border-0 ${
                  step === 1
                    ? 'bg-selected text-accent'
                    : 'bg-transparent text-muted hover:text-text'
                }`}
              >
                1. Content &amp; Setup
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className={`px-3 py-1 rounded-md font-medium transition-colors border-0 ${
                  step === 2
                    ? 'bg-selected text-accent'
                    : 'bg-transparent text-muted hover:text-text'
                }`}
              >
                2. Type &amp; Style
              </button>
            </div>
            <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 5 cols: Project Name, Language, Format, Voice */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-proj-name">Project Name</Label>
                  <Input
                    id="new-proj-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. The 1% Rule (Bengali Explainer)"
                  />
                </div>

                {/* Language */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label>Language</Label>
                    <button
                      type="button"
                      onClick={() => setShowAllLangs((v) => !v)}
                      className="text-[11px] text-accent hover:underline bg-transparent border-0 p-0 inline-flex items-center gap-0.5"
                    >
                      {showAllLangs ? 'Fewer' : 'More languages'}
                      {showAllLangs ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PRIMARY_LANGUAGES.map(([id, glyph, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLang(id)}
                        className={`p-2 rounded-md border text-center transition-colors ${
                          lang === id
                            ? 'border-accent bg-selected text-text font-semibold'
                            : 'border-line bg-field text-muted hover:text-text hover:bg-hover'
                        }`}
                      >
                        <span className="text-sm block text-accent font-bold">{glyph}</span>
                        <span className="text-[11px] block">{label}</span>
                      </button>
                    ))}
                  </div>
                  {showAllLangs && (
                    <Select value={lang} onChange={(e) => setLang(e.target.value)}>
                      {[...PRIMARY_LANGUAGES, ...OTHER_LANGUAGES].map(([id, , label]) => (
                        <option key={id} value={id}>
                          {label} ({id})
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                {/* Aspect Ratio */}
                <div className="flex flex-col gap-1.5">
                  <Label>Format</Label>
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
                        className={`p-2 rounded-md border text-center transition-colors ${
                          aspect === asp
                            ? 'border-accent bg-selected text-text font-semibold'
                            : 'border-line bg-field text-muted hover:text-text hover:bg-hover'
                        }`}
                      >
                        <strong className="text-xs block text-accent font-mono">{asp}</strong>
                        <span className="text-[11px] text-text block">{lbl}</span>
                        <span className="text-[9px] text-muted block">{sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Voice Provider & Default Voice */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="new-proj-provider">Voice Provider</Label>
                    <Select
                      id="new-proj-provider"
                      value={provider}
                      onChange={(e) => setProvider(e.target.value)}
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="new-proj-voice">Default Voice</Label>
                    <Input
                      id="new-proj-voice"
                      value={voice}
                      onChange={(e) => {
                        setVoiceTouched(true);
                        setVoice(e.target.value);
                      }}
                      placeholder="Voice ID"
                    />
                  </div>
                </div>

                {/* Optional Branding */}
                <div className="border border-line rounded-lg bg-field/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowBranding(!showBranding)}
                    className="w-full px-3 py-2 flex items-center justify-between text-[11px] text-muted hover:text-text bg-transparent border-0"
                  >
                    <span>Branding &amp; series pills (optional)</span>
                    <span>{showBranding ? 'Hide' : 'Configure'}</span>
                  </button>
                  {showBranding && (
                    <div className="px-3 pb-3 pt-2 grid grid-cols-2 gap-2.5 border-t border-line/60">
                      <div className="flex flex-col gap-1">
                        <Label>Brand Pill</Label>
                        <Input
                          placeholder="@channel"
                          value={pageName}
                          onChange={(e) => setPageName(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label>Series Tracker</Label>
                        <Input
                          placeholder="Day 1/30"
                          value={seriesTracker}
                          onChange={(e) => setSeriesTracker(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 7 cols: Content Input (Idea / Script / SRT) */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="grid grid-cols-3 gap-1.5 bg-field p-1 rounded-lg border border-line">
                  {[
                    { id: 'idea', label: 'Idea & Brief', desc: 'AI script' },
                    { id: 'script', label: 'Full Script', desc: 'Paste narration' },
                    { id: 'import', label: 'Upload / SRT', desc: 'Timed subtitles' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setContentSource(m.id as ContentSource)}
                      className={`py-2 px-2.5 rounded-md text-xs font-semibold transition-colors flex flex-col items-center gap-0.5 border ${
                        contentSource === m.id
                          ? 'bg-selected text-accent border-accent/40'
                          : 'bg-transparent text-muted hover:text-text hover:bg-hover border-transparent'
                      }`}
                    >
                      <span>{m.label}</span>
                      <span className="text-[10px] font-normal opacity-75">{m.desc}</span>
                    </button>
                  ))}
                </div>

                {contentSource === 'idea' && (
                  <div className="flex flex-col gap-3.5 rounded-lg border border-line bg-field/30 p-4">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="idea-brief">Idea, Brief, or Story Premise</Label>
                      <Textarea
                        id="idea-brief"
                        rows={4}
                        placeholder="e.g. Describe the 1% savings rule comparing two friends over a year with compound interest..."
                        value={ideaText}
                        onChange={(e) => setIdeaText(e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] text-muted font-medium">Quick Inspiration</span>
                      <div className="flex flex-wrap gap-1.5">
                        {quickIdeas.map((qi, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setIdeaText(qi.text);
                              if (!name) setName(qi.label);
                            }}
                            className="px-2.5 py-1 rounded-full bg-panel hover:bg-selected hover:text-accent border border-line text-[11px] text-muted transition-colors"
                          >
                            + {qi.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        className="w-48"
                        value={scriptEngine}
                        onChange={(e) => setScriptEngine(e.target.value as any)}
                      >
                        <option value="local">Fast Local Outline</option>
                        <option value="antigravity">Headless Antigravity (agy)</option>
                      </Select>
                      {scriptEngine === 'antigravity' && (
                        <Select
                          className="w-40"
                          value={agyAccount}
                          onChange={(e) => setAgyAccount(e.target.value)}
                        >
                          {agyAccounts.map((a) => (
                            <option key={a} value={a}>
                              Account: {a}
                            </option>
                          ))}
                        </Select>
                      )}
                      <Button
                        variant="primary"
                        onClick={handleGenerateScript}
                        disabled={isGeneratingScript || !ideaText.trim()}
                        className="ml-auto"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isGeneratingScript ? 'Generating...' : 'Generate Script'}
                      </Button>
                    </div>

                    {scriptError && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400">
                          <AlertTriangle className="w-4 h-4 flex-none" />
                          <span>{scriptError}</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setGeneratedCues(buildLocalOutline(ideaText));
                            if (!name.trim()) setName(ideaText.trim().slice(0, 32));
                            setScriptError('');
                          }}
                        >
                          Use Local Outline
                        </Button>
                      </div>
                    )}

                    {generatedCues.length > 0 && (
                      <div className="rounded-lg border border-line bg-panel p-3 flex flex-col gap-2 max-h-52 overflow-y-auto">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-text flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            Generated {generatedCues.length} Scenes
                          </span>
                          <Button variant="ghost" size="sm" onClick={() => setGeneratedCues([])}>
                            Clear
                          </Button>
                        </div>
                        {generatedCues.map((c, i) => (
                          <div
                            key={i}
                            className="text-[11px] p-2 bg-field rounded-md border border-line/70 flex gap-2"
                          >
                            <span className="font-bold text-accent shrink-0">{i + 1}.</span>
                            <span className="text-text flex-1">{c.text}</span>
                            <span className="text-muted text-[10px] shrink-0 font-mono tabular-nums">
                              {c.start}s–{c.end}s
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {contentSource === 'script' && (
                  <div className="flex flex-col gap-3 rounded-lg border border-line bg-field/30 p-4">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="full-script-text">Paste or Type Narration Script</Label>
                      <Textarea
                        id="full-script-text"
                        rows={10}
                        placeholder="Type your narration here. Each period (.) or Bengali danda (।) creates a new scene..."
                        value={rawScriptText}
                        onChange={(e) => setRawScriptText(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                      {scriptMetrics.isSrt ? (
                        <Badge variant="accent">
                          SRT detected · {scriptMetrics.scenes} timed cues
                        </Badge>
                      ) : (
                        <span className="font-mono tabular-nums">
                          Estimated: <strong className="text-text">{scriptMetrics.scenes}</strong>{' '}
                          scenes · <strong className="text-text">{scriptMetrics.seconds}s</strong>{' '}
                          (@ {wpm} WPM)
                        </span>
                      )}
                      <span>Auto-flex scene timing enabled</span>
                    </div>
                  </div>
                )}

                {contentSource === 'import' && (
                  <div className="flex flex-col gap-3.5 rounded-lg border border-line bg-field/30 p-4">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingSrt(true);
                      }}
                      onDragLeave={() => setIsDraggingSrt(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingSrt(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) loadSrtFile(file);
                      }}
                      className={`border-2 border-dashed rounded-lg p-5 text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                        isDraggingSrt
                          ? 'border-accent bg-selected'
                          : 'border-line hover:border-accent bg-field/50'
                      }`}
                    >
                      <Upload className="w-5 h-5 text-accent" />
                      <div className="text-xs text-muted">
                        <label className="inline m-0 text-accent font-semibold cursor-pointer hover:underline">
                          Click to upload
                          <input
                            type="file"
                            accept=".srt,.vtt,.txt"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>{' '}
                        or drag and drop your .srt / .vtt / .txt file
                      </div>
                      {uploadedFileName && (
                        <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {uploadedFileName} loaded
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <Label>Or paste raw SRT contents</Label>
                        {srtText.trim() && (
                          <Badge variant="accent" className="font-mono">
                            {parseSRT(srtText).length} cues detected
                          </Badge>
                        )}
                      </div>
                      <Textarea
                        rows={6}
                        className="font-mono"
                        placeholder={`1\n00:00:01,000 --> 00:00:04,500\nমা, দাদাকে বলো ঘরটা ছেড়ে দিতে।`}
                        value={srtText}
                        onChange={(e) => setSrtText(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STEP 2: Video Type & Visual Style */
            <div className="flex flex-col gap-5">
              {/* Summary Strip from Step 1 */}
              <div className="rounded-lg border border-line bg-field/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-text">
                    {name.trim() || 'Untitled Video Project'}
                  </span>
                  <span className="h-3 w-px bg-line" />
                  <span className="font-mono text-muted uppercase">{lang}</span>
                  <span className="h-3 w-px bg-line" />
                  <span className="font-mono text-muted">{aspect}</span>
                  <span className="h-3 w-px bg-line" />
                  <span className="text-muted">
                    {provider} · {voice}
                  </span>
                </div>
                <Badge variant="outline" className="capitalize">
                  Source: {contentSource}
                </Badge>
              </div>

              {/* Recently Used Top Cards */}
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted mb-2.5">
                  <Clock className="w-3.5 h-3.5 text-accent" />
                  <span>Recently Used</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {recentOptions.map((opt) => {
                    const active =
                      opt.kind === videoType && (opt.kind !== 'style' || style === opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectOption(opt)}
                        className={`p-0 rounded-lg border overflow-hidden text-left transition-all flex flex-col ${
                          active
                            ? 'border-accent bg-selected ring-1 ring-accent/40'
                            : 'border-line bg-field/50 hover:bg-hover'
                        }`}
                      >
                        <StyleVisualPreview styleId={opt.id} className="h-20 w-full shrink-0 border-b border-line/60" />
                        <div className="p-2.5 flex items-center justify-between gap-2 w-full">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-text truncate">{opt.name}</div>
                            <div className="text-[10px] text-muted truncate">{opt.desc}</div>
                          </div>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-accent flex-none" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Unified Visual Styles & Templates Gallery */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <Label>All Visual Styles &amp; Templates ({filteredOptions.length})</Label>
                  <div className="relative w-56">
                    <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={styleQuery}
                      onChange={(e) => setStyleQuery(e.target.value)}
                      placeholder="Filter styles..."
                      className="pl-8 h-8"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filteredOptions.map((opt) => {
                    const active =
                      opt.kind === videoType && (opt.kind !== 'style' || style === opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectOption(opt)}
                        className={`p-0 rounded-lg border overflow-hidden text-left transition-all flex flex-col ${
                          active
                            ? 'border-accent bg-selected ring-1 ring-accent/40'
                            : 'border-line bg-field/50 hover:bg-hover'
                        }`}
                      >
                        <StyleVisualPreview styleId={opt.id} className="h-20 w-full shrink-0 border-b border-line/60" />
                        <div className="p-2.5 flex items-center justify-between gap-2 w-full">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-text truncate">{opt.name}</div>
                            <div className="text-[10px] font-mono text-muted truncate">{opt.desc}</div>
                          </div>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-accent flex-none" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {videoType === 'cartoon' && (
                <CartoonSetup
                  sidecarUrl={sidecarUrl}
                  name={name}
                  lang={lang}
                  aspect={aspect}
                  accounts={agyAccounts}
                  account={agyAccount}
                  initialTopic={ideaText || rawScriptText}
                  onAccountChange={setAgyAccount}
                  onCreate={(title, cues, cartoon) => {
                    recordRecentStyle('cartoon');
                    onCreateProject({
                      id: String(Date.now()),
                      name: title,
                      lang,
                      aspect,
                      style: 'folk',
                      provider,
                      voice: voice.trim() || getDefaultVoice(provider, lang),
                      cues,
                      cartoon,
                      useAgy: true,
                      agyAccount,
                      pageName: pageName.trim() || undefined,
                      seriesTracker: seriesTracker.trim() || undefined,
                    });
                    onClose();
                  }}
                />
              )}

              {videoType === 'style' && style === 'torque' && (
                <div className="rounded-lg border border-line bg-field/40 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-text">
                        TorqueTalk Remotion Comparison Template (Optional)
                      </div>
                      <div className="text-[11px] text-muted mt-0.5">
                        Your Step 1 script will be used directly. Enable this only if you want to generate a spec-sheet Remotion comparison instead.
                      </div>
                    </div>
                    <Button
                      variant={useTorqueTemplate ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setUseTorqueTemplate((v) => !v)}
                    >
                      {useTorqueTemplate ? 'Using Remotion Template' : 'Use Spec Template'}
                    </Button>
                  </div>

                  {useTorqueTemplate && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-line/60">
                      <div className="flex flex-col gap-1.5">
                        <Label>Vehicle A</Label>
                        <Input
                          value={vehicleA}
                          onChange={(e) => setVehicleA(e.target.value)}
                          placeholder="Himalayan 450"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Vehicle B</Label>
                        <Input
                          value={vehicleB}
                          onChange={(e) => setVehicleB(e.target.value)}
                          placeholder="Himalayan 750"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Category</Label>
                        <Select
                          value={vehicleCategory}
                          onChange={(e) => setVehicleCategory(e.target.value as 'car' | 'bike')}
                        >
                          <option value="bike">Bike</option>
                          <option value="car">Car</option>
                        </Select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label>Budget Badge</Label>
                        <Input
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                          placeholder="₹2.85 LAKH"
                        />
                      </div>
                      {torqueError && (
                        <div className="sm:col-span-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                          {torqueError}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-line bg-field/40 flex items-center justify-between gap-3 flex-none">
          {step === 1 ? (
            <>
              <span className="text-[11px] text-muted">
                Next: choose video type &amp; visual style
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={() => setStep(2)}>
                  Next: Type &amp; Style
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(1)}>
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Content
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                {videoType !== 'cartoon' && (
                  <Button
                    variant="primary"
                    onClick={handleCreate}
                    disabled={
                      torqueBusy ||
                      (videoType === 'style' &&
                        style === 'torque' &&
                        useTorqueTemplate &&
                        (!vehicleA.trim() || !vehicleB.trim() || !budget.trim()))
                    }
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {torqueBusy ? 'Creating TorqueTalk project...' : 'Create Project'}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
