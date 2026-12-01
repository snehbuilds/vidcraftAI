// Main canvas renderer: camera moves, cuts, and window.OP lifecycle
import { W, H, setCtx, ctx, clamp, eo, eio } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { drawCaption } from './core/captions.js';
import { buildShots } from './shots.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = '0px';

  // Find active shot
  const S = OP._shots;
  let i = S.length - 1;
  while (i > 0 && S[i].at > t) i--;

  const sh = S[i];
  const end = i < S.length - 1 ? S[i + 1].at : T.dur;
  const d = end - sh.at;
  const lt = t - sh.at;

  // Dynamic Camera: punch-in on cut + continuous subtle push
  const punch = 1 + 0.08 * (1 - eo(clamp(lt / 0.35)));
  const drift = 1 + 0.04 * eio(clamp(lt / d));
  const cx = W / 2, cy = H / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(punch * drift, punch * drift);
  ctx.translate(-cx, -cy);

  // Render shot visual
  sh.draw(lt, d, t);

  ctx.restore();
  ctx.globalAlpha = 1;

  // Cut flash (subtle 0.12s white bloom)
  if (i > 0 && lt < 0.12) {
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.35 * (1 - lt / 0.12);
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  // Fade from black at beginning and to black at end
  const fade = Math.min(clamp(t / 0.25), clamp((T.dur - t) / 0.35));
  if (fade < 1) {
    ctx.fillStyle = '#000000';
    ctx.globalAlpha = 1 - fade;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  // Draw synced captions
  drawCaption(t);
}

(async () => {
  try {
    try {
      await document.fonts.load('900 100px Inter');
      await document.fonts.load('700 48px "Noto Sans Bengali"');
    } catch (e) {
      console.warn('Font load warning:', e);
    }

    await loadTiming();
    const { shots, cues } = buildShots();
    shots.sort((a, b) => a.at - b.at);

    OP._shots = shots;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => {
      draw(t);
      return cv.toDataURL('image/jpeg', q);
    };
    OP.shots = () =>
      shots.map((s, i) => ({
        id: s.id,
        at: +s.at.toFixed(3),
        end: +(i < shots.length - 1 ? shots[i + 1].at : T.dur).toFixed(3),
        note: s.note || '',
      }));
    OP.captions = () => T.captions.map((c) => ({ s: c.start, e: c.end, text: c.text }));
    OP.cues = () => cues;
    OP.ready = true;

    // Preview mode for browser viewing
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) {
        draw(+q.get('t'));
      } else {
        const audio = new Audio('data/mix.wav');
        let t0 = null;
        const btn = document.getElementById('play');
        if (btn) {
          btn.hidden = false;
          btn.onclick = () => {
            btn.hidden = true;
            t0 = performance.now();
            audio.currentTime = 0;
            audio.play().catch(() => {});
          };
        }
        const loop = (now) => {
          const curT = t0 == null ? 0 : (now - t0) / 1000;
          draw(t0 == null ? 0 : curT);
          if (t0 != null && curT > T.dur) {
            t0 = null;
            if (btn) btn.hidden = false;
          }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
    }
  } catch (err) {
    console.error('Boot error:', err);
    OP.bootError = err.message;
  }
})();
