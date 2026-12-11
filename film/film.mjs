// "How it works" film: one scene = blueprint sheet (film/overlay.html) over recorded windows.
//
//   npm run film -- frame-your-shot                 → film/out/frame-your-shot.mp4 (1920×1080, 30 fps, no sound)
//   npm run film -- cold-open --overlay-only        → redo only the overlay (windows from the previous run)
//   npm run film -- cold-open --preview 1,3.5,6     → single frames (PNG) to look at, no MP4
//   npm run film -- cold-open --sound               → only the sound again (narration, effects), picture kept
//   npm run film -- free-cam --log-only             → only the cursor / clicks / keys of the editor (for the preview)
//   npm run film -- cold-open --win-video           → only the small window videos for film/preview.html
//   npm run film -- cold-open --bare                → the picture without captions and title block (vertical version)
//   node film/assemble.mjs                          → the whole film (film/sheets.js) with the narrator
//
// A scene (film/scenes/<id>.js) lists windows. Each window is either
//   • the live editor (editor: true) – Chromium opens a music video at window.size, requestAnimationFrame and
//     performance.now are replaced so one film frame = exactly one rAF call of 1/fps; cursor and keyboard are real
//     Playwright events following scene.steps; saving to /__dane is blocked, so the user's files are never touched;
//     the log keeps the cursor, clicks, keys and the rectangles of callout targets for every frame;
//   • a clip of a music video without the UI (video, from) – deterministic frames via __stage.advanceTo.
// Then overlay.html draws the sheet for every frame (transparent PNG) and ffmpeg stacks: paper colour →
// windows (each between its T0 and T1) → overlay.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { placePieces, placeSfx, renderNarration } from './audio.mjs';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined || v.startsWith('--')) return args.splice(i, 1) && true;
  args.splice(i, 2);
  return v;
};
const fps = Number(flag('--fps') ?? 30);
// --bare: the picture without the narrator's captions and the title block (for the vertical version, film/vertical.mjs)
// → film/out/<scene>/bare.mp4, from the windows of the last full run
const bare = !!flag('--bare');
const overlayOnly = bare || !!flag('--overlay-only');
// --log-only: drive the editor and save the log (cursor, clicks, keys) without any picture – enough for preview.html
const logOnly = !!flag('--log-only');
const previewArg = flag('--preview');
const gpuMode = flag('--gpu') ?? 'd3d11';
const sceneId = args[0];
if (!sceneId) {
  console.error('Usage: npm run film -- <scene> [--preview 1,2.5] [--overlay-only]');
  process.exit(1);
}
const S = (await import(pathToFileURL(path.resolve('film/scenes', `${sceneId}.js`)).href)).default;
const out = path.resolve('film/out', sceneId);
const N = Math.round(S.dur * fps);
const keep = previewArg ? new Set(String(previewArg).split(',').map((T) => Math.round(Number(T) * fps))) : null;
const lastFrame = keep ? Math.max(...keep) : N - 1;
const windows = (S.windows ?? []).map((w, i) => ({ ...w, i, T0: w.T0 ?? 0, T1: w.T1 ?? S.dur, dir: path.join(out, `win${i}`) }));
const PAPER = '0x163d74';

