import React from 'react';
import { spring, useCurrentFrame } from 'remotion';
import { C, FPS, SPRING } from './theme';

const O = C.outline;

export type PersonP = {
  x: number; y: number; s?: number; flip?: boolean; pose?: 'sit' | 'stand';
  skin: string; ear: string; shirt: string; pants: string; hair: string;
  long?: boolean; lungi?: string; glasses?: boolean; mustache?: string;
  saree?: string; pallu?: string; bindi?: boolean; earrings?: boolean;
  hairStyle?: 'short' | 'bun' | 'long_braid' | 'ponytail';
  mouth?: boolean; smile?: boolean; sad?: boolean; blink?: boolean; tear?: boolean;
  hand?: [number, number]; elbow?: [number, number]; arm?: 'rest' | 'raise' | 'hold';
};

export const Person: React.FC<PersonP> = (p) => {
  const {
    x, y, s = 1, flip, pose = 'sit', skin, ear, shirt, pants, hair, long,
    lungi, glasses, mustache, saree, pallu, bindi, earrings, hairStyle = 'short',
    mouth, smile, sad, blink, tear, arm = 'rest'
  } = p;
  const sit = pose === 'sit';
  const hand = p.hand ?? (sit ? [128, -126] : arm === 'raise' ? [120, -150] : [18, -30]);
  const elbow = p.elbow ?? (sit ? [62, -96] : arm === 'raise' ? [64, -112] : [10, -90]);
  const armPts = `0,-160 ${elbow[0]},${elbow[1]} ${hand[0]},${hand[1]}`;
  const torsoH = long && !sit ? 300 : 200;

  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      {/* Lower Body: Legs / Saree / Lungi / Pants */}
      {sit ? (
        <>
          {saree ? (
            <path d="M-45 -30 C-30 40 40 100 135 180 L160 180 C180 120 160 30 145 -30 Z" fill={saree} stroke={O} strokeWidth={4} />
          ) : (
            <>
              <rect x={-45} y={-30} width={190} height={60} rx={28} fill={pants} stroke={O} strokeWidth={4} />
              <rect x={98} y={-8} width={54} height={190} rx={26} fill={pants} stroke={O} strokeWidth={4} />
              <ellipse cx={132} cy={184} rx={48} ry={17} fill="#1f1a17" stroke={O} strokeWidth={3} />
            </>
          )}
        </>
      ) : (
        <>
          {saree ? (
            <>
              {/* Saree drape for standing female */}
              <rect x={-46} y={-30} width={100} height={240} rx={20} fill={saree} stroke={O} strokeWidth={4} />
              {pallu && <path d="M-46 30 Q10 110 54 180 L54 210 Q-10 160 -46 110 Z" fill={pallu} opacity={0.9} />}
              <ellipse cx={4} cy={214} rx={36} ry={12} fill="#7A4B3A" stroke={O} strokeWidth={3} />
            </>
          ) : lungi ? (
            <>
              <rect x={-46} y={-30} width={104} height={238} rx={22} fill={lungi} stroke={O} strokeWidth={4} />
              <path d="M-46 60 H58 M-46 130 H58 M-10 -30 V208 M24 -30 V208" stroke="#00000030" strokeWidth={3} />
              <ellipse cx={14} cy={214} rx={44} ry={13} fill="#6b4a32" stroke={O} strokeWidth={3} />
            </>
          ) : (
            <>
              <rect x={-34} y={0} width={44} height={205} rx={20} fill={pants} stroke={O} strokeWidth={4} opacity={0.92} />
              <rect x={-10} y={0} width={46} height={205} rx={20} fill={pants} stroke={O} strokeWidth={4} />
              <ellipse cx={14} cy={208} rx={46} ry={15} fill="#1f1a17" stroke={O} strokeWidth={3} />
            </>
          )}
        </>
      )}

      {/* Torso / Kurta / Blouse */}
      <rect x={-45} y={-195} width={92} height={torsoH} rx={38} fill={saree || shirt} stroke={O} strokeWidth={4} />
      {pallu && <path d="M-44 -180 Q10 -110 46 -30" stroke={pallu} strokeWidth={24} fill="none" opacity={0.9} strokeLinecap="round" />}

      {/* Neck */}
      <rect x={-14} y={-228} width={30} height={40} rx={10} fill={skin} stroke={O} strokeWidth={4} />

      {/* Head */}
      <circle cx={6} cy={-272} r={62} fill={skin} stroke={O} strokeWidth={4} />
      <ellipse cx={-16} cy={-262} rx={13} ry={19} fill={ear} stroke={O} strokeWidth={3} />
      {earrings && <circle cx={-16} cy={-248} r={6} fill="#E5A93C" stroke={O} strokeWidth={2} />}

      {/* Hair & Bun */}
      {hairStyle === 'bun' ? (
        <>
          <circle cx={-52} cy={-270} r={28} fill={hair} stroke={O} strokeWidth={3} />
          <path d="M-58 -282 Q-46 -348 14 -342 Q70 -336 72 -282 Q38 -312 -12 -304 Z" fill={hair} stroke={O} strokeWidth={3} />
        </>
      ) : hairStyle === 'long_braid' ? (
        <>
          <path d="M-48 -250 Q-55 -150 -35 -70" stroke={hair} strokeWidth={26} fill="none" strokeLinecap="round" />
          <path d="M-58 -282 Q-46 -346 14 -340 Q68 -334 70 -284 Q40 -308 -12 -300 Z" fill={hair} stroke={O} strokeWidth={3} />
        </>
      ) : (
        <path d="M-58 -282 Q-46 -346 14 -340 Q68 -334 70 -284 Q40 -308 -12 -300 Z" fill={hair} stroke={O} strokeWidth={3} />
      )}

      {/* Bindi */}
      {bindi && <circle cx={36} cy={-292} r={5} fill={C.red} />}

      {/* Eyes */}
      {blink ? (
        <path d="M24 -278 Q36 -272 48 -278" stroke={O} strokeWidth={4} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx={36} cy={-278} r={13} fill="#fff" stroke={O} strokeWidth={3} />
          <circle cx={40} cy={-278} r={6} fill={O} />
        </>
      )}

      {/* Tear */}
      {tear && (
        <path d="M38 -262 Q42 -250 38 -244 Q34 -250 38 -262 Z" fill="#60A5FA" />
      )}

      {/* Eyebrows */}
      {sad ? (
        <path d="M24 -296 L50 -306" stroke={O} strokeWidth={4} strokeLinecap="round" />
      ) : (
        <path d="M26 -300 Q38 -308 50 -300" stroke={O} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}

      {/* Glasses */}
      {glasses && (
        <>
          <circle cx={38} cy={-278} r={21} fill="#ffffff22" stroke={O} strokeWidth={3} />
          <path d="M17 -280 L-8 -286" stroke={O} strokeWidth={3} />
        </>
      )}

      {/* Mustache */}
      {mustache && <path d="M48 -256 Q62 -266 76 -256 Q62 -250 48 -256 Z" fill={mustache} stroke={O} strokeWidth={2} />}

      {/* Mouth */}
      {mouth ? (
        <ellipse cx={60} cy={-240} rx={8} ry={11} fill="#3b1a14" />
      ) : smile ? (
        <path d="M44 -242 Q58 -226 72 -244" stroke={O} strokeWidth={4} fill="none" strokeLinecap="round" />
      ) : sad ? (
        <path d="M48 -236 Q58 -246 68 -236" stroke={O} strokeWidth={4} fill="none" strokeLinecap="round" />
      ) : (
        <path d="M48 -242 Q58 -237 66 -243" stroke={O} strokeWidth={4} fill="none" strokeLinecap="round" />
      )}

      {/* Arms */}
      <polyline points={armPts} fill="none" stroke={O} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={armPts} fill="none" stroke={shirt} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hand[0]} cy={hand[1]} r={23} fill={skin} stroke={O} strokeWidth={4} />
    </g>
  );
};

