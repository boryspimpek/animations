// The vertical (9:16) version of the "how it works" film for Instagram Reels / Shorts.
//   node film/vertical.mjs              → film/out/film-vertical.mp4 (1080 × 1920, 30 fps)
//   node film/vertical.mjs --preview 3,40,80   → single frames film/out/vertical/preview-<t>.png
// Sheets and crops: film/vertical.js. Each sheet's picture without captions and title block is made first
// (npm run film -- <sheet> --bare → film/out/<sheet>/bare.mp4; done here when it is missing), then the vertical frame
// (film/vertical.html: paper, captions, title block) is drawn for every frame and laid over the cropped pictures.
// The sound – narrator, effects, music – is made again for the whole film, as in assemble.mjs.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { VERTICAL, VFRAME, picHeight } from './vertical.js';
import { NARRATION, parseTimings, sceneWords } from './narration.js';
import { placePieces, placeSfx, renderNarration } from './audio.mjs';

const args = process.argv.slice(2);
const pi = args.indexOf('--preview');
const preview = pi >= 0 ? args[pi + 1].split(',').map(Number) : null;
const FPS = 30;
const ffmpeg = 'ffmpeg';
try {
  execSync('ffmpeg -version', { stdio: 'ignore' });
} catch {
  throw new Error('ffmpeg not found');
}
const run = (exe, a) => new Promise((res, rej) => spawn(exe, a, { stdio: 'inherit' }).on('exit', (c) => (c ? rej(new Error(`${exe} ${c}`)) : res())));

// ---------------------------------------------------------------- the sheets, with their film offsets
const T = parseTimings(readFileSync(NARRATION.timings, 'utf8'));
const list = [];
let offset = 0;
for (const v of VERTICAL) {
  const scene = (await import(pathToFileURL(path.resolve('film/scenes', `${v.id}.js`)).href)).default;
  const dir = path.resolve('film/out', v.id);
  if (!existsSync(path.join(dir, 'log.json'))) throw new Error(`${v.id}: render the sheet first (npm run film -- ${v.id})`);
  const bare = path.join(dir, 'bare.mp4');
  if (!preview && !existsSync(bare)) await run(process.execPath, ['film/film.mjs', v.id, '--bare']);
  const log = JSON.parse(readFileSync(path.join(dir, 'log.json'), 'utf8'));
  list.push({ ...v, scene, log, offset, bare, dur: scene.dur });
  console.log(`  ${v.id.padEnd(18)} ${offset.toFixed(2).padStart(7)} s  (+${scene.dur} s)`);
  offset += scene.dur;
}
const total = offset;
const words = list.flatMap((s) => sceneWords(s.scene, T).map(([w, t, e]) => [w, t + s.offset, e + s.offset]));
const plan = { sheets: list.map((s) => ({ id: s.id, offset: s.offset, dur: s.dur, crop: s.crop, sheet: s.scene.sheet })), words };

// ---------------------------------------------------------------- the vertical frame, every frame as a PNG
const out = path.resolve('film/out/vertical');
const frames = path.join(out, 'frames');
await mkdir(frames, { recursive: true });
const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VFRAME.w, height: VFRAME.h } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${server.resolvedUrls.local[0]}film/vertical.html`);
await page.waitForFunction(() => window.__ready);
await page.evaluate((p) => window.__setup(p), plan);
const N = Math.round(total * FPS);
const want = preview ? preview.map((t) => Math.round(t * FPS)) : [...Array(N).keys()];
for (const [i, n] of want.entries()) {
  await page.evaluate((t) => window.renderAt(t), n / FPS);
  await page.screenshot({ path: path.join(frames, `${String(n).padStart(5, '0')}.png`), omitBackground: true });
  if (n % FPS === 0 || i === want.length - 1) process.stdout.write(`\r  frame: ${(((i + 1) * 100) / want.length).toFixed(0).padStart(3)}%  `);
}
console.log('');
await browser.close();
await server.close();
if (errors.length) console.log(`Errors:\n${errors.slice(0, 10).join('\n')}`);

// ---------------------------------------------------------------- the pictures, cropped and placed
const place = (s, k) => {
  const [x, y, w, h] = s.crop;
  return `[${k}:v]crop=${w}:${h}:${x}:${y},scale=${VFRAME.w}:${picHeight(s.crop)}:flags=lanczos,` +
    `pad=${VFRAME.w}:${VFRAME.h}:0:${VFRAME.top}:color=${VFRAME.paper.replace('#', '0x')},setsar=1,fps=${FPS}`;
};
if (preview) {
  for (const t of preview) {
    const n = Math.round(t * FPS);
    const s = list.find((q) => t >= q.offset && t < q.offset + q.dur) ?? list.at(-1);
    const local = (t - s.offset).toFixed(3);
    const src = existsSync(s.bare) ? s.bare : path.join(path.dirname(s.bare), 'silent.mp4');
    const file = path.join(out, `preview-${t}.png`);
    await run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', local, '-i', src,
      '-i', path.join(frames, `${String(n).padStart(5, '0')}.png`),
      '-filter_complex', `${place(s, 0)}[b];[b][1:v]overlay=0:0`, '-frames:v', '1', file]);
    console.log(`→ ${file}`);
  }
  process.exit(0);
}
const inputs = list.flatMap((s) => ['-t', String(s.dur), '-i', s.bare]);
const chain = list.map((s, k) => `${place(s, k)},trim=duration=${s.dur},setpts=PTS-STARTPTS[v${k}]`);
chain.push(`${list.map((_, k) => `[v${k}]`).join('')}concat=n=${list.length}:v=1:a=0[base]`);
const fk = list.length;
chain.push(`[base][${fk}:v]overlay=0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`);
const voice = path.join(out, 'narration.m4a');
await renderNarration(ffmpeg, placePieces(list), total, voice, placeSfx(list), { music: true });
const file = path.resolve('film/out/film-vertical.mp4');
await run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-framerate', String(FPS), '-i', path.join(frames, '%05d.png'),
  '-i', voice, '-filter_complex', chain.join(';'), '-map', '[v]', '-map', `${fk + 1}:a`, '-c:a', 'copy',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-tune', 'animation', '-profile:v', 'high',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-t', String(total), '-movflags', '+faststart', file]);
await rm(frames, { recursive: true, force: true });
console.log(`→ ${file}  (${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')})`);
