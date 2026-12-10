// SHEET 03 · DRIVEN BY THE AUDIO
// Part A (on paper): the real waveform of Pure Absurdity is drawn, beats drop onto it, the sung words land in
// their places, then a playhead sweeps through and everything lights up as it passes.
// Part B: three clips cut one after another, each with a beat strip below (playhead in the middle, the beats
// scroll past and flash on the playhead): the cat on the roofs, the windows, the fire hydrant (ON CUE stamp).
import { WHITE, YELLOW, CORAL, lin, easeOut, easeInOut, label, stamp } from '../draw.js';

const DUR = 19;
const AUDIO = 'public/assets/pure-absurdity/pure-absurdity.mp3';
const WAVE = { from: 11.5, to: 21.5, x: 120, y: 470, w: 1680, h: 150, n: 840 };
const BEATS_AT = 3.35; // beats drop in (word "beat")
const WORDS_AT = 4.0; // words land (word "lyric")
const SWEEP = [5.7, 7.6]; // playhead runs through ("so the whole city reacts to the music")
const PART_A_OUT = [7.6, 8.05];

const CLIP = { at: [320, 40], size: [1280, 720] };
const STRIP = { x: 320, y: 800, w: 1280, h: 56, span: 6 }; // span = seconds of song across the strip
const HYDRANT_BURST = 11.4505; // moment "hydrant bursts" in the video
const clips = [
  { T0: 8.0, T1: 11.5, from: 8.2, label: 'FIG. 3A · A CAT ON THE ROOFS' },
  { T0: 11.5, T1: 14.5, from: 45.0, label: 'FIG. 3B · WINDOWS' },
  { T0: 14.5, T1: DUR, from: 10.3, label: 'FIG. 3C · FIRE HYDRANT' },
];

const xOf = (t) => WAVE.x + ((t - WAVE.from) / (WAVE.to - WAVE.from)) * WAVE.w;
/** stagger left → right: thing at x appears during [t0, t0 + spread] */
const staggerAt = (x, t0, spread) => t0 + ((x - WAVE.x) / WAVE.w) * spread;

