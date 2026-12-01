// Dynamic Narrative Shots for Story in Dearlife / Bengali visual style
import { W, H, C, ctx, clamp, lerp, seg, eo, eio, eob, rr, circle, line } from './core/lib.js';
import { T } from './core/timing.js';
import {
  drawWatermark, drawLivingRoom, drawNightWindow, drawSpeechBubble,
  drawFather, drawSon, drawStickman, drawWornChoti, drawPolaroidMemory,
  drawOffice, drawCityStreet, drawRainyBank, drawMorningSunrise, drawCafeChai
} from './core/figures.js';

// Preloaded AI Background Images Cache
const AI_BG_CACHE = new Map();

function detectEnvironment(text, idx) {
  const t = (text || '').toLowerCase();
  if (t.includes('অফিস') || t.includes('office') || t.includes('চাকরি') || t.includes('career') || t.includes('computer')) return 'office';
  if (t.includes('রাস্তা') || t.includes('street') || t.includes('গাড়ি') || t.includes('car') || t.includes('শহর')) return 'street';
  if (t.includes('বৃষ্টি') || t.includes('rain') || t.includes('ব্যাংক') || t.includes('bank') || t.includes('টাকা') || t.includes('money')) return 'rainy_bank';
  if (t.includes('সকাল') || t.includes('morning') || t.includes('সূর্য') || t.includes('নতুন') || t.includes('sun')) return 'morning';
  if (t.includes('চা') || t.includes('chai') || t.includes('দোকান') || t.includes('cafe')) return 'cafe_chai';
  if (t.includes('রাত') || t.includes('night') || t.includes('চাঁদ') || t.includes('moon')) return 'night_window';
  
  const defaults = ['living_room', 'office', 'night_window', 'street', 'rainy_bank', 'morning', 'cafe_chai'];
  return defaults[idx % defaults.length];
}

export function buildShots() {
  if (T.captions && T.captions.length > 0) {
    const shots = T.captions.map((cap, idx) => {
      const at = cap.start;
      const end = cap.end;
      const dur = Math.max(0.1, end - at);
      const cleanText = (cap.text || '').trim();
      const words = cleanText.split(/\s+/);
      const bubble1 = words.slice(0, 4).join(' ');
      const bubble2 = words.length > 4 ? words.slice(4, 8).join(' ') : null;

      const env = cap.environment || detectEnvironment(cleanText, idx);

      // Preload AI background if specified
      if (cap.ai_bg && !AI_BG_CACHE.has(cap.ai_bg)) {
        const img = new Image();
        img.src = cap.ai_bg;
        AI_BG_CACHE.set(cap.ai_bg, img);
      }

      return {
        id: `S${String(idx + 1).padStart(2, '0')}`,
        at: at,
        note: `Scene ${idx + 1} (${env}): ${bubble1}`,
        draw: (lt, d, t) => {
          // 1. Draw Background: Custom AI Scene OR Vector Environment
          let hasAiBg = false;
          if (cap.ai_bg && AI_BG_CACHE.has(cap.ai_bg)) {
            const aiImg = AI_BG_CACHE.get(cap.ai_bg);
            if (aiImg && aiImg.complete && aiImg.naturalWidth > 0) {
              hasAiBg = true;
              ctx.save();
              const zoom = 1 + 0.04 * (lt / Math.max(0.1, d));
              ctx.translate(W / 2, H / 2);
              ctx.scale(zoom, zoom);
              ctx.drawImage(aiImg, -W / 2, -H / 2, W, H);
              ctx.restore();

              // Ambient bottom gradient so character and subtitles contrast clearly
              const vig = ctx.createLinearGradient(0, H * 0.55, 0, H);
              vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
              vig.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
              ctx.fillStyle = vig;
              ctx.fillRect(0, H * 0.55, W, H * 0.45);
            }
          }

          if (!hasAiBg) {
            // Render Selected Vector Environment
            if (env === 'office') {
              drawOffice(t);
            } else if (env === 'street') {
              drawCityStreet(t);
            } else if (env === 'rainy_bank') {
              drawRainyBank(t);
            } else if (env === 'morning') {
              drawMorningSunrise(t);
            } else if (env === 'cafe_chai') {
              drawCafeChai(t);
            } else if (env === 'night_window') {
              drawLivingRoom(t);
              drawNightWindow(220, 320, 190, 190);
            } else {
              drawLivingRoom(t);
            }
          }

          drawWatermark(T.brand || 'VidCraft');

          const breathe = Math.sin(t * 3.5) * 5;
          const blink = Math.sin(t * 1.6 + idx) > 0.94;
          const mouthOpen = Math.sin(t * 14.0) > 0;

          const renderCharacter = (cx, cy, cs, copts) => {
            if (T.style === 'stick') {
              drawStickman(cx, cy, cs * 1.05, { ...copts, t });
            } else {
              drawSon(cx, cy, cs, copts);
            }
          };

          // 2. Scene Actor Layouts
          if (env === 'office') {
            renderCharacter(W / 2 - 40, 980 + breathe, 0.94, { mood: 'neutral', blink, mouthOpen });
            // Laptop on desk
            rr(W / 2 + 60, 1150, 120, 75, 8);
            ctx.fillStyle = '#475569';
            ctx.fill();
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 3;
            ctx.stroke();
          } else if (env === 'street') {
            renderCharacter(W / 2, 980 + breathe, 0.94, { mood: 'sad', blink, mouthOpen });
          } else if (env === 'rainy_bank') {
            renderCharacter(W / 2, 990 + breathe, 0.90, { mood: 'sad', blink, mouthOpen });
          } else if (env === 'morning') {
            drawFather(440, 950 + breathe, 0.96, { mood: 'happy', blink });
            renderCharacter(640, 970 + breathe, 0.92, { mood: 'happy', blink: !blink, mouthOpen });
          } else {
            // Living room / night window default
            renderCharacter(480, 960 + breathe, 0.92, { mood: 'neutral', blink, mouthOpen });
          }

          // 3. Dialogue Speech Bubble
          if (lt > 0.3) {
            const pop = eob(clamp((lt - 0.3) / 0.35));
            ctx.save();
            ctx.translate(560, 480);
            ctx.scale(pop, pop);
            drawSpeechBubble(0, 0, bubble1, bubble2, false);
            ctx.restore();
          }
        }
      };
    });

    return { shots, cues: [] };
  }

  return {
    shots: [
      {
        id: 'S01',
        at: 0.00,
        note: 'Default Scene',
        draw: (lt, d, t) => {
          drawLivingRoom(t);
          drawWatermark('VidCraft');
          drawSon(W / 2, 980 + Math.sin(t * 3.5) * 6, 0.95, { mood: 'neutral', blink: Math.sin(t * 1.5) > 0.95 });
        }
      }
    ],
    cues: []
  };
}
