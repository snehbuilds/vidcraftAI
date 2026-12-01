// Character, Props & Environment drawing primitives for the Dearlife Bengali narrative style
import { ctx, W, H, TAU, rr, circle, line } from './lib.js';

export const C = {
  bg: '#EAE1D1',
  bgBeige: '#E0D4C0',
  floor: '#D5C7AF',
  floorDark: '#C2B297',
  outline: '#2A1A12',
  skin: '#F0D5BE',
  skinShadow: '#DEBEA4',
  blush: 'rgba(235, 120, 110, 0.35)',
  fatherKurta: '#5B8C86',
  fatherKurtaShade: '#48726D',
  fatherHair: '#9E9E9E',
  sonShirt: '#D9583B',
  sonShirtShade: '#BA4328',
  sonHair: '#2A1A12',
  sonPants: '#2E3B4E',
  bubbleBg: '#FFFFFF',
  cardBg: '#FAF6EF',
  accentTeal: '#2A7B72',
  accentRed: '#C8451E',
  gold: '#E5A93C',
};

// Top Watermark (Dearlife Style)
export function drawWatermark(brand = 'Dearlife') {
  ctx.save();
  ctx.translate(W / 2, 90);
  
  // Heart/Play Pill
  circle(0, 0, 32, 'rgba(255, 255, 255, 0.85)', C.outline, 2.5);
  // Heart/play icon inside
  ctx.font = '24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💛', 0, 1);

  ctx.font = '900 36px Inter, sans-serif';
  ctx.fillStyle = 'rgba(74, 55, 45, 0.75)';
  ctx.fillText(brand, 0, 52);
  ctx.restore();
}

// Background Room Environment
export function drawLivingRoom(t) {
  // Wall
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle wall texture / vignette
  const grad = ctx.createRadialGradient(W / 2, 700, 200, W / 2, 700, 900);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Baseboard & Floor
  ctx.fillStyle = C.floor;
  ctx.fillRect(0, 1280, W, H - 1280);
  line([[0, 1280], [W, 1280]], C.outline, 4);

  // Floor line shadow
  ctx.fillStyle = C.floorDark;
  ctx.fillRect(0, 1284, W, 8);
}

// Office Environment
export function drawOffice(t) {
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, W, H);

  // Office window with city skyline
  rr(W / 2 - 280, 260, 560, 380, 16);
  ctx.fillStyle = '#94A3B8';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Building silhouettes
  ctx.fillStyle = '#64748B';
  ctx.fillRect(W / 2 - 240, 420, 100, 210);
  ctx.fillRect(W / 2 - 120, 360, 120, 270);
  ctx.fillRect(W / 2 + 20, 400, 90, 230);
  ctx.fillRect(W / 2 + 130, 380, 110, 250);

  // Blinds
  for (let b = 280; b < 630; b += 28) {
    line([[W / 2 - 275, b], [W / 2 + 275, b]], 'rgba(255, 255, 255, 0.7)', 3);
  }

  // Floor
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 1280, W, H - 1280);
  line([[0, 1280], [W, 1280]], C.outline, 4);
}

// City Street Environment
export function drawCityStreet(t) {
  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 1100);
  skyGrad.addColorStop(0, '#334155');
  skyGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Distant buildings
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(80, 520, 200, 600);
  ctx.fillRect(320, 440, 240, 680);
  ctx.fillRect(600, 500, 220, 620);
  ctx.fillRect(860, 460, 180, 660);

  // Windows in buildings
  ctx.fillStyle = '#FDE047';
  for (let wy = 560; wy < 1100; wy += 45) {
    for (let wx = 120; wx < 1000; wx += 75) {
      if ((wx + wy) % 3 === 0) ctx.fillRect(wx, wy, 18, 22);
    }
  }

  // Street / Road
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 1240, W, H - 1240);
  line([[0, 1240], [W, 1240]], '#475569', 5);

  // Road dashed markings
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 12;
  ctx.setLineDash([40, 35]);
  ctx.lineDashOffset = -(t * 180);
  line([[0, 1420], [W, 1420]], '#FACC15', 12);
  ctx.setLineDash([]);
}