function partA(T, data) {
  const fade = 1 - easeInOut(lin(T, ...PART_A_OUT));
  if (fade <= 0 || !data?.waveform) return { svg: '', html: '' };
  let svg = `<g opacity="${fade}">`;
  let html = '';
  const { peaks } = data.waveform;
  const bw = WAVE.w / peaks.length;
  const shown = easeInOut(lin(T, 0.3, 1.9));
  const sweepX = WAVE.x + WAVE.w * easeInOut(lin(T, ...SWEEP));
  const sweeping = T >= SWEEP[0];
  // waveform bars (mirrored around the centre line)
  let d = '';
  let lit = '';
  peaks.forEach((p, i) => {
    const x = WAVE.x + i * bw;
    if (x > WAVE.x + WAVE.w * shown) return;
    const h = Math.max(1, p * WAVE.h);
    const seg = `M${x.toFixed(1)} ${(WAVE.y - h).toFixed(1)}V${(WAVE.y + h).toFixed(1)}`;
    if (sweeping && x <= sweepX) lit += seg;
    else d += seg;
  });
  svg += `<path d="${d}" stroke="${WHITE}" stroke-width="${bw * 0.7}" opacity=".85"/>`;
  if (lit) svg += `<path d="${lit}" stroke="${YELLOW}" stroke-width="${bw * 0.7}"/>`;
  svg += `<line x1="${WAVE.x}" y1="${WAVE.y}" x2="${WAVE.x + WAVE.w * shown}" y2="${WAVE.y}" stroke="${WHITE}" stroke-width="1" opacity=".5"/>`;

  // beats: fall onto the waveform, every 4th longer with its bar number
  const beats = (data.timings?.beats ?? []).filter((b) => b >= WAVE.from && b <= WAVE.to);
  const firstBeat = (data.timings?.beats ?? []).findIndex((b) => b >= WAVE.from);
  beats.forEach((b, i) => {
    const x = xOf(b);
    const t0 = staggerAt(x, BEATS_AT, 0.9);
    const u = easeOut(lin(T, t0, t0 + 0.25));
    if (u <= 0) return;
    const bar = (firstBeat + i) % 4 === 0;
    const len = bar ? 200 : 170;
    const drop = (1 - u) * -90;
    const flash = sweeping ? Math.exp(-Math.max(0, (sweepX - x) / 30)) * (sweepX >= x ? 1 : 0) : 0;
    svg += `<line x1="${x}" y1="${WAVE.y - len + drop}" x2="${x}" y2="${WAVE.y + len + drop}" stroke="${YELLOW}" stroke-width="${bar ? 2.6 : 1.4}" opacity="${u * (0.55 + 0.45 * flash)}"/>`;
    if (bar) svg += `<text x="${x}" y="${WAVE.y + len + 26 + drop}" fill="${YELLOW}" opacity="${u}" font-size="17" font-weight="700" text-anchor="middle" font-family="Bahnschrift">${(firstBeat + i) / 4 + 1}</text>`;
    if (flash > 0.05) svg += `<circle cx="${x}" cy="${WAVE.y}" r="${10 + 30 * (1 - flash)}" fill="none" stroke="${YELLOW}" stroke-width="3" opacity="${flash}"/>`;
  });

  // words: land above the waveform at their sung time, three rows so they don't collide; a bracket shows the length
  const words = (data.timings?.words ?? []).filter((w) => w.start >= WAVE.from && w.end <= WAVE.to);
  words.forEach((w, i) => {
    const x = xOf(w.start);
    const x2 = xOf(w.end);
    const t0 = staggerAt(x, WORDS_AT, 0.9);
    const u = easeOut(lin(T, t0, t0 + 0.3));
    if (u <= 0) return;
    const row = i % 3;
    const y = WAVE.y - 245 - row * 34;
    const passed = sweeping && sweepX >= x;
    const col = passed ? YELLOW : WHITE;
    svg += `<path d="M${x} ${y + 10}V${y + 16}H${x2}V${y + 10}" fill="none" stroke="${col}" stroke-width="1.5" opacity="${u * 0.8}"/>`;
    svg += `<line x1="${x}" y1="${y + 16}" x2="${x}" y2="${WAVE.y - 120}" stroke="${col}" stroke-width="1" stroke-dasharray="2 4" opacity="${u * 0.45}"/>`;
    html += `<div style="position:absolute;left:${x}px;top:${y - 20 + (1 - u) * -14}px;opacity:${u * fade};font:700 22px Bahnschrift;letter-spacing:.04em;text-transform:uppercase;color:${col};white-space:nowrap">${w.w}</div>`;
  });

  if (sweeping && T <= SWEEP[1] + 0.2)
    svg += `<line x1="${sweepX}" y1="${WAVE.y - 360}" x2="${sweepX}" y2="${WAVE.y + 230}" stroke="${CORAL}" stroke-width="3"/>`;
  svg += '</g>';
  html += label(T, { t0: WORDS_AT, x: WAVE.x, y: WAVE.y - 380, text: 'WORDS · WHEN EACH ONE IS SUNG', size: 20, anchor: 'start', out: PART_A_OUT[0] });
  html += label(T, { t0: BEATS_AT, x: WAVE.x, y: WAVE.y + 240, text: 'BEATS', size: 20, color: YELLOW, anchor: 'start', out: PART_A_OUT[0] });
  html += label(T, { t0: 0.6, x: WAVE.x + WAVE.w, y: WAVE.y + 240, text: `PURE ABSURDITY · ${WAVE.from}–${WAVE.to} S`, size: 18, anchor: 'end', out: PART_A_OUT[0] });
  return { svg, html };
}