// Open Laptop Prop
export const Laptop: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <polygon points="0,0 80,0 68,14 -12,14" fill="#94A3B8" stroke={O} strokeWidth={2.5} />
    <polygon points="68,14 68,-60 -2,-60 -12,14" fill="#1E293B" stroke={O} strokeWidth={2.5} />
    <polygon points="64,10 64,-56 2,-56 -8,10" fill="#38BDF8" opacity={0.85} />
  </g>
);

// High-Impact Bengali Speech Bubble (Video 2 & 5 Style)
export const DialogueBubble: React.FC<{
  x: number; y: number; text: string; delay?: number; tail?: 'bottom-left' | 'bottom-right'; w?: number;
}> = ({ x, y, text, delay = 0, tail = 'bottom-left', w = 260 }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });

  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-w / 2} y={-64} width={w} height={64} rx={22} fill="#FFFFFF" stroke={O} strokeWidth={3} />
      {tail === 'bottom-left' ? (
        <polygon points="-24,0 -40,24 -8,0" fill="#FFFFFF" stroke={O} strokeWidth={3} />
      ) : (
        <polygon points="8,0 40,24 24,0" fill="#FFFFFF" stroke={O} strokeWidth={3} />
      )}
      <rect x={-w / 2 + 5} y={-8} width={w - 10} height={10} fill="#FFFFFF" />
      <text x={0} y={-24} textAnchor="middle" fontFamily="Hind" fontWeight={700} fontSize={22} fill="#1E293B">
        {text}
      </text>
    </g>
  );
};