// Rainy Bank / Memory Environment
export function drawRainyBank(t) {
  const rainGrad = ctx.createLinearGradient(0, 0, 0, H);
  rainGrad.addColorStop(0, '#1E293B');
  rainGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rainGrad;
  ctx.fillRect(0, 0, W, H);

  // Bank Building Pillars in background
  ctx.fillStyle = '#475569';
  for (let px = 140; px < W; px += 220) {
    ctx.fillRect(px, 340, 90, 780);
  }
  ctx.fillRect(80, 280, W - 160, 70); // Pillar header
  line([[80, 350], [W - 80, 350]], '#1E293B', 4);

  // Wet pavement
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 1260, W, H - 1260);
  line([[0, 1260], [W, 1260]], '#0F172A', 5);

  // Rain streaks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  for (let r = 0; r < 40; r++) {
    const rx = ((r * 67 + t * 500) % W);
    const ry = ((r * 113 + t * 950) % H);
    line([[rx, ry], [rx - 18, ry + 50]], 'rgba(255, 255, 255, 0.2)', 2.5);
  }
}

// Morning Sunrise Environment
export function drawMorningSunrise(t) {
  const sunGrad = ctx.createRadialGradient(W / 2, 400, 80, W / 2, 400, 900);
  sunGrad.addColorStop(0, '#FEF08A');
  sunGrad.addColorStop(0.4, '#FDE047');
  sunGrad.addColorStop(0.8, '#FFEDD5');
  sunGrad.addColorStop(1, '#FFF7ED');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, W, H);

  // Distant trees / horizon
  ctx.fillStyle = '#86EFAC';
  for (let tx = 60; tx < W; tx += 180) {
    ctx.beginPath();
    ctx.arc(tx, 1260, 90, Math.PI, 0);
    ctx.fill();
  }

  // Clean morning pavement
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 1260, W, H - 1260);
  line([[0, 1260], [W, 1260]], C.outline, 4);
}

// Cafe / Chai Stall Environment
export function drawCafeChai(t) {
  ctx.fillStyle = '#FDF6E2';
  ctx.fillRect(0, 0, W, H);

  // Awning (red & cream stripes)
  for (let a = 0; a < W; a += 80) {
    ctx.fillStyle = (a / 80) % 2 === 0 ? '#C2410C' : '#FEF3C7';
    ctx.fillRect(a, 180, 80, 140);
  }
  line([[0, 320], [W, 320]], C.outline, 4);

  // Wooden counter / stall
  ctx.fillStyle = '#78350F';
  ctx.fillRect(0, 1220, W, H - 1220);
  line([[0, 1220], [W, 1220]], C.outline, 5);

  // Chai glass with rising steam
  rr(720, 1140, 50, 75, 6);
  ctx.fillStyle = 'rgba(217, 119, 6, 0.85)';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Steam waves
  for (let s = 0; s < 3; s++) {
    const sy = 1120 - ((t * 80 + s * 30) % 100);
    const sx = 745 + Math.sin(t * 5 + s) * 12;
    circle(sx, sy, 5, 'rgba(255, 255, 255, 0.45)', 'transparent');
  }
}