/** beat strip under the clip: the song scrolls right → left, the playhead stays in the middle */
function beatStrip(T, data) {
  const c = clips.find((k) => T >= k.T0 && T < k.T1);
  if (!c || !data?.timings) return '';
  const t = c.from + (T - c.T0);
  const appear = easeOut(lin(T, clips[0].T0 + 0.3, clips[0].T0 + 0.8));
  const cx = STRIP.x + STRIP.w / 2;
  const px = STRIP.w / STRIP.span;
  let s = `<g opacity="${appear}">`;
  s += `<rect x="${STRIP.x}" y="${STRIP.y}" width="${STRIP.w}" height="${STRIP.h}" fill="rgba(9,24,50,.55)" stroke="${WHITE}" stroke-width="1.4"/>`;
  let pulse = 0;
  data.timings.beats.forEach((b, i) => {
    const x = cx + (b - t) * px;
    if (x < STRIP.x + 2 || x > STRIP.x + STRIP.w - 2) return;
    const since = t - b;
    const hit = since >= 0 ? Math.exp(-since * 7) : 0;
    pulse = Math.max(pulse, hit);
    const bar = i % 4 === 0;
    s += `<line x1="${x}" y1="${STRIP.y + 8}" x2="${x}" y2="${STRIP.y + STRIP.h - 8}" stroke="${hit > 0.05 ? YELLOW : WHITE}" stroke-width="${bar ? 3 : 1.6}" opacity="${0.55 + 0.45 * hit}"/>`;
  });
  s += `<line x1="${cx}" y1="${STRIP.y - 10}" x2="${cx}" y2="${STRIP.y + STRIP.h + 10}" stroke="${CORAL}" stroke-width="3"/>`;
  s += `<circle cx="${cx}" cy="${STRIP.y + STRIP.h / 2}" r="${8 + 22 * pulse}" fill="${YELLOW}" opacity="${0.15 + 0.6 * pulse}"/>`;
  s += '</g>';
  return s;
}

// sound: the waveform sweeps in, a tick for every beat as it drops, whooshes on the cuts, the stamp on the burst
const sfx = (log) => {
  const beats = (log?.data?.timings?.beats ?? []).filter((b) => b >= WAVE.from && b <= WAVE.to);
  return [
    ['whoosh', 0.3, 0.6],
    ...beats.map((b) => ['tick', staggerAt(xOf(b), BEATS_AT, 0.9), 0.6]),
    ['whoosh', WORDS_AT - 0.1, 0.35],
    ['whoosh', clips[0].T0 - 0.15, 0.8],
    ...clips.slice(1).map((c) => ['whoosh', c.T0 - 0.2, 0.5]),
    ['stamp', clips[2].T0 + (HYDRANT_BURST - clips[2].from) + 0.1, 1],
  ];
};

export default {
  sfx,
  dur: DUR,
  sheet: { no: '03', title: 'DRIVEN BY THE AUDIO' },
  data: {
    waveform: { audio: AUDIO, from: WAVE.from, to: WAVE.to, n: WAVE.n },
    timings: 'pure-absurdity',
  },
  windows: clips.map((c, i) => ({
    video: '11-pure-teledysk',
    from: c.from,
    T0: c.T0,
    T1: c.T1,
    ...CLIP,
    label: c.label,
    frameIn: i === 0 ? [7.7, 8.2] : [c.T0 - 0.01, c.T0],
    reveal: i === 0 ? [8.0, 8.5] : [c.T0 - 0.001, c.T0],
    conceal: null,
  })),
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[4, 0.3], [5, 3.0], [6, 8.3, 0, 8], [6, 11.6, 9, 14], [6, 14.6, 15]],
  highlight: ['audio', 'beat', 'lyric', 'music', 'drums', 'cue'],
  draw(T, { log }) {
    const a = partA(T, log.data);
    let svg = a.svg + beatStrip(T, log.data);
    let html = a.html;
    html += label(T, { t0: 8.4, x: STRIP.x, y: STRIP.y + STRIP.h + 12, text: 'BEATS', size: 18, color: YELLOW, anchor: 'start' });
    html += label(T, { t0: 8.4, x: STRIP.x + STRIP.w, y: STRIP.y + STRIP.h + 12, text: 'PLAYHEAD ▲ NOW', size: 18, anchor: 'end' });
    const h = clips[2];
    const burstT = h.T0 + (HYDRANT_BURST - h.from);
    html += stamp(T, { t0: burstT, x: CLIP.at[0] + 980, y: CLIP.at[1] + 150, text: 'ON CUE', size: 84, rot: -7 });
    return { svg, html };
  },
};