// Smartphone Notification Card (Video 2 Salary / Missed Calls)
export const PhoneNotification: React.FC<{
  x: number; y: number; title: string; subtitle: string; icon?: string; delay?: number;
}> = ({ x, y, title, subtitle, icon = '📱', delay = 0 }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });

  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-160} y={-45} width={320} height={90} rx={22} fill="#1E293B" stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
      <circle cx={-118} cy={0} r={22} fill="#334155" />
      <text x={-118} y={7} textAnchor="middle" fontSize={20}>{icon}</text>
      <text x={-82} y={-10} fontFamily="Hind" fontWeight={700} fontSize={20} fill="#F8FAFC">{title}</text>
      <text x={-82} y={18} fontFamily="Hind" fontWeight={600} fontSize={16} fill="#94A3B8">{subtitle}</text>
    </g>
  );
};

// College Fee Receipt Card (Video 2 exact replica)
export const FeeReceipt: React.FC<{
  x: number; y: number; student: string; amount: string; delay?: number;
}> = ({ x, y, student, amount, delay = 0 }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });

  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-150} y={-100} width={300} height={200} rx={16} fill="#FAF6EE" stroke="#2B1D14" strokeWidth={3} />
      <rect x={-140} y={-88} width={280} height={32} rx={8} fill="#2B1D14" />
      <text x={0} y={-66} textAnchor="middle" fontFamily="Hind" fontWeight={700} fontSize={18} fill="#FAF6EE">
        কলেজ ফি রশিদ
      </text>
      <text x={-120} y={-15} fontFamily="Hind" fontWeight={600} fontSize={16} fill="#64748B">ছাত্রী:</text>
      <text x={20} y={-15} fontFamily="Hind" fontWeight={700} fontSize={17} fill="#1E293B">{student}</text>
      <text x={-120} y={25} fontFamily="Hind" fontWeight={600} fontSize={16} fill="#64748B">টাকা:</text>
      <text x={20} y={25} fontFamily="Hind" fontWeight={700} fontSize={18} fill="#C8451E">{amount}</text>
      <line x1={-130} y1={52} x2={130} y2={52} stroke="#CBD5E1" strokeWidth={2} strokeDasharray="6,4" />
      <text x={0} y={78} textAnchor="middle" fontFamily="Hind" fontWeight={700} fontSize={15} fill="#2A7B72">
        পরিশোধ করেছেন: রানা মণ্ডল (দাদা)
      </text>
    </g>
  );
};

