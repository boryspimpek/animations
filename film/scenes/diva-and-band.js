// SHEET 04 · THE DIVA AND THE BAND – three Fix That clips, each with its own data drawn beside the frame:
// the vocal level next to the singing diva, the piano roll next to the player piano, the brass levels next to the horns.
//
// "There's a diva with an old TV for a head whose screen ripples as she sings. The player piano actually plays
//  the notes pulled from the track, and the brass section only shows up when you can hear horns in the mix."
import { WHITE, YELLOW, CORAL, INK, FONT, clamp, lin, easeOut, label, arrowHead } from '../draw.js';

const DUR = 15.5;
const VIDEO = '21-fixthat-teledysk';
const FRAME = { at: [100, 70], size: [1120, 630] };
const PANEL = { x: 1300, y: 110, w: 520, h: 520 };
// the camera for the piano and the brass: one fixed shot each, only in this recording
const shot = (pos, look, fov) => (os) => ({ ...os, kamera: [{ t: 0, pos, look, fov, move: 'stop' }] });
// the brass shot is lit up only in this recording: more stage wash, less vignette
const brighter = (u) => ({ ...u, swiatlo: { ...u.swiatlo, 'params.plama': 240, 'params.reflektory': 260 }, 'obraz.klub': { ...u['obraz.klub'], winieta: 0.35 } });
// a clip can have several shots (parts); the panel beside it runs over the whole clip
const CLIPS = [
  { T0: 0, T1: 5.2, label: 'FIG. 4A · THE DIVA', panel: 'voice',
    parts: [
      { T0: 0, T1: 2.7, from: 11.75 }, // the diva from the front, wide
      { T0: 2.7, T1: 5.2, from: 28.5 }, // close-up of the screen-head ("ripples")
    ] },
  { T0: 5.2, T1: 10.2, from: 1.0, label: 'FIG. 4B · THE PLAYER PIANO', panel: 'piano',
    data: { 'fix-that/dane/os.json': shot([-3.386, 1.15, 2.079], [-4.252, 0.92, 1.203], 32) } },
  // lyrics cards off here (a full-frame card covers the stage then); the section plays "very loud" from 37.45 s on (brass track of the timeline)
  { T0: 10.2, T1: DUR, from: 42.0, video: `${VIDEO}?napisy=0`, label: 'FIG. 4C · THE BRASS SECTION', panel: 'brass',
    data: {
      'fix-that/dane/os.json': shot([0.35, 1.55, 1.75], [1.45, 1.32, -1.45], 21),
      'fix-that/dane/ustawienia.json': brighter,
    } },
];
for (const c of CLIPS) c.parts ??= [{ T0: c.T0, T1: c.T1, from: c.from }];
const clipAt = (T) => CLIPS.find((c) => T >= c.T0 && T < c.T1) ?? CLIPS[CLIPS.length - 1];
const songT = (c, T) => {
  const p = c.parts.find((q) => T >= q.T0 && T < q.T1) ?? c.parts[c.parts.length - 1];
  return p.from + (T - p.T0);
};

function panelFrame(T, c, title, sub) {
  const a = easeOut(lin(T, c.T0 + 0.15, c.T0 + 0.55));
  let html = label(T, { t0: c.T0 + 0.15, x: PANEL.x, y: PANEL.y - 44, text: title, size: 24, color: YELLOW, anchor: 'start', out: c.T1 - 0.3 });
  html += label(T, { t0: c.T0 + 0.3, x: PANEL.x, y: PANEL.y + PANEL.h + 18, text: sub, size: 18, anchor: 'start', out: c.T1 - 0.3 });
  const svg = `<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" fill="${INK}" fill-opacity="${0.55 * a}"
    stroke="${WHITE}" stroke-opacity="${0.8 * a}" stroke-width="2"/>`;
  return { svg, html, a };
}

// A. the vocal level, scrolling: the last 3 seconds up to now, mirrored like a waveform
function voice(T, c, wokal) {
  const { svg: box, html, a } = panelFrame(T, c, 'VOICE  →  SCREEN', 'VOCAL LEVEL · FROM THE ISOLATED VOICE TRACK');
  let svg = box;
  if (!wokal) return { svg, html };
  const t = songT(c, T);
  const span = 3;
  const cy = PANEL.y + PANEL.h / 2;
  const n = 60;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const tt = t - span + (i / n) * span;
    // the envelope is compressed (most of the singing sits near the top) – a power curve brings back the shape
    const v = ((wokal.data[Math.max(0, Math.round(tt * wokal.fps))] ?? 0) / 255) ** 3 * 0.9;
    const x = PANEL.x + 20 + (i / n) * (PANEL.w - 40);
    const h = Math.max(1.5, v * (PANEL.h / 2 - 40));
    d += `M${x.toFixed(1)} ${(cy - h).toFixed(1)}V${(cy + h).toFixed(1)}`;
  }
  svg += `<path d="${d}" stroke="${YELLOW}" stroke-width="5" stroke-linecap="round" opacity="${a}"/>`;
  svg += `<line x1="${PANEL.x + PANEL.w - 20}" y1="${PANEL.y + 20}" x2="${PANEL.x + PANEL.w - 20}" y2="${PANEL.y + PANEL.h - 20}" stroke="${CORAL}" stroke-width="3" opacity="${a}"/>`;
  // the arrow from the voice to the screen-head
  const p = easeOut(lin(T, c.T0 + 1.0, c.T0 + 1.5));
  if (p > 0) {
    const x0 = PANEL.x - 16;
    const x1 = x0 - 120 * p;
    svg += `<line x1="${x0}" y1="${cy}" x2="${x1}" y2="${cy}" stroke="${YELLOW}" stroke-width="4" stroke-linecap="round"/>` + arrowHead(x1, cy, Math.PI, 16, YELLOW);
  }
  return { svg, html };
}

