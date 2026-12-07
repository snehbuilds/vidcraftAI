import React from 'react';
import { STYLES } from '../constants';
import { Project } from '../types';
import { Card, CardContent } from './ui/Card';
import { Badge } from './ui/Badge';

interface StylesPageProps {
  currentStyle: string;
  onSelectStyle: (styleId: string) => void;
}

export const StylesPage: React.FC<StylesPageProps> = ({ currentStyle, onSelectStyle }) => {
  return (
    <div className="library max-w-[1160px] mx-auto p-11 select-none">
      <div className="heading mb-6">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">VISUAL ENGINES</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Creative visual styles.</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {STYLES.map((st) => {
          const isSelected = currentStyle === st.id;
          return (
            <Card
              key={st.id}
              onClick={() => onSelectStyle(st.id)}
              className={`optioncard cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isSelected
                  ? 'border-accent bg-selected ring-2 ring-accent'
                  : 'border-line bg-panel hover:bg-hover'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onSelectStyle(st.id); }}
            >
              <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">{st.icon}</span>
                {isSelected && (
                  <Badge variant="accent">Active</Badge>
                )}
              </div>
              <h3 className="text-base font-bold text-text mb-1">{st.name}</h3>
              <p className="text-muted text-xs leading-relaxed">
                {st.id === 'stick'
                  ? 'Procedural Stickman character animation with kinematics, walk cycles, and props.'
                  : st.id === 'tech'
                  ? 'High-contrast dark terminal with glowing laser scanline and animated metric chips.'
                  : st.id === 'folk'
                  ? 'Warm Bangla storytelling aesthetic with golden accents and rich typography.'
                  : 'Dynamic procedural motion design with kinetic cards and easing.'}
              </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