function findFfmpeg() {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {}
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
  if (existsSync(base))
    for (const pkg of readdirSync(base).filter((d) => d.startsWith('Gyan.FFmpeg')))
      for (const sub of readdirSync(path.join(base, pkg))) {
        const exe = path.join(base, pkg, sub, 'bin/ffmpeg.exe');
        if (existsSync(exe)) return exe;
      }
  throw new Error('ffmpeg not found (winget install Gyan.FFmpeg).');
}
const run = (exe, a) =>
  new Promise((res, rej) => {
    const p = spawn(exe, a, { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('error', rej);
    p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${exe} → exit ${c}`))));
  });
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const num = (n) => String(n).padStart(5, '0');
const progress = (stage, n, total) => (n % fps === 0 || n === total - 1) && process.stdout.write(`\r  ${stage}: ${((100 * (n + 1)) / total).toFixed(0).padStart(3)}%  `);

/** lines of code of the music videos (src + scripts), for scenes that show the number */
function linesOfCode() {
  const files = execSync('git ls-files src scripts').toString().split('\n').filter((f) => /\.(js|mjs|py|css|html)$/.test(f));
  return files.reduce((n, f) => n + (existsSync(f) ? readFileSync(f, 'utf8').split('\n').length - 1 : 0), 0);
}

/** waveform peaks (0…1) of an audio file between from and to [s], n buckets */
function waveform({ audio, from, to, n }) {
  const raw = execSync(`"${findFfmpeg()}" -v error -ss ${from} -t ${to - from} -i "${path.resolve(audio)}" -ac 1 -ar 8000 -f s16le -`, { maxBuffer: 1 << 28 });
  const samples = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
  const per = samples.length / n;
  const peaks = [];
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let j = Math.floor(i * per); j < Math.floor((i + 1) * per); j++) m = Math.max(m, Math.abs(samples[j]));
    peaks.push(m / 32768);
  }
  const top = Math.max(...peaks) || 1;
  return { from, to, peaks: peaks.map((p) => +(p / top).toFixed(3)) };
}

/** data a scene asks for (scene.data): linesOfCode, waveform, timings (beats + words of a video) */
async function sceneData(want) {
  const data = {};
  if (want.linesOfCode) data.linesOfCode = linesOfCode();
  if (want.waveform) data.waveform = waveform(want.waveform);
  if (want.timings) {
    const t = JSON.parse(await readFile(path.resolve('src/teledyski', want.timings, 'dane/timings.json'), 'utf8'));
    data.timings = { beats: t.beats, words: t.lines.flatMap((l) => l.words.map((w) => ({ w: w.word, start: w.start, end: w.end }))) };
  }
  if (want.commits) data.commits = Number(execSync('git rev-list --count HEAD', { encoding: 'utf8' }).trim());
  // raw data files of a music video: { name: 'fix-that/dane/wokal.json' } → data.json.name
  if (want.json) data.json = Object.fromEntries(await Promise.all(Object.entries(want.json).map(async ([k, f]) =>
    [k, JSON.parse(await readFile(path.resolve('src/teledyski', f), 'utf8'))])));
  if (want.images) data.images = await copyImages(want.images);
  if (want.stills) data.stills = await stills(want.stills);
  return data;
}

/** project images (paths from the repo root) → film/out/<scene>/images/<i>.<ext>, served to the overlay */
async function copyImages(list) {
  const dir = path.join(out, 'images');
  await mkdir(dir, { recursive: true });
  return Promise.all(list.map(async (f, i) => {
    const name = `${i}${path.extname(f)}`;
    await writeFile(path.join(dir, name), await readFile(path.resolve(f)));
    return `/film/out/${sceneId}/images/${name}`;
  }));
}

/** stills of music videos: [{ video, t }] → film/out/<scene>/stills/<i>.jpg (480 x 270), served to the overlay */
async function stills(list) {
  const dir = path.join(out, 'stills');
  await mkdir(dir, { recursive: true });
  const files = [];
  const byVideo = Map.groupBy(list.map((s, i) => ({ ...s, i })), (s) => s.video);
  for (const [video, shots] of byVideo) {
    const page = await videoPage({ video, size: [960, 540], i: 'S' }, { editor: false });
    await page.evaluate(() => document.body.classList.add('hide-ui'));
    for (const s of shots.sort((a, b) => a.t - b.t)) {
      await page.evaluate((t) => window.__stage.advanceTo(t), s.t);
      await page.screenshot({ path: path.join(dir, `${s.i}.jpg`), type: 'jpeg', quality: 88, timeout: 180000 });
      files[s.i] = `/film/out/${sceneId}/stills/${s.i}.jpg`;
    }
    await page.close();
  }
  return files;
}

/** windows as small videos for the live preview (film/preview.html): film/out/<scene>/win<i>.mp4 */
async function windowVideos() {
  for (const w of windows) {
    if (!existsSync(path.join(w.dir, '00000.png'))) continue;
    await run(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(w.dir, '%05d.png'),
      '-vf', 'scale=trunc(iw/4)*2:trunc(ih/4)*2,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-g', '15', '-movflags', '+faststart', path.join(out, `win${w.i}.mp4`)]);
  }
}
// only the sound changed (narration pieces, effects, a shorter sheet): picture from the last render, new sound
if (flag('--sound')) {
  const ff = findFfmpeg();
  const log = JSON.parse(await readFile(path.join(out, 'log.json'), 'utf8'));
  const voice = path.join(out, 'narration.m4a');
  const placed = [{ scene: S, log, offset: 0 }];
  await renderNarration(ff, placePieces(placed), S.dur, voice, placeSfx(placed));
  const file = path.resolve('film/out', `${sceneId}.mp4`);
  await run(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(out, 'silent.mp4'), '-i', voice, '-map', '0:v', '-map', '1:a',
    '-t', String(S.dur), '-c', 'copy', '-movflags', '+faststart', file]);
  console.log(`→ ${file}`);
  process.exit(0);
}
if (flag('--win-video')) {
  await windowVideos();
  console.log(`→ ${out}${path.sep}win*.mp4`);
  process.exit(0);
}

const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const angle = { d3d11: ['--use-angle=d3d11'], gl: ['--use-angle=gl'], swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }[gpuMode];
const browser = await chromium.launch({ args: [...angle, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-sandbox'] });
const errors = [];

/** page with a music video: data overrides (only in this browser), saving blocked */
async function videoPage(w, { editor }) {
  const [vw, vh] = w.size;
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('console', (m) => m.type() === 'error' && errors.push(`[win${w.i}] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[win${w.i}] ${e.message}`));
  await page.addInitScript(([w, h]) => {
    window.__snapMode = true;
    window.__snapFrame = { width: w, height: h };
  }, [vw, vh]);
  if (editor)
    await page.addInitScript(() => {
      // film clock: rAF only on demand, with film time
      let now = 0;
      let n = 0;
      let queue = [];
      window.requestAnimationFrame = (cb) => (queue.push([++n, cb]), n);
      window.cancelAnimationFrame = (id) => (queue = queue.filter(([i]) => i !== id));
      performance.now = () => now;
      window.__film = {
        step(ms) {
          now += ms;
          const cbs = queue;
          queue = [];
          for (const [, cb] of cbs) cb(now);
        },
      };
    });
  for (const [file, change] of Object.entries(w.data ?? {})) {
    const json = change(JSON.parse(await readFile(path.resolve('src/teledyski', file), 'utf8')));
    await page.route(`**/${file}*`, (r) => r.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(json)};` }));
  }
  await page.route('**/__dane/**', (r) => r.fulfill({ body: 'ok' }));
  await page.goto(`${url}#${w.video}`);
  for (let i = 0; !(await page.evaluate(() => !!window.__stage)); i++) {
    if (i > 600) throw new Error(`${w.video} did not load`);
    if (editor) await page.evaluate(() => window.__film.step(16));
    await new Promise((r) => setTimeout(r, 50));
  }
  return page;
}

