// Captions module for Hindi Devanagari subtitles with keyword highlights
import { ctx, W, C, clamp, lerp, seg, eob, rr } from './lib.js';
import { T } from './timing.js';

// Keywords to highlight in yellow
const HIGHLIGHT_WORDS = [
  'दो-दो हजार', 'रुपए', 'रील्स एडिट', 'गूगल', 'एंटीग्रेविटी', 'फ्री',
  'स्टेप वन', 'वायरल रील्स स्टूडियो', 'तीन फोल्डर्स', 'रॉ फुटेज', 'स्टाइल रेफरेंस', 'एक्सपोर्ट', 'वर्कस्पेस',
  'स्टेप टू', 'चार फ्री', 'ओपन सोर्स', 'हाइपर फ्रेम्स', 'मोशन ग्राफिक्स', 'एफएफ एम्पेग', 'विस्पर', 'कैप्शंस', 'एचटीटीएस', 'वॉइस ओवर',
  'मैन्युअली', 'सेटअप वीडियो इंजन', 'एजेंट खुद', 'इंस्टॉल', 'स्टेप थ्री', 'स्टाइल क्लोनिंग',
  'रेफरेंस', 'टाइपोग्राफी', 'ट्रांजिशंस', 'पेसिंग', 'मास्टर स्टाइल शीट', 'अप्लाई',
  'स्टेप फोर', 'रॉ ऑडियो', 'प्रॉम्प्ट', 'प्रीव्यू', 'थोड़ा बोल्ड', 'फुल एचडी',
  'मास्टर किट', 'कमेंट', 'ग्रेविटी', 'सीधा डीएम', 'फॉलो करो', 'एआई टूल्स'
];

export function drawCaption(t) {
  const cap = T.captions.find((c) => t >= c.start && t < c.end);
  if (!cap) return;

  const lt = t - cap.start;
  const pop = lt < 0.22 ? lerp(0.88, 1, eob(seg(lt, 0, 0.22))) : 1;

  ctx.save();
  ctx.translate(W / 2, 1580);
  ctx.scale(pop, pop);

  // Split words and check highlights
  const words = cap.text.split(' ');
  const chunks = [];
  words.forEach((w) => {
    const isHi = HIGHLIGHT_WORDS.some((hw) => hw.includes(w) || w.includes(hw));
    chunks.push({ text: w, hi: isHi });
  });

  const fontSize = 48;
  ctx.font = `800 ${fontSize}px "Kohinoor Devanagari", "Devanagari MT", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Measure full line width
  const spaceW = ctx.measureText(' ').width;
  let totalW = 0;
  chunks.forEach((ch, idx) => {
    ch.w = ctx.measureText(ch.text).width;
    totalW += ch.w + (idx < chunks.length - 1 ? spaceW : 0);
  });

  // Card backdrop
  const padX = 36, padY = 22;
  const cardW = Math.min(W - 80, totalW + padX * 2);
  const cardH = 82;

  // Background glow and rounded pill
  rr(-cardW / 2, -cardH / 2, cardW, cardH, 24);
  ctx.fillStyle = 'rgba(10, 14, 23, 0.92)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 24;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Draw words with highlights
  let curX = -totalW / 2;
  // If text is wider than max card width, scale down slightly
  if (totalW > W - 140) {
    const s = (W - 140) / totalW;
    ctx.scale(s, s);
  }

  chunks.forEach((ch, idx) => {
    if (ch.hi) {
      ctx.fillStyle = '#FDE047'; // Luminous Yellow
      ctx.shadowColor = 'rgba(253, 224, 71, 0.4)';
      ctx.shadowBlur = 12;
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowBlur = 0;
    }
    ctx.fillText(ch.text, curX, 2);
    curX += ch.w + spaceW;
  });

  ctx.restore();
}
