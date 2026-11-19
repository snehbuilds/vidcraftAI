import React from 'react';
import { Home, Film, Palette, Mic, Download, Settings } from 'lucide-react';

interface RailNavProps {
  page: string;
  onNavigate: (page: string) => void;
}

export const RailNav: React.FC<RailNavProps> = ({ page, onNavigate }) => {
  const items = [
    { id: 'home', label: 'Projects', icon: Home },
    { id: 'studio', label: 'Studio', icon: Film },
    { id: 'styles', label: 'Styles', icon: Palette },
    { id: 'voice', label: 'Voice', icon: Mic },
    { id: 'export', label: 'Exports', icon: Download },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="rail w-[68px] flex-none bg-chrome border-r border-line flex flex-col items-center py-3.5 px-1.5 gap-2.5 select-none">
      {items.map(({ id, label, icon: Icon }) => {
        const isActive = page === id;
        return (
          <button
            key={id}
            title={label}
            onClick={() => onNavigate(id)}
            className={`nav w-12 h-12 rounded-lg p-1.5 flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
              isActive
                ? 'text-accent bg-selected font-medium'
                : 'text-muted hover:text-text hover:bg-hover'
            }`}
          >
            <Icon className="w-5 h-5 stroke-[1.65]" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
};
