#!/usr/bin/env node
// VideoAI Studio Universal CDP Capture & Hardware VideoToolbox Encoder
// Usage:
//   node tools/capture_universal.mjs check --dir templates/canvas-cdp/tech-reel
//   node tools/capture_universal.mjs video out.mp4 --dir templates/canvas-cdp/tech-reel --audio voice.mp3 --videotoolbox
//   node tools/capture_universal.mjs sheet sheet.jpg --dir templates/canvas-cdp/shadow-puppet
//   node tools/capture_universal.mjs preview --dir templates/canvas-cdp/night-file-3d

import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ARGS = process.argv.slice(2);
const FLAGS = new Set(ARGS.filter(a => a.startsWith('--')));
const POSITIONAL = ARGS.filter(a => !a.startsWith('--'));

function getParam(name, defaultVal = null) {
  const prefix = `--${name}=`;
  const found = ARGS.find(a => a.startsWith(prefix));
  if (found) return found.slice(prefix.length);
  const idx = ARGS.indexOf(`--${name}`);
  if (idx !== -1 && idx + 1 < ARGS.length) return ARGS[idx + 1];
  return defaultVal;
}

const TEMPLATE_DIR = path.resolve(getParam('dir', process.cwd()));
const AUDIO_FILE = getParam('audio', null);
const FPS = +(getParam('fps', '30'));
const USE_VIDEOTOOLBOX = FLAGS.has('--videotoolbox') || process.platform === 'darwin';

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].find(p => p && fs.existsSync(p));