// Book Cover Card (Franz Kafka - The Metamorphosis)
export const BookCoverCard: React.FC<{
  x: number; y: number; title: string; author: string; delay?: number;
}> = ({ x, y, title, author, delay = 0 }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });

  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-130} y={-190} width={260} height={380} rx={14} fill="#2A161B" stroke="#E5A93C" strokeWidth={3} />
      <rect x={-118} y={-178} width={236} height={356} rx={10} fill="none" stroke="#E5A93C" strokeWidth={1.5} opacity={0.6} />
      <circle cx={0} cy={-100} r={28} fill="none" stroke="#E5A93C" strokeWidth={2} />
      <text x={0} y={-93} textAnchor="middle" fontSize={22} fill="#E5A93C">📖</text>
      <text x={0} y={-30} textAnchor="middle" fontFamily="NSB" fontWeight={800} fontSize={17} fill="#E5A93C" letterSpacing="1px">
        {author.toUpperCase()}
      </text>
      <text x={0} y={30} textAnchor="middle" fontFamily="NSB" fontWeight={900} fontSize={26} fill="#FAF6EE">
        {title}
      </text>
      <line x1={-50} y1={65} x2={50} y2={65} stroke="#E5A93C" strokeWidth={2} />
      <text x={0} y={110} textAnchor="middle" fontFamily="Hind" fontWeight={600} fontSize={17} fill="#D1C2A5">
        যে ছেলেটি একা সংসার চালাত
      </text>
    </g>
  );
};

// Simple faceless infographic person
export const Mini: React.FC<{ x: number; y: number; s?: number; color: string; skin?: string; flip?: boolean; bob?: number }> = ({ x, y, s = 1, color, skin = '#9A6238', flip, bob = 0 }) => (
  <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`}>
    <rect x={-12} y={-12} width={10} height={50} rx={5} fill="#2A3550" />
    <rect x={2} y={-12} width={10} height={50} rx={5} fill="#2A3550" />
    <rect x={-17} y={-76} width={34} height={70} rx={17} fill={color} />
    <circle cx={0} cy={-96} r={17} fill={skin} />
    <path d="M-17 -100 Q-12 -118 4 -114 Q17 -112 17 -100 Q4 -108 -17 -100Z" fill="#17120f" />
    <circle cx={7} cy={-96} r={2.6} fill="#17120f" />
  </g>
);

export const Bubble: React.FC<{ x: number; y: number; text: string; delay?: number; w?: number; tail?: 'l' | 'r'; dark?: boolean }> = ({ x, y, text, delay = 0, w = 70, tail = 'l', dark }) => {
  const f = useCurrentFrame();
  const sc = spring({ frame: f - delay, fps: FPS, config: SPRING });
  const fill = dark ? '#2f2a27' : '#F6EFE8';
  const tx = dark ? '#F6EFE8' : C.ink;
  return (
    <g transform={`translate(${x},${y}) scale(${sc})`} opacity={Math.min(1, sc)}>
      <rect x={-w / 2} y={-26} width={w} height={42} rx={20} fill={fill} stroke={O} strokeWidth={2.5} />
      <path d={tail === 'l' ? 'M-14 14 L-24 30 L2 14Z' : 'M14 14 L24 30 L-2 14Z'} fill={fill} stroke={O} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={-w / 2 + 3} y={8} width={w - 6} height={9} fill={fill} />
      <text x={0} y={5} textAnchor="middle" fontFamily="Hind" fontWeight={700} fontSize={22} fill={tx}>{text}</text>
    </g>
  );
};
