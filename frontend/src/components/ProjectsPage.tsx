import React from 'react';
import { Project } from '../types';
import { STYLES } from '../constants';
import { Sparkles, ArrowUpRight } from 'lucide-react';

interface ProjectsPageProps {
  projects: Project[];
  onOpenProject: (idx: number) => void;
  onNewProject: () => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  onOpenProject,
  onNewProject,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="library max-w-[1160px] mx-auto p-11 select-none">
      {/* Heading */}
      <div className="heading flex items-center justify-between mb-6">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">YOUR WORKSPACE</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Good to create.</h1>
        </div>
        <span className="text-muted text-[12px] flex items-center gap-1.5">
          <i className="w-2 h-2 rounded-full bg-[#10b981] inline-block" />
          Local workspace
        </span>
      </div>

      {/* Hero Card */}
      <div className="hero relative overflow-hidden border border-line bg-[radial-gradient(ellipse_at_85%_20%,var(--hero-glow),transparent_58%),var(--panel)] rounded-2xl p-9 flex items-center justify-between mb-8 shadow-sm">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">VIDCRAFT STUDIO</small>
          <h1 className="text-3xl font-extrabold tracking-tight max-w-[420px] my-2">
            Ideas into moving stories.
          </h1>
          <p className="text-muted text-[13px] mb-6">
            Start a script, choose an animation style, and render with Apple Silicon GPU.
          </p>
          <button
            onClick={onNewProject}
            className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold text-[13px] rounded-lg px-4 py-2.5 transition-colors shadow-sm flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" /> Create a video
          </button>
        </div>

        {/* Film Artwork Cards */}
        <div className="heroart w-[240px] h-[180px] relative hidden sm:block mr-8">
          <div className="film absolute w-[115px] h-[170px] border border-[#9ba58a] rounded-2xl -rotate-[13deg] bg-gradient-to-br from-[#414a39] to-[#a5bc78] left-5 top-1 flex items-center justify-center text-5xl shadow-xl text-white">
            ✦
          </div>
          <div className="film absolute w-[115px] h-[170px] border border-[#d49e6a] rounded-2xl rotate-[13deg] bg-gradient-to-br from-[#e0a66d] to-[#604334] left-28 top-2.5 flex items-center justify-center text-5xl shadow-xl text-[#fff3db]">
            ✳
          </div>
        </div>
      </div>

      {/* Recent Projects Heading */}
      <div className="heading flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold tracking-tight">Recent projects</h2>
        <small className="text-muted text-[12px]">{projects.length} projects</small>
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {projects.map((p, i) => {
          const styleOpt = STYLES.find((s) => s.id === p.style) || STYLES[0];
          const dur = p.cues.at(-1)?.end || 0;

          return (
            <button
              key={p.id || i}
              onClick={() => onOpenProject(i)}
              className="project p-0 overflow-hidden text-left border border-line bg-panel hover:border-accent/60 rounded-xl transition-all hover:shadow-md group flex flex-col"
            >
              <div
                className="thumb h-[148px] w-full flex items-center justify-center text-5xl transition-transform group-hover:scale-105"
                style={{
                  background:
                    p.style === 'stick'
                      ? 'linear-gradient(145deg, #2b1f1d, #141318)'
                      : p.style === 'folk'
                      ? 'linear-gradient(140deg, #a37c50, #49352f)'
                      : 'radial-gradient(circle at 50% 40%, #3a324a, #161420)',
                }}
              >
                {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt="" className="w-full h-full object-cover" /> : <span>{p.torqueSource ? '🏍️' : styleOpt.icon}</span>}
              </div>
              <div className="info p-3.5 flex justify-between items-center w-full">
                <div className="min-w-0 pr-2">
                  <strong className="block text-[13px] font-bold truncate text-text">
                    {p.name}
                  </strong>
                  <small className="text-muted text-[11px] block mt-0.5">
                    {p.torqueSource ? `TorqueTalk ${p.torqueSource.kind} · ` : ''}{p.aspect} · {formatTime(dur)} · {p.cues.length} scenes
                  </small>
                </div>
                <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors flex-none" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
