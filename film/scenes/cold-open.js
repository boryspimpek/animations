// SHEET 01 · COLD OPEN – three music videos side by side, a drum counter rolls up to the lines of code,
// and the "WRITTEN BY ME" cell gets stamped with a zero.
//
// "Three music videos, almost twenty thousand lines of code, and I didn't write a single line myself."
// Clip windows start so that the best moment of each lands inside the scene (hydrant burst, pirouette, roar).
import { WHITE, lin, easeOut, sketchRect, odometer, label, stamp } from '../draw.js';

const DUR = 8;
const W = [560, 315];
const Y = 110;
// clip starts: Pure – hydrant bursts at 11.45 s; Fix That – pirouette at 38 s; Roast – the crowd roars at 15.2 s
const clip = (i, video, from, text) => ({
  video, from, size: W, at: [60 + i * 620, Y], T0: [0.5, 0.72, 0.98][i], label: `FIG. ${i + 1} · ${text}`,
});

const COUNTER = { x: 640, y: 545, t0: 1.75, t1: 3.45 };
const CELL = { x: 1130, y: 545, w: 470, h: 160, t0: 3.7 };
const ZERO_AT = 5.55; // "single line"

export default {
  dur: DUR,
  sheet: { no: '01', title: 'COLD OPEN' },
  data: { linesOfCode: true },
  windows: [
    clip(0, '11-pure-teledysk', 7.45, 'PURE ABSURDITY'),
    clip(1, '21-fixthat-teledysk', 35.4, 'FIX THAT'),
    clip(2, '31-roast-teledysk', 13.9, 'ROAST'),
  ],
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[0, 0.4]],
  highlight: ['videos', 'code', 'single'],
  // the counter ticks faster and faster as the drums roll, the zero is stamped
  sfx: [
    ['whoosh', 0.35, 0.8],
    ...Array.from({ length: 24 }, (_, i) => ['tick', COUNTER.t0 + (COUNTER.t1 - COUNTER.t0) * Math.sqrt(i / 24), 0.55]),
    ['pop', CELL.t0, 0.5],
    ['stamp', ZERO_AT, 1],
  ],
  draw(T, { log }) {
    const loc = log.data?.linesOfCode ?? 19521;
    let svg = '';
    let html = '';
    // drum counter + caption
    html += odometer(T, { ...COUNTER, value: loc });
    html += label(T, { t0: COUNTER.t0 + 0.3, x: COUNTER.x, y: COUNTER.y + 160, text: 'LINES OF CODE', size: 26 });
    // "WRITTEN BY ME" cell, drawn like a title block field, then the stamp
    const p = easeOut(lin(T, CELL.t0, CELL.t0 + 0.5));
    if (p > 0) {
      svg += sketchRect(CELL.x, CELL.y, CELL.w, CELL.h, p, { over: 10 });
      svg += `<line x1="${CELL.x}" y1="${CELL.y + 42}" x2="${CELL.x + CELL.w * p}" y2="${CELL.y + 42}" stroke="${WHITE}" stroke-width="1.4" opacity=".8"/>`;
    }
    html += label(T, { t0: CELL.t0 + 0.2, x: CELL.x + 16, y: CELL.y + 10, text: 'WRITTEN BY ME', size: 20, anchor: 'start' });
    html += stamp(T, { t0: ZERO_AT, x: CELL.x + CELL.w / 2, y: CELL.y + 100, text: '0', size: 96, rot: -9 });
    html += label(T, { t0: ZERO_AT + 0.35, x: CELL.x + CELL.w - 16, y: CELL.y + 120, text: 'LINES', size: 18, anchor: 'end' });
    return { svg, html };
  },
};
