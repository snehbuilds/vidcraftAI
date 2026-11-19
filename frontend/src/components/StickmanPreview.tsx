import React from 'react';

interface StickmanPreviewProps {
  t: number;
  speaking?: boolean;
}

export const StickmanPreview: React.FC<StickmanPreviewProps> = ({ t, speaking = false }) => {
  const walkPhase = Math.sin(t * 8);
  const armPhase = Math.cos(t * 8);
  const headBob = Math.abs(Math.sin(t * 8)) * 4;
  const mouthOpen = speaking && Math.sin(t * 20) > 0;

  return (
    <svg viewBox="0 0 100 160" width="100%" height="100%" style={{ maxHeight: '220px', overflow: 'visible' }}>
      {/* Head */}
      <circle cx="50" cy={28 - headBob} r="16" fill="none" stroke="#FF6B35" strokeWidth="4.5" />
      {/* Eyes */}
      <circle cx="45" cy={26 - headBob} r="2.2" fill="#FF6B35" />
      <circle cx="55" cy={26 - headBob} r="2.2" fill="#FF6B35" />
      {/* Smile / Speaking Mouth */}
      {mouthOpen ? (
        <ellipse cx="50" cy={34 - headBob} rx="4" ry="3" fill="#FF6B35" />
      ) : (
        <path d={`M 44 ${33 - headBob} Q 50 ${38 - headBob} 56 ${33 - headBob}`} fill="none" stroke="#FF6B35" strokeWidth="2.5" strokeLinecap="round" />
      )}
      {/* Spine */}
      <line x1="50" y1={44 - headBob} x2="50" y2={95 - headBob} stroke="#FF6B35" strokeWidth="4.5" strokeLinecap="round" />
      {/* Left Arm */}
      <line x1="50" y1={55 - headBob} x2={32 + armPhase * 10} y2={75 - armPhase * 8} stroke="#FF6B35" strokeWidth="4" strokeLinecap="round" />
      {/* Right Arm */}
      <line x1="50" y1={55 - headBob} x2={68 - armPhase * 12} y2={72 + armPhase * 6} stroke="#FF6B35" strokeWidth="4" strokeLinecap="round" />
      {/* Left Leg */}
      <line x1="50" y1={95 - headBob} x2={40 + walkPhase * 14} y2="135" stroke="#FF6B35" strokeWidth="4.5" strokeLinecap="round" />
      {/* Right Leg */}
      <line x1="50" y1={95 - headBob} x2={60 - walkPhase * 14} y2="135" stroke="#FF6B35" strokeWidth="4.5" strokeLinecap="round" />
      {/* Ground Line */}
      <line x1="10" y1="138" x2="90" y2="138" stroke="#4a5568" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};