// B. the piano roll: notes from the track scroll right to left, the ones being played light up at the line
function piano(T, c, pianino) {
  const { svg: box, html, a } = panelFrame(T, c, 'NOTES FROM THE TRACK', 'PIANO NOTES · PULLED FROM THE SONG');
  let svg = box;
  if (!pianino) return { svg, html };
  const t = songT(c, T);
  const past = 1.2;
  const ahead = 2.4;
  const now = PANEL.x + 20 + ((PANEL.w - 40) * past) / (past + ahead);
  const X = (tt) => now + ((tt - t) / (past + ahead)) * (PANEL.w - 40);
  const Y = (pitch) => PANEL.y + PANEL.h - 24 - ((pitch - 24) / (100 - 24)) * (PANEL.h - 48);
  for (const [t0, pitch, dur] of pianino.notes) {
    if (t0 > t + ahead || t0 + dur < t - past) continue;
    const x0 = Math.max(PANEL.x + 20, X(t0));
    const x1 = Math.min(PANEL.x + PANEL.w - 20, X(t0 + dur));
    if (x1 <= x0) continue;
    const on = t >= t0 && t <= t0 + Math.min(dur, 0.35);
    svg += `<rect x="${x0.toFixed(1)}" y="${(Y(pitch) - 4).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="8" rx="3"
      fill="${on ? YELLOW : WHITE}" opacity="${a * (on ? 1 : t0 < t ? 0.35 : 0.75)}"/>`;
  }
  svg += `<line x1="${now}" y1="${PANEL.y + 12}" x2="${now}" y2="${PANEL.y + PANEL.h - 12}" stroke="${CORAL}" stroke-width="3" opacity="${a}"/>`;
  return { svg, html };
}

// C. three level bars from the brass analysis; the instrument lifts its bell when its bar goes up
const HORNS = [['trabka', 'TRUMPET'], ['saks', 'SAX'], ['puzon', 'TROMBONE']];
// how hard the section plays (the brass track on the timeline): normal / loud / very loud
const POWER = { normal: 0.25, mocno: 0.65, bardzo: 1 };
function brass(T, c, dety, os) {
  const { svg: box, html: h0, a } = panelFrame(T, c, 'HORNS IN THE MIX', 'BRASS LEVELS · MEASURED IN THE SONG');
  let svg = box;
  let html = h0;
  if (!dety) return { svg, html };
  const t = songT(c, T);
  const marks = os?.stan?.dety?.znaczniki ?? [];
  const power = POWER[[...marks].reverse().find((m) => m.t <= t)?.wartosc ?? 'normal'] ?? 0.25;
  const bw = 110;
  const gap = (PANEL.w - 3 * bw) / 4;
  HORNS.forEach(([key, name], i) => {
    const arr = dety.act[key];
    // a short peak hold so the bars read on screen
    let v = 0;
    for (let k = 0; k < 5; k++) v = Math.max(v, (arr[Math.round((t - k / 30) * dety.fps)] ?? 0) * (1 - k * 0.15));
    v = clamp(v * power);
    const x = PANEL.x + gap + i * (bw + gap);
    const hMax = PANEL.h - 90;
    const h = v * hMax;
    const y = PANEL.y + 30 + hMax - h;
    svg += `<rect x="${x}" y="${PANEL.y + 30}" width="${bw}" height="${hMax}" fill="none" stroke="${WHITE}" stroke-opacity="${0.4 * a}" stroke-width="1.5"/>`;
    svg += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${v > 0.55 ? YELLOW : WHITE}" opacity="${a * (0.45 + 0.55 * v)}"/>`;
    html += label(T, { t0: c.T0 + 0.3, x: x + bw / 2, y: PANEL.y + PANEL.h - 48, text: name, size: 18, out: c.T1 - 0.3 });
  });
  return { svg, html };
}

export default {
  dur: DUR,
  sheet: { no: '04', title: 'THE DIVA AND THE BAND' },
  data: { json: { wokal: 'fix-that/dane/wokal.json', pianino: 'fix-that/dane/pianino.json', dety: 'fix-that/dane/dety.json', os: 'fix-that/dane/os.json' } },
  windows: CLIPS.flatMap((c, i) =>
    c.parts.map((p, j) => ({
      video: c.video ?? VIDEO, from: p.from, T0: p.T0, T1: p.T1, size: FRAME.size, at: FRAME.at, label: c.label, data: c.data,
      // a later shot of the same clip: frame and caption are already there (no new fade)
      frameIn: i === 0 && j === 0 ? [0, 0.5] : j > 0 ? [p.T0 - 1, p.T0 - 0.99] : [p.T0 - 0.01, p.T0],
      reveal: i === 0 && j === 0 ? [0.2, 0.8] : [p.T0 - 0.001, p.T0],
      conceal: null,
    })),
  ),
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[7, 0.3], [8, 5.4, 0, 10], [8, 10.3, 11]],
  highlight: ['diva', 'tv', 'ripples', 'piano', 'notes', 'brass', 'horns', 'mix'],
  sfx: [['whoosh', 0.1, 0.8], ...CLIPS.slice(1).map((c) => ['whoosh', c.T0 - 0.2, 0.55]), ['whoosh', 2.55, 0.3]],
  draw(T, { log }) {
    const j = log.data?.json ?? {};
    const c = clipAt(T);
    const r = c.panel === 'voice' ? voice(T, c, j.wokal) : c.panel === 'piano' ? piano(T, c, j.pianino) : brass(T, c, j.dety, j.os);
    return r;
  },
};