const sleep = ms => new Promise(r => setTimeout(r, ms));
const [mode = 'check', ...rest] = POSITIONAL;

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function serve(port = 0) {
  return new Promise(res => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(TEMPLATE_DIR, u === '/' ? 'index.html' : u);
      if (!fs.existsSync(f)) {
        // Fallback for previews
        if (fs.existsSync(path.join(TEMPLATE_DIR, 'preview', u === '/' ? 'portrait.html' : u))) {
          f = path.join(TEMPLATE_DIR, 'preview', u === '/' ? 'portrait.html' : u);
        }
      }
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        r.writeHead(404);
        r.end('Not found: ' + u);
        return;
      }
      r.writeHead(200, {
        'Content-Type': MIME[path.extname(f)] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}

async function openPage(port) {
  if (!CHROME) throw new Error('Chrome binary not found on macOS system.');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'videoai-chrome-'));
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${prof}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--window-size=1080,1920',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-web-security',
      '--allow-file-access-from-files',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) {
    try {
      dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    } catch {
      await sleep(100);
    }
  }
  if (!dbg) throw new Error('Chrome failed to start DevTools on port');

  const r = await fetch(
    `http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/index.html?capture=1`)}`,
    { method: 'PUT' }
  );
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let id = 0;
  const pend = new Map(), logs = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id);
      pend.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      logs.push('ERROR ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    }
  };

  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id;
      pend.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params }));
    });

  const ev = async expr => {
    const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (x.exceptionDetails) {
      throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text);
    }
    return x.result.value;
  };

  await send('Runtime.enable');
  await send('Page.enable');

  for (let i = 0; ; i++) {
    const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break;
    if (typeof st === 'string') throw new Error('Boot failed: ' + st + '\n' + logs.join('\n'));
    if (i > 1200) throw new Error('Boot timeout waiting for OP.ready\n' + logs.join('\n'));
    await sleep(100);
  }

  // Apply exact viewport dimensions from CLI flags or OP.dimensions()
  const opDims = await ev('window.OP && OP.dimensions ? OP.dimensions() : null').catch(() => null);
  const vw = +(getParam('width', opDims?.width || 1080));
  const vh = +(getParam('height', opDims?.height || 1920));
  await send('Emulation.setDeviceMetricsOverride', {
    width: vw,
    height: vh,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const isDomMode = await ev('window.OP && OP.mode === "dom"').catch(() => false);

  const captureFrame = async (t, q = 0.93) => {
    if (isDomMode) {
      await ev(`OP.seek(${t})`);
      const res = await send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: Math.round(q * 100),
      });
      return Buffer.from(res.data, 'base64');
    }
    const dataUrl = await ev(FRAME(t, q));
    return jpg(dataUrl);
  };

  const close = () => {
    try { ws.close(); } catch {}
    chrome.kill('SIGKILL');
    setTimeout(() => {
      try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
    }, 300);
  };

  return { ev, send, captureFrame, isDomMode, vw, vh, logs, close };
}

const jpg = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const FRAME = (t, q, label) => `(() => {
  const d = OP.frame(${t}, ${q});
  ${label ? `const cv = document.getElementById('cv') || document.querySelector('canvas'), c = cv.getContext('2d');
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, 250, 86);
  c.fillStyle = '#fff';
  c.font = '700 60px sans-serif';
  c.fillText('${(+t).toFixed(2)}s', 14, 64);
  return cv.toDataURL('image/jpeg', ${q});` : 'return d;'}
})()`;

const srv = await serve(mode === 'preview' ? 8899 : 0);
const port = srv.address().port;

if (mode === 'preview') {
  console.log(`🌐 Preview live at: http://127.0.0.1:${port}/ (Press Ctrl+C to stop)`);
} else {
  const P = await openPage(port);
  try {
    const dur = await P.ev('OP.duration()');
    console.log(`🎬 Template loaded: ${path.basename(TEMPLATE_DIR)} | Duration: ${dur.toFixed(2)}s`);

    if (mode === 'check') {
      const shots = (await P.ev('OP.shots ? OP.shots() : []')) || [];
      console.log(`Shots detected: ${shots.length}`);
      shots.forEach(s => console.log(`  - ${s.id || 'shot'}: ${s.at?.toFixed(2)}s -> ${s.end?.toFixed(2)}s (${s.note || ''})`));
      console.log('✅ Template check passed without errors.');

    } else if (mode === 'sheet') {
      const out = path.resolve(rest[0] || 'review/storyboard_sheet.jpg');
      const step = +(rest[1] || 1.0);
      const cols = +(rest[2] || 6);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-sheet-'));
      let n = 0;
      for (let t = step / 2; t < dur; t += step) {
        fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), jpg(await P.ev(FRAME(t, 0.8, true))));
      }
      const rows = Math.ceil(n / cols);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const r = spawnSync('ffmpeg', [
        '-v', 'error', '-y', '-framerate', '1',
        '-i', path.join(tmp, 'f%04d.jpg'),
        '-vf', `scale=270:480,tile=${cols}x${rows}:padding=4:color=black`,
        '-frames:v', '1', '-q:v', '3', out
      ]);
      fs.rmSync(tmp, { recursive: true, force: true });
      if (r.status) throw new Error('FFmpeg tile error: ' + r.stderr);
      console.log(`🖼️  Storyboard Sheet generated: ${out} (${n} frames)`);

    } else if (mode === 'video') {
      const out = path.resolve(rest[0] || 'renders/output.mp4');
      fs.mkdirSync(path.dirname(out), { recursive: true });

      const audioTrack = AUDIO_FILE || path.join(TEMPLATE_DIR, 'data/mix.wav');
      const hasAudio = audioTrack && fs.existsSync(audioTrack);
      const customDur = getParam('seconds') ? Math.min(+getParam('seconds'), dur) : dur;
      const totalFrames = Math.round(customDur * FPS);

      console.log(`⚡ Encoding ${customDur.toFixed(2)}s (${totalFrames} frames) via ${USE_VIDEOTOOLBOX ? 'Apple Silicon h264_videotoolbox' : 'libx264'}...`);

      const videoCodecArgs = USE_VIDEOTOOLBOX
        ? ['-c:v', 'h264_videotoolbox', '-b:v', '12M', '-pix_fmt', 'yuv420p']
        : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p'];

      const ff = spawn(
        'ffmpeg',
        [
          '-v', 'error', '-y',
          '-f', 'image2pipe',
          '-framerate', String(FPS),
          '-i', '-',
          ...(hasAudio ? ['-i', audioTrack] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']),
          '-map', '0:v', '-map', '1:a',
          '-vf', `scale=${P.vw}:${P.vh}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${P.vw}:${P.vh}:(ow-iw)/2:(oh-ih)/2,setsar=1`,
          ...videoCodecArgs,
          ...(hasAudio ? ['-af', 'apad'] : []),
          '-c:a', 'aac', '-b:a', '192k',
          '-shortest',
          '-movflags', '+faststart',
          out
        ],
        { stdio: ['pipe', 'inherit', 'inherit'] }
      );

      const t0 = Date.now();
      for (let i = 0; i < totalFrames; i++) {
        const t = i / FPS;
        const b = await P.captureFrame(t, 0.93);
        if (!ff.stdin.write(b)) {
          await new Promise(r => ff.stdin.once('drain', r));
        }
        if (i % 60 === 0 || i === totalFrames - 1) {
          const pct = Math.round((i / totalFrames) * 100);
          process.stdout.write(`\r🚀 Rendering: ${pct}% [${i}/${totalFrames} frames]`);
        }
      }
      ff.stdin.end();
      await new Promise(r => ff.on('close', r));
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`\n🎉 Render finished in ${elapsed}s -> ${out}`);
    }
  } finally {
    P.close();
    srv.close();
  }
}
