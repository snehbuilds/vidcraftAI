import React from 'react';

interface StyleVisualPreviewProps {
  styleId: string;
  className?: string;
}

/**
 * Renders a compact visual frame preview representing how a style looks when rendered.
 */
export const StyleVisualPreview: React.FC<StyleVisualPreviewProps> = ({
  styleId,
  className = '',
}) => {
  switch (styleId) {
    case 'stick':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-b from-[#181b24] to-[#0c0d12] flex flex-col items-center justify-center p-2 ${className}`}
        >
          {/* Stickman SVG */}
          <svg viewBox="0 0 60 60" className="w-10 h-10 stroke-[#ff7043] fill-none" strokeWidth="2.5">
            <circle cx="30" cy="14" r="6" />
            <line x1="30" y1="20" x2="30" y2="38" />
            <line x1="30" y1="25" x2="18" y2="32" />
            <line x1="30" y1="25" x2="42" y2="21" />
            <line x1="30" y1="38" x2="21" y2="52" />
            <line x1="30" y1="38" x2="39" y2="52" />
          </svg>
          <div className="mt-1 px-2 py-0.5 rounded bg-black/70 text-[8px] font-semibold text-white">
            Stickman Scene
          </div>
        </div>
      );

    case 'folk':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-[#d3b88f] to-[#7c523a] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="w-8 h-8 rounded-full border-2 border-[#fff3db]/70 bg-[#5c3a28] flex items-center justify-center text-[#fff3db] text-xs font-bold">
            বা
          </div>
          <div className="mt-1.5 w-4/5 h-1.5 rounded-full bg-[#fff3db]/80" />
          <div className="mt-1 px-2 py-0.5 rounded bg-[#2a1a12]/80 text-[8px] text-[#fff3db]">
            গল্পের দৃশ্য
          </div>
        </div>
      );

    case 'cartoon':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-b from-[#2b3a4a] to-[#17212b] flex flex-col items-center justify-end p-2 ${className}`}
        >
          <div className="flex items-end gap-2">
            <div className="flex flex-col items-center">
              <span className="w-5 h-5 rounded-full bg-[#af7150] border-2 border-[#17212b]" />
              <span className="w-8 h-5 rounded-t-xl bg-[#536d87]" />
            </div>
            <div className="flex flex-col items-center">
              <span className="w-5 h-5 rounded-full bg-[#c98b63] border-2 border-[#17212b]" />
              <span className="w-8 h-5 rounded-t-xl bg-[#d97757]" />
            </div>
          </div>
          <div className="mt-1 w-full text-center px-1.5 py-0.5 rounded bg-black/70 text-[8px] text-white">
            Dialogue Cast
          </div>
        </div>
      );

    case 'torque':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-[#1b1815] via-[#2b2218] to-[#0f0e0d] flex flex-col justify-between p-2 ${className}`}
        >
          <div className="flex justify-between items-center text-[7px] font-mono text-[#d6a35f]">
            <span>SPEC A</span>
            <span>VS</span>
            <span>SPEC B</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 my-1">
            <div className="h-6 rounded border border-[#d6a35f]/40 bg-[#d6a35f]/10 flex items-center justify-center text-[8px] font-bold text-[#f5d29c]">
              349cc
            </div>
            <div className="h-6 rounded border border-white/20 bg-white/5 flex items-center justify-center text-[8px] font-bold text-white">
              348cc
            </div>
          </div>
          <div className="h-1 w-3/4 rounded-full bg-[#d6a35f]" />
        </div>
      );

    case 'gsap':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-[#0b1f1a] to-[#07110f] flex flex-col justify-between p-2 ${className}`}
        >
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-[#10b981]" />
            <span className="w-8 h-2 rounded bg-[#10b981]/30" />
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <div className="w-7 h-7 rounded-md border border-[#10b981]/60 bg-[#10b981]/15 rotate-6" />
            <div className="w-10 h-6 rounded-md bg-[#10b981]/80 -rotate-3" />
          </div>
          <div className="h-1.5 w-2/3 mx-auto rounded bg-white/70" />
        </div>
      );

    case 'tech':
      return (
        <div
          className={`relative overflow-hidden bg-[#090d0a] border-b border-[#425c42]/40 flex flex-col justify-between p-2 font-mono ${className}`}
        >
          <div className="text-[7px] text-[#4ade80]">&gt; SYS.INIT_</div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-5 rounded bg-[#425c42]/30 border border-[#4ade80]/30" />
            <div className="h-5 rounded bg-[#425c42]/30 border border-[#4ade80]/30" />
            <div className="h-5 rounded bg-[#425c42]/30 border border-[#4ade80]/30" />
          </div>
          <div className="h-0.5 w-full bg-[#4ade80]/70" />
        </div>
      );

    case 'noir':
      return (
        <div
          className={`relative overflow-hidden bg-[radial-gradient(circle,#694144,#141318_70%)] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="w-8 h-8 rounded-full border border-white/30 bg-black/50 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-[#e11d48]/70" />
          </div>
          <div className="mt-1.5 w-3/4 h-1.5 rounded bg-white/80" />
          <div className="mt-0.5 w-1/2 h-1 rounded bg-white/40" />
        </div>
      );

    case 'paper':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-[#e2cba4] to-[#a18460] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="w-12 h-8 rounded-sm bg-[#f5e7ce] shadow-sm border border-[#7c6244]/30 rotate-[-3deg] p-1 flex flex-col gap-1">
            <div className="h-1.5 w-3/4 bg-[#31251a]/70 rounded-sm" />
            <div className="h-1 w-full bg-[#31251a]/30 rounded-sm" />
          </div>
        </div>
      );

    case 'clean':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-[#e9eee9] to-[#b5cab8] flex flex-col justify-between p-2 ${className}`}
        >
          <div className="w-6 h-1.5 rounded bg-[#1b3022]" />
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-6 rounded bg-white/80 border border-[#1b3022]/15" />
            <div className="h-6 rounded bg-white/80 border border-[#1b3022]/15" />
          </div>
          <div className="h-1 w-1/2 rounded bg-[#1b3022]/40" />
        </div>
      );

    case 'chalk':
      return (
        <div
          className={`relative overflow-hidden bg-[#1e2d22] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="border border-dashed border-white/50 rounded px-2 py-1 text-[9px] text-white/90 font-serif">
            E = mc²
          </div>
          <div className="mt-1.5 w-10 h-0.5 bg-white/60 rounded" />
        </div>
      );

    case 'data':
      return (
        <div
          className={`relative overflow-hidden bg-gradient-to-b from-[#17212e] to-[#0d131b] flex items-end justify-center gap-1.5 p-2.5 ${className}`}
        >
          <div className="w-2.5 h-4 rounded-t bg-[#38bdf8]/50" />
          <div className="w-2.5 h-8 rounded-t bg-[#38bdf8]/80" />
          <div className="w-2.5 h-6 rounded-t bg-[#38bdf8]/60" />
          <div className="w-2.5 h-10 rounded-t bg-[#22d3ee]" />
        </div>
      );

    case 'shadow':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-b from-[#9c795b] to-[#3a2a1e] flex items-end justify-center p-2 ${className}`}
        >
          <div className="w-7 h-7 rounded-full bg-[#120d0a] -mb-1" />
          <div className="w-10 h-6 rounded-t-full bg-[#120d0a] -ml-3" />
        </div>
      );

    case 'motion':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-br from-[#514094] to-[#171b3e] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="px-2 py-0.5 rounded bg-white/15 border border-white/25 text-[9px] font-bold text-white tracking-wide">
            KINETIC
          </div>
          <div className="mt-1.5 flex gap-1">
            <span className="w-5 h-1 rounded bg-[#a78bfa]" />
            <span className="w-3 h-1 rounded bg-white/40" />
          </div>
        </div>
      );

    case 'deep':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-b from-[#1e3d42] to-[#0c1a1c] flex items-center justify-center p-2 ${className}`}
        >
          <div className="w-12 h-9 rounded border border-[#5eead4]/30 bg-[#134e4a]/40 flex items-center justify-center">
            <div className="w-7 h-5 rounded border border-[#5eead4]/60 bg-[#2dd4bf]/20" />
          </div>
        </div>
      );

    case 'inside':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-[#0a1922] flex items-center justify-center p-2 ${className}`}
        >
          <div className="w-10 h-10 rounded-full border-2 border-dashed border-[#38bdf8]/60 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-[#38bdf8]/40 border border-[#7dd3fc]" />
          </div>
        </div>
      );

    case 'tall':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-b from-[#8c6849] to-[#2e2016] flex flex-col items-center justify-end p-2 ${className}`}
        >
          <div className="w-8 h-10 rounded-t-lg bg-[#d6a97a]/30 border border-[#f5d0a9]/40" />
        </div>
      );

    case 'pop':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-br from-[#9d4471] to-[#3b152a] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="flex gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#f472b6]" />
            <span className="w-5 h-5 rounded-md bg-[#fbbf24]" />
          </div>
          <div className="mt-1.5 w-10 h-1.5 rounded-full bg-white/80" />
        </div>
      );

    case 'software':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-[#161e29] flex flex-col justify-between p-2 ${className}`}
        >
          <div className="flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400/80" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="h-7 rounded border border-white/15 bg-white/5 p-1 flex gap-1">
            <div className="w-3 bg-white/15 rounded-sm" />
            <div className="flex-1 bg-sky-400/20 rounded-sm" />
          </div>
        </div>
      );

    case 'warm':
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-br from-[#9c8061] to-[#4a3b2c] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="w-11 h-7 rounded border border-[#f5e6d3]/30 bg-[#f5e6d3]/10" />
          <div className="mt-1.5 w-8 h-1 rounded-full bg-[#f5e6d3]/70" />
        </div>
      );

    default:
      return (
        <div
          className={`shrink-0 relative overflow-hidden bg-gradient-to-br from-[#1f2433] to-[#11141d] flex flex-col items-center justify-center p-2 ${className}`}
        >
          <div className="w-10 h-6 rounded border border-white/20 bg-white/10 mb-1.5" />
          <div className="w-12 h-1.5 rounded bg-white/50" />
          <div className="w-8 h-1 rounded bg-white/25 mt-1" />
        </div>
      );
  }
};
