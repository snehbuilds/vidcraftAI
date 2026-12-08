import React, { useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { STYLES } from '../constants';
import { Badge } from './ui/Badge';
import { Input } from './ui/Input';
import { StyleVisualPreview } from './StyleVisualPreview';

interface StylesPageProps {
  currentStyle: string;
  onSelectStyle: (styleId: string) => void;
}

const STYLE_DESCRIPTIONS: Record<string, string> = {
  gsap: 'HTML5 & GSAP kinetic motion with crisp vector choreography and timeline easing.',
  torque: 'Automotive spec-sheet comparison and spotlight templates with telemetry overlays.',
  stick: 'Procedural Stickman character animation with kinematics, walk cycles, and props.',
  tech: 'High-contrast dark terminal with glowing scanlines and animated metric chips.',
  folk: 'Warm Bangla storytelling aesthetic with golden accents and traditional typography.',
  noir: 'Atmospheric monochrome and crimson framing for suspense and investigative stories.',
  paper: 'Editorial paper-craft atlas with layered textures and tactile card transitions.',
  motion: 'Creator-first kinetic typography and dynamic split-screen framing.',
  clean: 'Minimalist daylight technical explainer with structured grids.',
  shadow: 'Silhouette puppet theater framing with high-contrast dramatic lighting.',
  deep: 'Layered 3D depth-of-field parallax compositions.',
  inside: 'X-ray anatomical and cutaway mechanical explainer framing.',
  tall: 'Warm 3D storybook perspective with vertical depth.',
  chalk: 'Chalkboard educational explainer with hand-drawn diagram aesthetics.',
  data: 'Data-driven chart, KPI, and infographic storytelling.',
  pop: 'High-saturation pop-info editorial cards.',
  software: 'UI walkthrough and product demo framing with crisp callouts.',
  warm: 'Soft warm canvas for reflective essays and calm narration.',
};

export const StylesPage: React.FC<StylesPageProps> = ({ currentStyle, onSelectStyle }) => {
  const [query, setQuery] = useState('');

  const filtered = STYLES.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.id.toLowerCase().includes(query.toLowerCase()),
  );

  const activeStyle = STYLES.find((s) => s.id === currentStyle) || STYLES[0];

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
              <span>Studio</span>
              <span>/</span>
              <span className="text-text">Visual Styles</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Visual Engine Directory
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: activeStyle.color }}
              />
              <span>Active:</span>
              <strong className="text-text">{activeStyle.name}</strong>
            </div>
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter styles..."
                className="pl-8 h-8 bg-field"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {filtered.map((st) => {
            const isSelected = currentStyle === st.id;
            return (
              <div
                key={st.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectStyle(st.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') onSelectStyle(st.id);
                }}
                className={`cursor-pointer rounded-lg border overflow-hidden text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex flex-col ${
                  isSelected
                    ? 'border-accent bg-selected/60 ring-1 ring-accent/40'
                    : 'border-line bg-panel hover:bg-hover/40'
                }`}
              >
                <StyleVisualPreview
                  styleId={st.id}
                  className="h-24 w-full border-b border-line/60"
                />
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-text truncate">{st.name}</div>
                      <div className="text-[10px] font-mono text-muted">{st.id}</div>
                    </div>
                    {isSelected && (
                      <Badge variant="accent" className="flex-none">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        Active
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed">
                    {STYLE_DESCRIPTIONS[st.id] ||
                      'Dynamic procedural motion design with kinetic cards and easing.'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
