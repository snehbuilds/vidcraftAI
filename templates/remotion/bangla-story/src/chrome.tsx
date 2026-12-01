import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Sequence, delayRender, continueRender, interpolate, spring, staticFile, useCurrentFrame, Img } from 'remotion';
import { C, FPS, SPRING, T, clamp } from './theme';
import { CAPS, SCENE_TAGS, Cap } from './data';
import { PAGE_NAME, SERIES_TRACKER } from './brand';

const FONTS: [string, string, string][] = [
  ['Hind', '600', 'hind-siliguri-bengali-600-normal.woff2'],
  ['Hind', '700', 'hind-siliguri-bengali-700-normal.woff2'],
  ['NSB', '800', 'noto-serif-bengali-bengali-800-normal.woff2'],
];

export const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all(FONTS.map(([f, w, u]) => new FontFace(f, `url(${staticFile('fonts/' + u)})`, { weight: w }).load().then((ff) => document.fonts.add(ff))))
      .then(() => continueRender(h))
      .catch(() => continueRender(h));
  }, [h]);
};

// 540x960 design space scaled to 1080x1920, with slow push-in, fade-in, AI background, grain + vignette
export const Stage: React.FC<{
  dur: number;
  push?: number;
  children?: React.ReactNode;
  bg?: string;
  aiBg?: string; // Path inside public/ or full URL
}> = ({ dur, push = 0.05, children, bg, aiBg }) => {
  const f = useCurrentFrame();
  const sc = 1 + push * (f / dur);
  const op = interpolate(f, [0, 4], [0.55, 1], clamp);

  return (
    <AbsoluteFill style={{ background: bg ?? C.beige, opacity: op }}>
      {/* 1. Optional AI Generated Background Scenery with Slow Ken-Burns Push */}
      {aiBg && (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${sc * 1.02})`, transformOrigin: '50% 50%' }}>
          <Img
            src={aiBg.startsWith('http') ? aiBg : staticFile(aiBg)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {/* Ambient Lighting & Legibility Gradient */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to bottom, rgba(15,12,18,0.3) 0%, rgba(15,12,18,0.1) 40%, rgba(15,12,18,0.72) 100%)',
            }}
          />
        </div>
      )}

      {/* 2. Vector Stage: Rigged Figures, Props & Speech Bubbles */}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${sc})`, transformOrigin: '50% 58%' }}>
        <div style={{ width: 540, height: 960, transform: 'scale(2)', transformOrigin: '0 0', position: 'relative', overflow: 'hidden' }}>
          <svg width={540} height={960} viewBox="0 0 540 960" style={{ position: 'absolute', left: 0, top: 0 }}>
            {children}
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const parse = (t: string) =>
  t.split('\n').map((line, i) => (
    <div key={i}>
      {line.split(/(\{[^}]+\})/).map((p, j) =>
        p.startsWith('{') ? <b key={j} style={{ color: C.red }}>{p.slice(1, -1)}</b> : <span key={j}>{p}</span>
      )}
    </div>
  ));

const Caption: React.FC<{ cap: Cap; len: number }> = ({ cap, len }) => {
  const f = useCurrentFrame();
  const sp = spring({ frame: f, fps: FPS, config: SPRING });
  const out = interpolate(f, [len - 5, len], [1, 0], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 172, display: 'flex', justifyContent: 'center', opacity: Math.min(1, sp) * out, transform: `translateY(${(1 - sp) * 14}px) scale(${0.92 + 0.08 * sp})` }}>
      <div style={{ padding: '12px 26px', borderRadius: 22, background: C.card, boxShadow: '0 6px 18px rgba(0,0,0,0.35)', fontFamily: 'Hind', fontWeight: 700, fontSize: 27, lineHeight: 1.38, color: C.ink, textAlign: 'center', whiteSpace: 'nowrap' }}>
        {cap.who && <div style={{ fontSize: 14, fontWeight: 600, color: '#8a7a68', marginBottom: 2 }}>● {cap.who}</div>}
        {parse(cap.t)}
      </div>
    </div>
  );
};

export interface OverlayProps {
  pageName?: string;
  seriesTracker?: string;
}

export const Overlay: React.FC<OverlayProps> = ({ pageName, seriesTracker }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const tag = SCENE_TAGS.find((x) => t >= x.s + 0.15 && t < x.e);
  const ts = tag ? tag.s : 0;
  const tsp = spring({ frame: f - T(ts + 0.2), fps: FPS, config: SPRING });

  const activePageName = (pageName !== undefined ? pageName : PAGE_NAME).trim();
  const activeSeriesTracker = (seriesTracker !== undefined ? seriesTracker : SERIES_TRACKER).trim();

  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', inset: 0 }}>
        <div style={{ width: 540, height: 960, transform: 'scale(2)', transformOrigin: '0 0', position: 'relative' }}>
          {/* Top Brand Pill (Optional user page name) */}
          {activePageName !== '' && (
            <div style={{
              position: 'absolute',
              left: '50%',
              top: 24,
              transform: 'translateX(-50%)',
              padding: '6px 28px',
              borderRadius: 24,
              background: 'rgba(245, 238, 226, 0.92)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
              fontFamily: 'NSB',
              fontWeight: 800,
              fontSize: 16,
              letterSpacing: '1px',
              color: C.ink,
              whiteSpace: 'nowrap'
            }}>
              — {activePageName} —
            </div>
          )}

          {/* Top Scene Tag Chip */}
          {tag && (
            <div style={{
              position: 'absolute',
              left: '50%',
              top: 68,
              transform: `translateX(-50%) scale(${0.85 + 0.15 * Math.min(1, tsp)})`,
              opacity: Math.min(1, tsp),
              padding: '7px 24px 8px',
              borderRadius: 30,
              background: '#F6EFE8',
              border: `3px solid ${C.red}`,
              boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
              fontFamily: 'Hind',
              fontWeight: 700,
              fontSize: 26,
              lineHeight: 1.25,
              color: C.ink,
              whiteSpace: 'nowrap'
            }}>
              <i style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: C.red, marginRight: 10, verticalAlign: 'middle' }} />
              {tag.tag}
            </div>
          )}

          {/* Captions */}
          {CAPS.map((c, i) => {
            const len = T(c.e + 0.18) - T(c.s);
            return (
              <Sequence key={i} from={T(c.s)} durationInFrames={len}>
                <Caption cap={c} len={len} />
              </Sequence>
            );
          })}

          {/* Bottom Series Tracker (Optional user challenge/series pill) */}
          {activeSeriesTracker !== '' && (
            <div style={{
              position: 'absolute',
              left: '50%',
              bottom: 28,
              transform: 'translateX(-50%)',
              padding: '6px 24px',
              borderRadius: 18,
              background: 'rgba(20, 16, 22, 0.88)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              fontFamily: 'Hind',
              fontWeight: 700,
              fontSize: 14,
              color: '#FFEAA7',
              letterSpacing: '0.5px',
              whiteSpace: 'nowrap'
            }}>
              {SERIES_TRACKER}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Vignette & Film Grain */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(15,10,5,0.3) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none', backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${(f % 3) + 1}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")` }} />
    </AbsoluteFill>
  );
};
