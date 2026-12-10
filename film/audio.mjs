// Narrator audio for the film: cut the pieces out of the voice file and lay them on the film's time line.
// Used by film.mjs (one sheet) and assemble.mjs (the whole film).
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { MUSIC, NARRATION, SFX_DIR, parseTimings, scenePieces, sceneSfx } from './narration.js';

export const timings = () => parseTimings(readFileSync(path.resolve(NARRATION.timings), 'utf8'));

/** pieces of every scene with a global offset: [{ src: [a, b], at }] */
export function placePieces(list) {
  const T = timings();
  return list.flatMap(({ scene, offset }) => scenePieces(scene, T).map((p) => ({ src: p.src, at: offset + p.at })));
}

/** sound effects of every scene with a global offset: [{ name, at, gain }] */
export function placeSfx(list) {
  return list.flatMap(({ scene, log, offset }) => sceneSfx(scene, log).map((x) => ({ ...x, at: offset + x.at })));
}

/** loudness of the effects under the voice (1 = as loud as the narrator) */
export const SFX_LEVEL = 0.8;

/**
 * one audio file (AAC in .m4a) of the given length: every piece cut from the voice file with 10 ms fades
 * (the cuts sit in the silences between words), delayed to its place, plus the sound effects
 */
export function renderNarration(ffmpeg, pieces, dur, file, sfx = [], { music = false } = {}) {
  const names = [...new Set(sfx.map((x) => x.name))];
  const parts = pieces.map((p, i) => {
    const len = p.src[1] - p.src[0];
    const ms = Math.max(0, Math.round(p.at * 1000));
    return `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=${p.src[0].toFixed(3)}:${p.src[1].toFixed(3)},asetpts=PTS-STARTPTS,` +
      `afade=t=in:d=0.01,afade=t=out:st=${(len - 0.03).toFixed(3)}:d=0.03,adelay=${ms}|${ms}[p${i}]`;
  });
  // every effect file is one input, split into as many copies as it is used
  names.forEach((n, k) => {
    const uses = sfx.filter((x) => x.name === n);
    parts.push(`[${k + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=${uses.length}${uses.map((_, j) => `[s${k}_${j}]`).join('')}`);
    uses.forEach((x, j) => {
      const ms = Math.max(0, Math.round(x.at * 1000));
      parts.push(`[s${k}_${j}]volume=${(SFX_LEVEL * x.gain).toFixed(3)},adelay=${ms}|${ms}[x${k}_${j}]`);
    });
  });
  const labels = [...pieces.map((_, i) => `[p${i}]`), ...names.flatMap((n, k) => sfx.filter((x) => x.name === n).map((_, j) => `[x${k}_${j}]`))];
  if (music) {
    parts.push(`[${names.length + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${dur},volume=${MUSIC.gain},` +
      `afade=t=out:st=${Math.max(0, dur - MUSIC.fade)}:d=${MUSIC.fade}[music]`);
    labels.push('[music]');
  }
  const mix = labels.length
    ? `${parts.join(';')};${labels.join('')}amix=inputs=${labels.length}:normalize=0,apad,atrim=0:${dur}[out]`
    : `anullsrc=r=48000:cl=stereo,atrim=0:${dur}[out]`;
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.resolve(NARRATION.audio),
    ...names.flatMap((n) => ['-i', path.resolve(SFX_DIR, `${n}.wav`)]),
    ...(music ? ['-i', path.resolve(MUSIC.file)] : []),
    '-filter_complex', mix, '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '256k', file];
  return new Promise((res, rej) => {
    const p = spawn(ffmpeg, args, { stdio: 'inherit' });
    p.on('exit', (c) => (c ? rej(new Error(`ffmpeg ${c}`)) : res(file)));
  });
}