// Night Window Prop
export function drawNightWindow(x, y, w = 180, h = 180) {
  ctx.save();
  ctx.translate(x, y);

  // Window frame
  rr(-w / 2, -h / 2, w, h, 12);
  ctx.fillStyle = '#222B38';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Glass pane inner
  rr(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 8);
  ctx.fillStyle = '#111824';
  ctx.fill();

  // Moon and stars
  ctx.fillStyle = '#FFF8DB';
  ctx.beginPath();
  ctx.arc(20, -25, 18, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#111824';
  ctx.beginPath();
  ctx.arc(14, -28, 16, 0, TAU);
  ctx.fill();

  // Shutters on sides
  ctx.fillStyle = '#5A7570';
  ctx.fillRect(-w / 2 - 24, -h / 2, 24, h);
  ctx.strokeRect(-w / 2 - 24, -h / 2, 24, h);
  ctx.fillRect(w / 2, -h / 2, 24, h);
  ctx.strokeRect(w / 2, -h / 2, 24, h);

  ctx.restore();
}

// Speech Bubble
export function drawSpeechBubble(x, y, text1, text2 = null, pointingLeft = true) {
  ctx.save();
  ctx.translate(x, y);

  ctx.font = '700 36px "Noto Sans Bengali", sans-serif';
  const tw1 = ctx.measureText(text1).width;
  const tw2 = text2 ? ctx.measureText(text2).width : 0;
  const maxTw = Math.max(tw1, tw2);

  const bubbleW = Math.max(340, maxTw + 80);
  const bubbleH = text2 ? 140 : 96;

  // Shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;

  // Bubble Box
  rr(-bubbleW / 2, -bubbleH / 2, bubbleW, bubbleH, 28);
  ctx.fillStyle = C.bubbleBg;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = C.outline;
  ctx.stroke();

  // Pointer Tail
  ctx.beginPath();
  const tailBaseX = pointingLeft ? -bubbleW * 0.25 : bubbleW * 0.25;
  const tailTipX = pointingLeft ? -bubbleW * 0.35 : bubbleW * 0.35;
  ctx.moveTo(tailBaseX, bubbleH / 2 - 2);
  ctx.lineTo(tailTipX, bubbleH / 2 + 28);
  ctx.lineTo(tailBaseX + (pointingLeft ? 28 : -28), bubbleH / 2 - 2);
  ctx.fillStyle = C.bubbleBg;
  ctx.fill();
  line([[tailBaseX, bubbleH / 2], [tailTipX, bubbleH / 2 + 28], [tailBaseX + (pointingLeft ? 28 : -28), bubbleH / 2]], C.outline, 3.5);

  // Text
  ctx.fillStyle = C.outline;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (text2) {
    ctx.fillText(text1, 0, -22);
    ctx.font = '600 32px "Noto Sans Bengali", sans-serif';
    ctx.fillStyle = '#6B584E';
    ctx.fillText(text2, 0, 26);
  } else {
    ctx.fillText(text1, 0, 2);
  }

  ctx.restore();
}

// Father Character (Rigged flat vector)
export function drawFather(x, y, s = 1.0, options = {}) {
  const { mood = 'neutral', arm = 'down', blink = false, mouth = false, tilt = 0 } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(tilt);

  // Body / Kurta
  ctx.fillStyle = C.fatherKurta;
  rr(-130, -50, 260, 480, 50);
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Collar
  rr(-50, -68, 100, 36, 14);
  ctx.fillStyle = C.fatherKurtaShade;
  ctx.fill();
  ctx.stroke();

  // Kurta Buttons
  circle(0, 10, 6, C.outline);
  circle(0, 50, 6, C.outline);
  circle(0, 90, 6, C.outline);

  // Arms
  if (arm === 'hold') {
    // Arm extended forward holding needle or placing hand
    ctx.fillStyle = C.fatherKurta;
    rr(90, 40, 160, 68, 34);
    ctx.fill();
    ctx.stroke();
    // Hand
    circle(260, 74, 28, C.skin, C.outline, 4);
  } else {
    // Normal resting arms
    rr(-160, -20, 60, 340, 30);
    ctx.fillStyle = C.fatherKurta;
    ctx.fill();
    ctx.stroke();

    rr(100, -20, 60, 340, 30);
    ctx.fillStyle = C.fatherKurta;
    ctx.fill();
    ctx.stroke();
  }

  // Neck
  ctx.fillStyle = C.skin;
  ctx.fillRect(-35, -110, 70, 60);
  line([[-35, -110], [-35, -50]], C.outline, 4);
  line([[35, -110], [35, -50]], C.outline, 4);

  // Head
  ctx.save();
  ctx.translate(0, -180);

  // Hair (Grey)
  ctx.fillStyle = C.fatherHair;
  ctx.beginPath();
  ctx.arc(0, 10, 115, Math.PI, 0);
  ctx.lineTo(115, 60);
  ctx.lineTo(-115, 60);
  ctx.fill();
  ctx.stroke();

  // Face circle
  circle(0, 10, 105, C.skin, C.outline, 5);

  // Ears
  circle(-110, 15, 24, C.skin, C.outline, 4);
  circle(110, 15, 24, C.skin, C.outline, 4);

  // Blush
  circle(-50, 40, 20, C.blush);
  circle(50, 40, 20, C.blush);

  // Glasses
  rr(-75, -20, 64, 52, 18);
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 6;
  ctx.stroke();

  rr(11, -20, 64, 52, 18);
  ctx.stroke();

  // Bridge between glasses
  line([[-11, 4], [11, 4]], C.outline, 6);

  // Eyes inside glasses
  if (blink) {
    line([[-56, 6], [-30, 6]], C.outline, 5);
    line([[30, 6], [[56, 6]]], C.outline, 5);
  } else if (mood === 'smile') {
    // Happy squint eyes
    ctx.beginPath();
    ctx.arc(-43, 6, 14, Math.PI, 0);
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(43, 6, 14, Math.PI, 0);
    ctx.stroke();
  } else {
    // Normal round eyes
    circle(-43, 6, 9, C.outline);
    circle(-41, 4, 3, '#FFFFFF'); // highlight
    circle(43, 6, 9, C.outline);
    circle(45, 4, 3, '#FFFFFF');
  }

  // Mustache
  ctx.fillStyle = '#6E6E6E';
  ctx.beginPath();
  ctx.moveTo(-50, 52);
  ctx.quadraticCurveTo(0, 40, 50, 52);
  ctx.quadraticCurveTo(0, 72, -50, 52);
  ctx.fill();
  ctx.stroke();

  // Mouth
  if (mouth) {
    circle(0, 80, 14, '#993333', C.outline, 3);
  } else if (mood === 'smile') {
    ctx.beginPath();
    ctx.arc(0, 68, 18, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.restore(); // Head
  ctx.restore(); // Character
}

// Son / Subir Character (Rigged flat vector)
export function drawSon(x, y, s = 1.0, options = {}) {
  const { mood = 'neutral', blink = false, mouth = false, tilt = 0 } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(tilt);

  // Pants
  ctx.fillStyle = C.sonPants;
  ctx.fillRect(-70, 220, 60, 240);
  ctx.strokeRect(-70, 220, 60, 240);
  ctx.fillRect(10, 220, 60, 240);
  ctx.strokeRect(10, 220, 60, 240);

  // Shoes
  rr(-76, 440, 72, 34, 16);
  ctx.fillStyle = '#1A1A1A';
  ctx.fill();
  ctx.stroke();
  rr(4, 440, 72, 34, 16);
  ctx.fill();
  ctx.stroke();

  // Shirt / Torso
  rr(-110, -50, 220, 300, 36);
  ctx.fillStyle = C.sonShirt;
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Collar
  rr(-45, -65, 90, 32, 10);
  ctx.fillStyle = C.sonShirtShade;
  ctx.fill();
  ctx.stroke();

  // Shirt Pocket & Buttons
  rr(-85, 20, 50, 60, 10);
  ctx.stroke();
  circle(0, 15, 5, '#FFFFFF');
  circle(0, 70, 5, '#FFFFFF');
  circle(0, 125, 5, '#FFFFFF');

  // Arms
  rr(-145, -30, 50, 280, 25);
  ctx.fillStyle = C.sonShirt;
  ctx.fill();
  ctx.stroke();
  circle(-120, 250, 24, C.skin, C.outline, 4);

  rr(95, -30, 50, 280, 25);
  ctx.fillStyle = C.sonShirt;
  ctx.fill();
  ctx.stroke();
  circle(120, 250, 24, C.skin, C.outline, 4);

  // Neck
  ctx.fillStyle = C.skin;
  ctx.fillRect(-30, -100, 60, 50);
  line([[-30, -100], [-30, -50]], C.outline, 4);
  line([[30, -100], [30, -50]], C.outline, 4);

  // Head
  ctx.save();
  ctx.translate(0, -170);

  // Face circle
  circle(0, 10, 95, C.skin, C.outline, 5);

  // Hair (Black, clean modern cut)
  ctx.fillStyle = C.sonHair;
  ctx.beginPath();
  ctx.arc(0, 5, 102, Math.PI * 0.9, 0);
  ctx.quadraticCurveTo(90, -40, 60, -90);
  ctx.quadraticCurveTo(0, -120, -70, -70);
  ctx.quadraticCurveTo(-100, -20, -102, 5);
  ctx.fill();
  ctx.stroke();

  // Ears
  circle(-100, 15, 20, C.skin, C.outline, 4);
  circle(100, 15, 20, C.skin, C.outline, 4);

  // Eyebrows
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (mood === 'sad') {
    // Worried inner raised brows
    line([[-55, -20], [-25, -32]], C.outline, 5);
    line([[55, -20], [25, -32]], C.outline, 5);
  } else {
    line([[-55, -28], [-25, -28]], C.outline, 5);
    line([[55, -28], [25, -28]], C.outline, 5);
  }

  // Eyes
  if (blink) {
    line([[-52, -2], [-28, -2]], C.outline, 5);
    line([[28, -2], [52, -2]], C.outline, 5);
  } else {
    circle(-40, 0, 10, C.outline);
    circle(-38, -2, 3, '#FFFFFF');
    circle(40, 0, 10, C.outline);
    circle(42, -2, 3, '#FFFFFF');
  }

  // Blush
  circle(-45, 30, 18, C.blush);
  circle(45, 30, 18, C.blush);

  // Mouth
  if (mouth) {
    circle(0, 50, 12, '#993333', C.outline, 3);
  } else if (mood === 'sad') {
    line([[-20, 52], [20, 52]], C.outline, 4);
  } else if (mood === 'smile') {
    ctx.beginPath();
    ctx.arc(0, 42, 16, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    line([[-16, 48], [16, 48]], C.outline, 4);
  }

  ctx.restore(); // Head
  ctx.restore(); // Character
}

// Father's Worn Choti (Sandal) with stitching thread
export function drawWornChoti(x, y, s = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 75, 140, 24, 0, 0, TAU);
  ctx.fill();

  // Sandal Sole
  rr(-120, -50, 240, 110, 40);
  ctx.fillStyle = '#8B5A2B';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Worn heel edge (cracked / worn rubber)
  rr(-110, 10, 80, 40, 15);
  ctx.fillStyle = '#5C381E';
  ctx.fill();

  // Sandal Straps
  ctx.fillStyle = '#4A2E1B';
  rr(-70, -45, 140, 36, 14);
  ctx.fill();
  ctx.stroke();

  rr(-50, 10, 110, 36, 14);
  ctx.fill();
  ctx.stroke();

  // Hand-stitched white repair thread
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  line([[-80, -25], [60, -25]], '#FFFFFF', 4, true);
  line([[-40, 25], [50, 25]], '#FFFFFF', 4, true);
  ctx.setLineDash([]);

  // Tag / Label: "বাবার পুরনো চটি"
  rr(-100, 110, 200, 44, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = '700 22px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = C.accentRed;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('সেলাই করা পুরনো চটি', 0, 132);

  ctx.restore();
}

// Polaroid Memory Frame
export function drawPolaroidMemory(x, y, caption = 'কলেজের ফি জমা') {
  ctx.save();
  ctx.translate(x, y);

  // Masking tape at top
  ctx.fillStyle = '#E6D4A5';
  ctx.fillRect(-35, -230, 70, 28);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.strokeRect(-35, -230, 70, 28);

  // White Photo Card
  rr(-190, -210, 380, 440, 12);
  ctx.fillStyle = '#FFFDF8';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Photo Image Area
  rr(-160, -180, 320, 290, 8);
  ctx.fillStyle = '#D6E2E0';
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inside Photo: Rain, Bank Sign, Father with umbrella
  // Bank building
  ctx.fillStyle = '#7C9391';
  ctx.fillRect(-140, -100, 140, 180);
  ctx.strokeStyle = C.outline;
  ctx.strokeRect(-140, -100, 140, 180);
  ctx.font = '800 24px Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('BANK', -70, -60);

  // Rain streaks
  ctx.strokeStyle = 'rgba(70, 130, 180, 0.6)';
  ctx.lineWidth = 3;
  for (let i = -140; i < 140; i += 30) {
    line([[i, -160], [i - 15, -120]], 'rgba(70, 130, 180, 0.6)', 3);
    line([[i + 15, -80], [i, -40]], 'rgba(70, 130, 180, 0.6)', 3);
  }

  // Black umbrella
  ctx.fillStyle = '#2A2A2A';
  ctx.beginPath();
  ctx.arc(60, -30, 50, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Father mini figure holding passbook
  circle(60, 20, 22, C.skin, C.outline, 3);
  rr(40, 42, 40, 80, 10);
  ctx.fillStyle = C.fatherKurta;
  ctx.fill();
  ctx.stroke();

  // Caption under photo
  ctx.font = '800 32px "Noto Sans Bengali", sans-serif';
  ctx.fillStyle = '#3E2F26';
  ctx.textAlign = 'center';
  ctx.fillText(caption, 0, 175);

  ctx.restore();
}

// Stickman Character Figure
export function drawStickman(x, y, s = 1.0, options = {}) {
  const { t = 0, speaking = false, color = '#FF6B35', mood = 'neutral' } = options;
  const walk = Math.sin(t * 8) * 16;
  const arm = Math.cos(t * 8) * 14;
  const headBob = Math.abs(Math.sin(t * 8)) * 6;
  const mouthOpen = speaking && Math.sin(t * 18) > 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ground line
  line([[-250, 20], [250, 20]], '#475569', 5);

  // Head
  circle(0, -220 - headBob, 45, 'rgba(255, 255, 255, 0.05)', color, 8);
  // Eyes
  circle(-14, -225 - headBob, 5, color, color);
  circle(14, -225 - headBob, 5, color, color);
  // Mouth
  if (mouthOpen) {
    circle(0, -200 - headBob, 8, color, color);
  } else {
    ctx.beginPath();
    ctx.arc(0, -210 - headBob, 14, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  // Spine
  line([[0, -175 - headBob], [0, -60 - headBob]], color, 9);

  // Arms
  line([[0, -145 - headBob], [-55 + arm, -90 - arm]], color, 8);
  line([[0, -145 - headBob], [55 - arm, -85 + arm]], color, 8);

  // Legs
  line([[0, -60 - headBob], [-35 + walk, 20]], color, 9);
  line([[0, -60 - headBob], [35 - walk, 20]], color, 9);

  ctx.restore();
}
