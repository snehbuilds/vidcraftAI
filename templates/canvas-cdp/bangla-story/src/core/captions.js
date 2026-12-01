// Captions module for Dearlife style Bengali narrative subtitles
import { ctx, W, clamp, lerp, seg, eob, rr } from './lib.js';
import { T } from './timing.js';

const HIGHLIGHT_WORDS = [
  'কলকাতায়', 'তিন বছর', 'ছুটিতে', 'সুবীর', 'অফিসের টার্গেট', 'নতুন গাড়ির ছবি', 'মনটা ভার',
  'বাবার পুরনো', 'সেলাই করা চটি', 'নতুন জুতো', 'টাকা পাঠাই না', 'চশমাটা নামিয়ে', 'কলেজের ফি',
  'বৃষ্টিতে ভিজে', 'ব্যাংকে লাইন', 'নিজের পায়ে', 'দৌড়ানোর প্রয়োজন নেই', 'বন্ধুরা কত এগিয়ে',
  'কাঁধে হাত', 'অন্যের গাড়ির স্পিড', 'হাঁটার আনন্দ', 'সৎভাবে চেষ্টা', 'বড় প্রমোশন', 'নতুন জুতো কিনে'
];

export function drawCaption(t) {
  const cap = T.captions.find((c) => t >= c.start && t < c.end);
  if (!cap) return;

  const lt = t - cap.start;
  const pop = lt < 0.22 ? lerp(0.88, 1, eob(seg(lt, 0, 0.22))) : 1;

  ctx.save();
  ctx.translate(W / 2, 1600);
  ctx.scale(pop, pop);

  // Split words and check highlights
  const words = cap.text.split(' ');
  const chunks = [];
  words.forEach((w) => {
    const isHi = HIGHLIGHT_WORDS.some((hw) => hw.includes(w) || w.includes(hw));
    chunks.push({ text: w, hi: isHi });
  });

  const fontSize = 44;
  ctx.font = `700 ${fontSize}px "Noto Sans Bengali", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const spaceW = ctx.measureText(' ').width;
  let totalW = 0;
  chunks.forEach((ch, idx) => {
    ch.w = ctx.measureText(ch.text).width;
    totalW += ch.w + (idx < chunks.length - 1 ? spaceW : 0);
  });

  // Card backdrop (Dearlife cream style)
  const padX = 36, padY = 22;
  const cardW = Math.min(W - 80, totalW + padX * 2);
  const cardH = 80;

  rr(-cardW / 2, -cardH / 2, cardW, cardH, 22);
  ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
  ctx.shadowBlur = 18;
  ctx.fill();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#2A1A12';
  ctx.stroke();
  ctx.shadowBlur = 0;

  let curX = -totalW / 2;
  if (totalW > W - 140) {
    const s = (W - 140) / totalW;
    ctx.scale(s, s);
  }

  chunks.forEach((ch, idx) => {
    if (ch.hi) {
      ctx.fillStyle = '#C8451E'; // Dearlife signature warm red keyword highlight
    } else {
      ctx.fillStyle = '#2A1A12';
    }
    ctx.fillText(ch.text, curX, 2);
    curX += ch.w + spaceW;
  });

  ctx.restore();
}
