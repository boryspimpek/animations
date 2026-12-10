// The whole film: the sheets in order (film/sheets.js) glued together, with the narrator laid over them.
//   node film/assemble.mjs          → film/out/film.mp4 (sheets that are not rendered yet are skipped)
// Every sheet is rendered first with `npm run film -- <sheet>`; the pictures are joined (each cut to its sheet's
// length), the sound is made again
// for the whole film, so the narrator never gets cut at a sheet boundary.
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { execSync, spawn } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SHEETS } from './sheets.js';
import { placePieces, placeSfx, renderNarration } from './audio.mjs';

const ffmpeg = (() => {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    throw new Error('ffmpeg not found');
  }
})();
const run = (a) => new Promise((res, rej) => spawn(ffmpeg, a, { stdio: 'inherit' }).on('exit', (c) => (c ? rej(new Error(`ffmpeg ${c}`)) : res())));

const list = [];
let offset = 0;
for (const id of SHEETS) {
  const file = path.resolve('film/out', id, 'silent.mp4');
  const src = path.resolve('film/scenes', `${id}.js`);
  if (!existsSync(src) || !existsSync(file)) {
    console.log(`  – ${id}: not rendered, skipped`);
    continue;
  }
  const scene = (await import(pathToFileURL(src).href)).default;
  const log = JSON.parse(readFileSync(path.resolve('film/out', id, 'log.json'), 'utf8'));
  list.push({ id, file, scene, log, offset });
  console.log(`  ${id.padEnd(18)} ${offset.toFixed(2).padStart(7)} s  (+${scene.dur} s)`);
  offset += scene.dur;
}
const out = path.resolve('film/out');
const concat = path.join(out, 'film-list.txt');
// outpoint: a sheet may have been made shorter after its picture was rendered
await writeFile(concat, list.map((s) => `file '${s.file.replace(/\\/g, '/')}'\noutpoint ${s.scene.dur}`).join('\n'));
const voice = path.join(out, 'film-narration.m4a');
await renderNarration(ffmpeg, placePieces(list), offset, voice, placeSfx(list), { music: true });
const file = path.join(out, 'film.mp4');
await run(['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concat, '-i', voice,
  '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-tune', 'animation',
  '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-t', String(offset), '-movflags', '+faststart', file]);
console.log(`→ ${file}  (${Math.floor(offset / 60)}:${String(Math.round(offset % 60)).padStart(2, '0')})`);
