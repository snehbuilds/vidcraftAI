// Faceless tech explainer engine: canvas, palette, math and vector primitives.
export const W = 1080, H = 1920, FPS = 30;
export let ctx = null;
export function setCtx(c) { ctx = c; }

// Modern Dark Tech & Creator palette
export const C = {
  bg: '#0A0D14',
  bgCard: '#121824',
  bgCardBorder: 'rgba(255, 255, 255, 0.12)',
  bgCardGlass: 'rgba(18, 24, 38, 0.85)',
  
  // Accents
  green: '#10B981',       // Antigravity, free, success
  greenGlow: 'rgba(16, 185, 129, 0.35)',
  cyan: '#06B6D4',        // Tech, scanner, AI tools
  cyanGlow: 'rgba(6, 182, 212, 0.35)',
  blue: '#3B82F6',        // Folders, workspace
  purple: '#8B5CF6',      // Claude, AI models
  red: '#EF4444',         // Expenses, crosses, warning
  redGlow: 'rgba(239, 68, 68, 0.35)',
  yellow: '#FBBF24',      // Highlights, stars, steps
  gold: '#F59E0B',
  
  // Monochrome
  white: '#FFFFFF',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  ink: '#05070B',
};

// Math & Spring Helpers
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / ((b - a) || 1e-6));
export const eo = (t) => 1 - Math.pow(1 - t, 3);
export const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eob = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const TAU = Math.PI * 2;

// Drawing Primitives
export function rr(x, y, w, h, r = 16) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function circle(x, y, r, fill, stroke = null, lw = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function line(pts, color, w = 3, dashed = false) {
  ctx.save();
  if (dashed) ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// Background Tech Grid with Subtle Glow
export function drawBackground(t) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(-200, -200, W + 400, H + 400);

  // Subtle radial ambient glow
  const g1 = ctx.createRadialGradient(W / 2, 600, 100, W / 2, 600, 900);
  g1.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
  g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  // Subtle tech grid dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  const step = 60, ox = (t * 12) % step, oy = (t * 8) % step;
  for (let x = -step; x < W + step; x += step) {
    for (let y = -step; y < H + step; y += step) {
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, 2, 0, TAU);
      ctx.fill();
    }
  }
}

// Top Scene Tag (as in bhul-bill-video-builder: large chip with glowing dot & border)
export function drawTagChip(text, y = 170, color = C.green, glow = C.greenGlow) {
  ctx.save();
  ctx.font = '900 32px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const chipW = Math.max(340, tw + 90), chipH = 68;
  const chipX = (W - chipW) / 2;

  // Glow
  ctx.shadowColor = glow;
  ctx.shadowBlur = 24;

  // Background
  rr(chipX, y, chipW, chipH, 34);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Pulsing Dot
  const dotX = chipX + 36, dotY = y + chipH / 2;
  circle(dotX, dotY, 7, color);
  circle(dotX, dotY, 13, color + '44');

  // Text
  ctx.fillStyle = C.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, dotX + 22, dotY + 1);

  ctx.restore();
}

// Glassmorphic Card Container
export function drawCard(x, y, w, h, r = 24, glow = null) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 32;
  }
  rr(x, y, w, h, r);
  ctx.fillStyle = C.bgCardGlass;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.bgCardBorder;
  ctx.stroke();
  ctx.restore();
}

// Cross-out Red Stamp (for paid ₹2000)
export function drawRedCross(x, y, size, progress) {
  if (progress <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const sc = Math.min(1.4, progress * 1.5) * (1 + 0.15 * Math.sin(progress * Math.PI));
  ctx.scale(sc, sc);

  ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
  ctx.shadowBlur = 28;

  ctx.lineWidth = 18;
  ctx.strokeStyle = C.red;
  ctx.lineCap = 'round';

  const hs = size / 2;
  ctx.beginPath();
  ctx.moveTo(-hs, -hs);
  ctx.lineTo(hs, hs);
  ctx.moveTo(hs, -hs);
  ctx.lineTo(-hs, hs);
  ctx.stroke();

  ctx.restore();
}

// Checkmark with green spring pop
export function drawGreenCheck(x, y, size, progress) {
  if (progress <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const sc = eob(clamp(progress));
  ctx.scale(sc, sc);

  circle(0, 0, size / 2 + 8, C.green);
  circle(0, 0, size / 2 + 18, 'rgba(16, 185, 129, 0.35)');

  ctx.lineWidth = 8;
  ctx.strokeStyle = C.white;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.28, 0);
  ctx.lineTo(-size * 0.05, size * 0.25);
  ctx.lineTo(size * 0.32, -size * 0.22);
  ctx.stroke();

  ctx.restore();
}
