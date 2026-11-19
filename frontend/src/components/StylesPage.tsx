import React from 'react';
import { STYLES } from '../constants';
import { Project } from '../types';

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
            <div
              key={st.id}
              onClick={() => onSelectStyle(st.id)}
              className={`optioncard p-5 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'border-accent bg-selected ring-2 ring-accent'
                  : 'border-line bg-panel hover:bg-hover'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">{st.icon}</span>
                {isSelected && (
                  <span className="text-accent text-xs font-bold bg-accent/20 px-2 py-0.5 rounded">
                    Active
                  </span>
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
            </div>
          );
        })}
      </div>
    </div>
  );
};
