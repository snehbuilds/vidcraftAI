import React from 'react';
import { Home, Film, Palette, Mic, Download, Settings, Users, Clapperboard } from 'lucide-react';
import { Button } from './ui/Button';

interface RailNavProps {
  page: string;
  onNavigate: (page: string) => void;
}

export const RailNav: React.FC<RailNavProps> = ({ page, onNavigate }) => {
  const items = [
    { id: 'home', label: 'Projects', icon: Home },
    { id: 'studio', label: 'Studio', icon: Film },
    { id: 'styles', label: 'Styles', icon: Palette },
    { id: 'characters', label: 'Characters', icon: Users },
    { id: 'scenes', label: 'Scenes', icon: Clapperboard },
    { id: 'voice', label: 'Voice', icon: Mic },
    { id: 'export', label: 'Exports', icon: Download },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="rail w-[60px] flex-none bg-chrome border-r border-line flex flex-col items-center py-3 px-1.5 gap-1.5 select-none">
      {items.map(({ id, label, icon: Icon }) => {
        const isActive = page === id;
        return (
          <Button
            key={id}
            title={label}
            onClick={() => onNavigate(id)}
            variant={isActive ? 'secondary' : 'ghost'}
            size="icon"
            className={`relative nav h-11 w-12 flex-col gap-0.5 text-[9.5px] ${
              isActive
                ? 'text-accent bg-selected font-semibold border border-accent/30'
                : 'text-muted hover:text-text hover:bg-hover border border-transparent'
            }`}
          >
            {isActive && (
              <span className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r bg-accent" />
            )}
            <Icon className="w-[18px] h-[18px] stroke-[1.75]" />
            <span>{label}</span>
          </Button>
        );
      })}
    </nav>
  );
};

