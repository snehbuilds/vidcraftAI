const canvas = document.querySelector('#cartoon');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let data;
let time = 0;
const palettes = {
  home: ['#e9bd85', '#be785c', '#914b3c', '#764e42'],
  street: ['#e3ae86', '#6a777b', '#334c57', '#d7b573'],
  village: ['#f6ce8f', '#99ab72', '#547054', '#9e5742'],
  school: ['#e0c38e', '#809b85', '#49665e', '#aa6955'],
  night: ['#28304c', '#54547a', '#2b324f', '#a28a75'],
};

function shape(color, draw, outline) {
  ctx.beginPath();
  draw();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.lineWidth = outline;
    ctx.strokeStyle = '#292521';
    ctx.stroke();
  }
}

function ellipse(color, x, y, rx, ry, outline = 0) {
  shape(color, () => ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI), outline);
}

function round(color, x, y, width, height, radius, outline = 0) {
  shape(color, () => ctx.roundRect(x, y, width, height, radius), outline);
}

function backdrop(environment, width, height, t) {
  const [sky, ground, detail, accent] = palettes[environment];
  const horizon = height * 0.68;
  const inside = environment === 'home' || environment === 'school';
  const light = ctx.createLinearGradient(0, 0, 0, height);
  light.addColorStop(0, sky);
  light.addColorStop(.72, accent);
  ctx.fillStyle = light;
  ctx.fillRect(-width, -height, width * 3, height * 3);
  const u = Math.min(width, height);
  if (inside) {
    for (let x = width * .04; x < width; x += u * .16) {
      round('#ffffff24', x, 0, u * .012, horizon, 0);
    }
    if (environment === 'school') {
      round(accent, width * .16, height * .17, width * .68, height * .32, 12);
      round(detail, width * .18, height * .19, width * .64, height * .28, 8);
      for (let n = 0; n < 3; n++) round('#e9e4b877', width * .25, height * (.26 + n * .055), width * (.25 + n * .045), 3, 2);
    } else {
      round(detail, width * .55, height * .14, width * .30, height * .34, 12);
      round('#8eb5ad', width * .57, height * .16, width * .26, height * .29, 6);
      ellipse('#f5d693', width * .75, height * .24, u * .035, u * .035);
      round(detail, width * .69, height * .16, width * .014, height * .29, 0);
      round(accent, width * .1, height * .52, width * .27, height * .13, 14);
    }
  } else {
    ellipse('#fff1d133', width * .77, height * .22, u * .10, u * .10);
    ellipse(environment === 'night' ? '#eddfb9' : '#ffe2a0', width * .77, height * .22, u * .07, u * .07);
    if (environment !== 'night') {
      for (let i = 0; i < 3; i++) {
        const x = width * (.14 + i * .27) + Math.sin(t * .18 + i) * u * .018;
        const y = height * (.20 + (i % 2) * .11);
        ellipse('#fff5da73', x, y, u * .115, u * .025);
        ellipse('#fff5da56', x - u * .033, y - u * .016, u * .053, u * .021);
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = width * (.02 + i * .19);
      const bump = i % 3;
      if (environment === 'street') {
        round(detail, x, height * (.28 + bump * .07), width * .14, height * .42, 3);
        for (let j = 0; j < 3; j++) round(accent, x + width * .025, height * (.37 + j * .06 + bump * .05), width * .025, height * .027, 3);
      } else {
        ellipse(detail, x, horizon, width * .24, height * (.15 + bump * .025));
      }
    }
    if (environment === 'village') {
      round('#c47953', width * .08, height * .46, width * .23, height * .17, 8);
      shape('#a05842', () => {
        ctx.moveTo(width * .04, height * .47);
        ctx.lineTo(width * .19, height * .37);
        ctx.lineTo(width * .35, height * .47);
      });
    }
    if (environment === 'night') {
      for (let i = 0; i < 14; i++) {
        ellipse(`rgba(255,235,181,${.52 + .22 * Math.sin(i + t)})`,
          width * ((i * .179) % 1), height * (.09 + (i * .093) % .26), u * .0025, u * .0025);
      }
    }
  }
  round(ground, -width, horizon, width * 3, height * 2, 0);
  ellipse('#00000013', width * .50, height * .89, width * .52, height * .04);
  if (!inside && environment !== 'street') {
    for (let i = 0; i < 15; i++) {
      const x = width * ((i * .137) % 1);
      const y = height * (.69 + ((i * .073) % .26));
      round('#243b3130', x, y, u * .016, u * .003, 2);
    }
  }
}

function drawProp(prop) {
  switch (prop) {
    case 'key':
      ellipse('#f2c95f', 1, 3, 6, 6, 1.5);
      ellipse('#645035', 1, 3, 2.1, 2.1);
      round('#f2c95f', -1, 7, 4, 12, 1, 1);
      round('#f2c95f', 1, 15, 5, 3, 1);
      break;
    case 'book':
      round('#397c71', -8, 1, 18, 16, 2, 1.4);
      round('#efe2bd', -5, 13, 14, 2, 1);
      round('#f4c969', -2, 5, 7, 4, 1);
      break;
    case 'bag':
      round('#785445', -10, 4, 21, 16, 3, 1.4);
      round('#b88a61', -7, 6, 15, 7, 2);
      break;
    case 'phone':
      round('#252b36', -4, 0, 9, 15, 2, 1.2);
      round('#8ab9b7', -3, 2, 7, 10, 1);
      break;
    case 'cup':
      round('#ece1c9', -6, 2, 11, 10, 3, 1.2);
      ellipse('#80513b', -1, 3, 4, 1.5);
      break;
    case 'umbrella':
      round('#463a36', -1, -20, 2, 36, 1);
      shape('#b65352', () => ctx.arc(0, -15, 15, Math.PI, 2 * Math.PI), 1.5);
      break;
    case 'letter':
      round('#f0d9aa', -8, 2, 17, 10, 2, 1);
      ctx.beginPath();
      ctx.moveTo(-7, 3);
      ctx.lineTo(0, 8);
      ctx.lineTo(8, 3);
      ctx.stroke();
      break;
    case 'magnet':
      round('#b64d54', -7, 1, 15, 14, 4, 1.4);
      round('#572f36', -2, 7, 6, 9, 2);
      round('#aab3bb', -7, 11, 5, 4, 1);
      round('#aab3bb', 3, 11, 5, 4, 1);
      break;
  }
}

function character(person, actor, posX, groundY, size, t, speaking, look) {
  const linewidth = look === 'ink' ? 2.6 : 1.15;
  const chibi = look === 'chibi';
  const walk = actor.action === 'walk' ? Math.sin(t * 10) : 0;
  const bob = Math.sin(t * (walk ? 10 : 3)) * (walk ? 3 : 1.4);
  ellipse('#19161338', posX, groundY + size * 2, size * 23, size * 5);
  ctx.save();
  ctx.translate(posX + walk * size * 5, groundY + size * bob);
  ctx.scale(size, size);
  round('#3b413f', -15 + walk * 3, -31, 12, 25, 5, linewidth);
  round('#3b413f', 3 - walk * 3, -31, 12, 25, 5, linewidth);
  ellipse('#2e3032', -10 + walk * 3, -6, 9, 4, linewidth);
  ellipse('#2e3032', 10 - walk * 3, -6, 9, 4, linewidth);
  round(person.outfit, -21, -61, 42, 36, 10, linewidth);
  round('#fff4da40', -19, -34, 38, 3, 1);
  round('#29252136', -2, -54, 4, 11, 2);
  ctx.save();
  ctx.translate(19, -53);
  const armAngle = { wave: -2.4 + Math.sin(t * 9) * .34, think: -2, show: -1.9, reach: -1.13 };
  ctx.rotate(armAngle[actor.action] ?? (-.22 - walk * .3));
  round(person.outfit, -4, -2, 9, 20, 4, linewidth);
  ellipse(person.skin, 0, 19, 5, 5, linewidth);
  ctx.translate(0, 21);
  ctx.rotate(actor.action === 'show' ? 1.35 : .2);
  drawProp(actor.prop);
  ctx.restore();
  ctx.save();
  ctx.translate(-20, -52);
  ctx.rotate(.3 + walk * .2);
  round(person.outfit, -4, 0, 9, 20, 4, linewidth);
  ellipse(person.skin, 0, 19, 5, 5, linewidth);
  ctx.restore();

  ctx.translate(0, -77);
  if (chibi) ctx.scale(1.17, 1.17);
  const hair = person.hair === 'scarf' ? person.outfit : '#292724';
  if (person.hair === 'bun') ellipse(hair, 16, -16, 11, 11, linewidth);
  if (person.hair === 'scarf') ellipse(hair, 0, 1, 26, 29, linewidth);
  ellipse(person.skin, 0, 0, 20, 22, linewidth);
  if (person.hair === 'short' || person.hair === 'bun') {
    shape(hair, () => {
      ctx.ellipse(0, -8, 20, 15, 0, Math.PI, 2 * Math.PI);
      ctx.quadraticCurveTo(11, -6, 5, -13);
      ctx.quadraticCurveTo(-7, -6, -20, -8);
    }, linewidth);
  }
  const blink = Math.sin(t * 2.8) > .988;
  for (const x of [-8, 8]) ellipse('#2b2522', x, -1, chibi ? 2.8 : 2.2, blink ? .6 : 3);
  ellipse('#bc5e4e66', -12, 6, 4, 2);
  ellipse('#bc5e4e66', 12, 6, 4, 2);
  if (speaking || actor.expression === 'surprised') {
    ellipse('#60342f', 0, 10, 4, speaking ? 1.5 + Math.abs(Math.sin(t * 22)) * 3.0 : 3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, 9);
    ctx.quadraticCurveTo(0, actor.expression === 'happy' ? 15 : actor.expression === 'sad' ? 5 : 10, 4, 9);
    ctx.strokeStyle = '#60342f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCaption(text, width, height) {
  if (!text) return;
  const size = Math.round(Math.min(width * .068, height * .061));
  ctx.font = `600 ${size}px "Noto Sans Bengali", "Kohinoor Bangla", system-ui, sans-serif`;
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > width * .78) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  const lineHeight = size * 1.32;
  const block = lineHeight * lines.length + size * .70;
  const bottom = height * .92;
  lines.forEach((item, index) => {
    const y = bottom - block + index * lineHeight;
    const box = Math.min(width * .94, ctx.measureText(item).width + size * 1.2);
    round('#20221ee8', (width - box) / 2, y, box, lineHeight + size * .12, size * .30);
    ctx.fillStyle = '#fff8e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item, width * .5, y + lineHeight * .55, width * .86);
  });
}

function draw(t) {
  if (!data?.plan?.shots.length) return;
  const { cues, plan, characters, look } = data;
  const { width, height } = canvas;
  const active = cues.findIndex(cue => t >= cue.start && t < cue.end);
  const index = active < 0 ? Math.max(0, cues.findLastIndex(cue => cue.start <= t)) : active;
  const cue = cues[index];
  const shot = plan.shots[index];
  if (!shot || !cue) return;

  const scale = shot.camera === 'close' ? 1.21 : shot.camera === 'medium' ? 1.08 : 1;
  const focus = shot.actors.reduce((position, actor) => position + actor.x, 0) / shot.actors.length;
  const subjectSize = Math.min(width * (shot.actors.length > 1 ? .0052 : .0071), height * .0063);
  ctx.save();
  ctx.translate(width * focus, height * .55);
  ctx.scale(scale, scale);
  ctx.translate(-width * focus, -height * .55);
  backdrop(shot.environment, width, height, t);
  for (const actor of shot.actors) {
    const person = characters.find(member => member.id === actor.character_id);
    if (person) character(person, actor, actor.x * width, height * .77, subjectSize, t,
      active !== -1 && (cue.character_id === actor.character_id || (!cue.character_id && actor.action === 'talk')), look);
  }
  ctx.restore();
  if (active !== -1) drawCaption(cue.caption ?? cue.text, width, height);
}

function load(document) {
  data = document;
  const [w, h] = data.aspect.split(':').map(Number);
  canvas.width = data.width || Math.round(960 * Math.min(1, w / h));
  canvas.height = data.height || Math.round(960 * Math.min(1, h / w));
  draw(time);
}

const OP = window.OP = {
  ready: false,
  duration: () => data.duration,
  dimensions: () => ({ width: canvas.width, height: canvas.height }),
  shots: () => data.cues.map((cue, index) => ({ id: index + 1, at: cue.start, end: cue.end, note: cue.title })),
  seek(t) { time = t; draw(t); },
  frame(t, quality) { draw(t); return canvas.toDataURL('image/jpeg', quality); },
};
if (params.has('capture')) {
  fetch('scene.json')
    .then(response => { if (!response.ok) throw new Error('Scene JSON missing'); return response.json(); })
    .then(document => { load(document); OP.ready = true; })
    .catch(error => { OP.bootError = error.message; });
} else {
  window.addEventListener('message', event => {
    if (event.source !== window.parent) return;
    if (event.data?.type === 'vidcraft-cartoon-document') {
      load(event.data.document);
    } else if (event.data?.type === 'vidcraft-cartoon-seek') {
      OP.seek(event.data.time);
    }
  });
}