// ================================================================ 1a. the live editor
async function recordEditor(w) {
  const [AW, AH] = w.size;
  const page = await videoPage(w, { editor: true });
  // CSS transitions run in real time – off in the film (the overlay animates what matters)
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
  await page.evaluate(() => {
    for (let i = 0; i < 20; i++) window.__film.step(1000 / 60);
  });
  await page.evaluate((t) => {
    window.__stage.seek(t);
    window.__stage.paused = false;
  }, w.from);

  // a target is a CSS selector (the last match) or { css, text, inner? }: the last match whose text contains text,
  // optionally an element inside it (e.g. the colour input of a settings row)
  // in the page: { css, text } – last match containing text; { css, name } – a settings row with exactly this name
  await page.evaluate(() => {
    window.__pick = (sel) => {
      const els = [...document.querySelectorAll(sel.css)].filter((e) =>
        sel.name ? e.querySelector('.lil-name')?.textContent.trim() === sel.name : e.textContent.toLowerCase().includes(sel.text.toLowerCase()));
      return els.at(-1) ?? null;
    };
  });
  const rect = (sel, scroll = false) =>
    page.evaluate(([sel, scroll]) => {
      const pick = window.__pick;
      let el;
      if (typeof sel === 'string') {
        const els = document.querySelectorAll(sel);
        el = els[els.length - 1];
      } else {
        el = pick(sel);
        if (el && sel.inner) el = el.querySelector(sel.inner);
      }
      if (!el) return null;
      if (scroll) el.scrollIntoView({ block: 'nearest' });
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }, [sel, scroll]);
  const centre = async (target) => {
    if (Array.isArray(target)) return { x: target[0], y: target[1] };
    const r = await rect(target, true);
    if (!r) throw new Error(`no element ${JSON.stringify(target)}`);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  };

  const steps = [...(S.steps ?? [])].sort((a, b) => a.t - b.t);
  let k = 0;
  const cur = { x: AW + 80, y: AH + 80, vis: false, down: false };
  let move = null; // { from, to, t0, t1, button? }
  let wheel = null; // { dy, t0, t1, done }
  const log = { fps, frames: [], clicks: [], keys: [] };
  const mouseTo = (x, y) => page.mouse.move(Math.max(0, Math.min(AW - 1, x)), Math.max(0, Math.min(AH - 1, y)));

  for (let n = 0; n <= lastFrame; n++) {
    const T = n / fps;
    while (k < steps.length && steps[k].t <= T + 1e-6) {
      const s = steps[k++];
      if (s.hide) cur.vis = false;
      if (s.from) Object.assign(cur, { x: s.from[0], y: s.from[1], vis: true });
      if (s.moveTo || s.moveToTime != null) {
        let to;
        if (s.moveTo) to = await centre(s.moveTo);
        else {
          const r = await rect('#track');
          const dur = await page.evaluate(() => window.__meta.duration);
          to = { x: r.x + (s.moveToTime / dur) * r.w, y: r.y + r.h / 2 };
        }
        move = { from: { x: cur.x, y: cur.y }, to, t0: s.t, t1: s.t + s.dur };
      }
      if (s.drag) {
        await mouseTo(cur.x, cur.y);
        await page.mouse.down({ button: s.button ?? 'left' });
        cur.down = true;
        move = { from: { x: cur.x, y: cur.y }, to: { x: cur.x + s.drag[0], y: cur.y + s.drag[1] }, t0: s.t, t1: s.t + s.dur, button: s.button ?? 'left' };
      }
      if (s.tap) log.clicks.push({ T, x: cur.x, y: cur.y });
      if (s.click) {
        await mouseTo(cur.x, cur.y);
        await page.mouse.down();
        await page.mouse.up();
        log.clicks.push({ T, x: cur.x, y: cur.y });
      }
      // a value chosen in a <select> (the dropdown itself is native and would not show in the film)
      if (s.select) {
        await page.evaluate(([sel, value]) => {
          const els = document.querySelectorAll(sel);
          const el = els[els.length - 1];
          el.value = value;
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, [s.select, s.value]);
      }
      // a value typed into an input (e.g. a colour in the settings), as if picked in its native dialog
      if (s.input) {
        const ok = await page.evaluate(([sel, value]) => {
          const el = window.__pick(sel)?.querySelector(sel.inner ?? 'input');
          if (!el) return false;
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }, [s.input, s.value]);
        if (!ok) throw new Error(`no input ${JSON.stringify(s.input)}`);
      }
      if (s.wheel) wheel = { dy: s.wheel, t0: s.t, t1: s.t + s.dur, done: 0 };
      if (s.key) {
        await page.keyboard.press(s.key);
        log.keys.push({ T, label: s.label, caption: s.caption, x: cur.x, y: cur.y });
      }
    }
    if (move) {
      const u = Math.min(1, (T - move.t0) / (move.t1 - move.t0));
      const e = move.button ? u * u * (3 - 2 * u) : ease(u);
      const dx = move.to.x - move.from.x;
      const dy = move.to.y - move.from.y;
      const arc = move.button ? 0 : Math.sin(Math.PI * e) * 0.08; // the hand moves on a slight arc
      cur.x = move.from.x + dx * e - dy * arc;
      cur.y = move.from.y + dy * e + dx * arc;
      await mouseTo(cur.x, cur.y);
      if (u >= 1) {
        if (move.button) {
          await page.mouse.up({ button: move.button });
          cur.down = false;
        }
        move = null;
      }
    }
    if (wheel) {
      const u = Math.min(1, (T - wheel.t0) / (wheel.t1 - wheel.t0));
      await page.mouse.wheel(0, wheel.dy * u - wheel.done);
      wheel.done = wheel.dy * u;
      if (u >= 1) wheel = null;
    }
    await page.evaluate((ms) => window.__film.step(ms), 1000 / fps);
    const targets = [];
    for (const o of S.callouts ?? []) targets.push(T >= o.from - 0.05 && T <= o.to + 0.3 ? await rect(o.target) : null);
    log.frames.push({ x: cur.x, y: cur.y, vis: cur.vis, down: cur.down, targets });
    if (!logOnly && (!keep || keep.has(n))) await page.screenshot({ path: path.join(w.dir, `${num(n)}.png`) });
    progress(`win${w.i} editor`, n, lastFrame + 1);
  }
  await page.close();
  console.log('');
  return log;
}

// ================================================================ 1b. a clip of a music video (no UI)
async function recordClip(w) {
  const page = await videoPage(w, { editor: false });
  await page.evaluate(() => document.body.classList.add('hide-ui'));
  const n0 = Math.round(w.T0 * fps);
  const n1 = Math.min(Math.round(w.T1 * fps), lastFrame + 1);
  for (let n = n0; n < n1; n++) {
    if (keep && !keep.has(n)) continue;
    const t = w.from + ((n - n0) / fps) * (w.speed ?? 1);
    await page.evaluate((t) => window.__stage.advanceTo(t), t);
    await page.screenshot({ path: path.join(w.dir, `${num(n - n0)}.png`), timeout: 180000 });
    progress(`win${w.i} ${w.video}`, n - n0, n1 - n0);
  }
  await page.close();
  console.log('');
}

try {
  for (const w of windows) await mkdir(w.dir, { recursive: true });
  const ovDir = path.join(out, bare ? 'overlay-bare' : 'overlay');
  await mkdir(ovDir, { recursive: true });
  const logFile = path.join(out, 'log.json');
  let log;
  if (!overlayOnly) {
    log = { fps, frames: [], clicks: [], keys: [] };
    for (const w of windows) {
      if (w.editor) Object.assign(log, await recordEditor(w));
      else if (!logOnly) await recordClip(w);
    }
    log.data = await sceneData(S.data ?? {});
    await writeFile(logFile, JSON.stringify(log));
    if (logOnly) {
      console.log(`→ ${logFile}`);
      throw Object.assign(new Error('log only'), { done: true });
    }
  } else log = JSON.parse(await readFile(logFile, 'utf8'));

  // ================================================================ 2. overlay
  const ov = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  ov.on('console', (m) => m.type() === 'error' && errors.push(`[overlay] ${m.text()}`));
  ov.on('pageerror', (e) => errors.push(`[overlay] ${e.message}`));
  await ov.goto(`${url}film/overlay.html?scene=${sceneId}${bare ? '&bare=1' : ''}`);
  await ov.waitForFunction(() => window.__ready);
  await ov.evaluate((l) => window.__setLog(l), log);
  const list = keep ? [...keep].sort((a, b) => a - b) : [...Array(N).keys()];
  for (const [i, n] of list.entries()) {
    await ov.evaluate((T) => window.renderAt(T), n / fps);
    await ov.screenshot({ path: path.join(ovDir, `${num(n)}.png`), omitBackground: true, timeout: 120000 });
    progress('overlay', i, list.length);
  }
  console.log('');

  // ================================================================ 3. compose
  const ff = findFfmpeg();
  const color = ['-f', 'lavfi', '-i', `color=c=${PAPER}:s=1920x1080:r=${fps}:d=${keep ? 1 / fps : S.dur}`];
  if (keep) {
    for (const n of list) {
      const T = n / fps;
      const inputs = [...color];
      const chain = [];
      let last = '0:v';
      let k = 1;
      for (const w of windows) {
        const local = w.editor ? n : n - Math.round(w.T0 * fps);
        const file = path.join(w.dir, `${num(local)}.png`);
        if (T < w.T0 || T >= w.T1 || !existsSync(file)) continue;
        inputs.push('-i', file);
        chain.push(`[${last}][${k}:v]overlay=${w.at[0]}:${w.at[1]}[b${k}]`);
        last = `b${k++}`;
      }
      inputs.push('-i', path.join(ovDir, `${num(n)}.png`));
      chain.push(`[${last}][${k}:v]overlay=0:0`);
      const file = path.join(out, `preview-${T.toFixed(2)}.png`);
      await run(ff, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', chain.join(';'), '-frames:v', '1', file]);
      console.log(`→ ${file}`);
    }
  } else {
    const inputs = [...color];
    const chain = [];
    let last = '0:v';
    windows.forEach((w, j) => {
      const k = j + 1;
      inputs.push('-framerate', String(fps), '-i', path.join(w.dir, '%05d.png'));
      const T0 = w.editor ? 0 : w.T0;
      chain.push(`[${k}:v]setpts=PTS-STARTPTS+${T0}/TB[w${k}]`);
      chain.push(`[${last}][w${k}]overlay=${w.at[0]}:${w.at[1]}:enable='between(t,${w.T0},${w.T1 - 0.001})':eof_action=pass[b${k}]`);
      last = `b${k}`;
    });
    const k = windows.length + 1;
    inputs.push('-framerate', String(fps), '-i', path.join(ovDir, '%05d.png'));
    chain.push(`[${last}][${k}:v]overlay=0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`);
    const file = path.resolve('film/out', `${sceneId}.mp4`);
    const silent = path.join(out, bare ? 'bare.mp4' : 'silent.mp4');
    await run(ff, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', chain.join(';'),
      '-t', String(S.dur), '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-movflags', '+faststart', silent]);
    if (bare) {
      console.log(`→ ${silent}`);
      throw Object.assign(new Error('bare'), { done: true });
    }
    // the narrator's pieces of this sheet, then picture + sound
    const voice = path.join(out, 'narration.m4a');
    const placed = [{ scene: S, log, offset: 0 }];
    await renderNarration(ff, placePieces(placed), S.dur, voice, placeSfx(placed));
    await run(ff, ['-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', voice, '-map', '0:v', '-map', '1:a',
      '-t', String(S.dur), '-c', 'copy', '-movflags', '+faststart', file]); // full sheet length – the voice track ends at its last sound
    await windowVideos();
    console.log(`→ ${file}`);
  }
} catch (e) {
  if (!e.done) throw e;
} finally {
  await browser.close();
  await server.close();
}
console.log(errors.length ? `\nErrors (${errors.length}):\n${errors.slice(0, 20).join('\n')}` : 'Console: no errors');
