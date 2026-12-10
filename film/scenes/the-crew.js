// SHEET 02 · THE CREW – an org chart (DIRECTOR: ME, the whole crew: CLAUDE), a grid of his real check
// screenshots with one mistake found and fixed, then the notes loop with real notes and a revision counter.
//
// "I basically acted as the director, and Claude was my entire crew. I'd tell him what I wanted to see, he'd build
//  the scene, take screenshots of his own frames to spot mistakes, and fix them before I even looked at it.
//  Then I'd watch the render, give notes, and we'd go back and forth until it looked right."
import { WHITE, YELLOW, CORAL, INK, FONT, clamp, lin, easeOut, easeInOut, backOut, label, line, sketchRect, arrowHead } from '../draw.js';

const DUR = 20.5; // ends when the dot has gone round for the fourth note
// real snapshots Claude took while building the videos (.snapshots); the chalkboard one is the "mistake"
const SNAPS = [
  '02-teledysk-t0.6.png', '02-teledysk-t17.5.png', '02-teledysk-t40.5.png', '02-teledysk-t48.png',
  '02-teledysk_styl_blueprint-t47.png', '22-fixthat-klub_kam_intro_muzyka_0-t16.9.png', '04-warsztat-gagi_gag_kot_styl_komiks-t3.25.png', '21-fixthat-postac_ruch_kankan_muzyka_0-t13.48.png',
  '21-fixthat-teledysk-t19.5.png', '21-fixthat-teledysk-t40.png', '21-fixthat-teledysk-t66.5.png', '22-fixthat-klub_kam_diwa-t10.5.png',
  '21-fixthat-teledysk-t15.png', // [12] the fix: the terminal
].map((f) => `.snapshots/${f}`);
const BAD = 5; // the chalkboard → fixed: the terminal from the finished video
const NOTES = [
  'Hold the shot here – people need time to look.',
  'The brass should stay in one line. Nothing sticking out.',
  'Too much at once.',
  'Make it a terminal, not a chalkboard.',
];

// timing (seconds of this sheet)
const CHART = { t0: 0.3, crew: 3.1, claude: 3.9, out: 6.0 };
const GRID = { t0: 7.4, step: 0.09, bad: 10.0, fix: 11.1, eye: 11.6, out: 13.6 };
const LOOP = { t0: 14.0, notes: [15.8, 17.0, 18.2, 19.4], out: DUR };

// ---------------------------------------------------------------- 1. org chart
function chart(T) {
  let svg = '';
  let html = '';
  const f = 1 - easeInOut(lin(T, CHART.out - 0.5, CHART.out));
  if (f <= 0 || T < CHART.t0) return { svg, html };
  const box = (x, y, w, h, t0, title, name, accent) => {
    const p = easeOut(lin(T, t0, t0 + 0.45));
    if (p <= 0) return;
    svg += `<g opacity="${f}">${sketchRect(x, y, w, h, p, { over: 8, attrs: `stroke="${accent ?? WHITE}" stroke-width="2.4" stroke-linecap="round"` })}</g>`;
    html += `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;flex-direction:column;justify-content:center;
      align-items:center;opacity:${f * clamp(p * 2 - 0.6)};color:${WHITE};font:700 ${h > 100 ? 22 : 19}px ${FONT};letter-spacing:.16em">
      ${title}${name ? `<div style="margin-top:6px;color:${YELLOW};font:800 ${h > 100 ? 48 : 30}px ${FONT};letter-spacing:.06em">${name}</div>` : ''}</div>`;
  };
  box(760, 110, 400, 140, CHART.t0, 'DIRECTOR', 'ME');
  const jobs = ['SET DESIGN', 'CAMERA', 'LIGHTING', 'ANIMATION', 'EDITING', 'QA'];
  const bw = 236;
  const gap = 28;
  const x0 = 960 - (jobs.length * bw + (jobs.length - 1) * gap) / 2;
  const y = 470;
  // the lines from the director down to every job
  const l = easeOut(lin(T, CHART.crew - 0.35, CHART.crew));
  if (l > 0) {
    svg += `<g opacity="${f}">${line(960, 250, 960, 250 + 110 * l, 1, `stroke="${WHITE}" stroke-width="2"`)}`;
    svg += line(960 + (x0 + bw / 2 - 960) * l, 360, 960 + (960 - x0 - bw / 2) * l, 360, 1, `stroke="${WHITE}" stroke-width="2"`) + '</g>';
  }
  jobs.forEach((j, i) => {
    const x = x0 + i * (bw + gap);
    const t0 = CHART.crew + i * 0.08;
    const p = easeOut(lin(T, t0 - 0.1, t0 + 0.15));
    if (p > 0) svg += `<g opacity="${f}">${line(x + bw / 2, 360, x + bw / 2, y, p, `stroke="${WHITE}" stroke-width="2"`)}</g>`;
    box(x, y, bw, 96, t0, j, '');
  });
  // the joke: one bracket over the whole crew, one name
  const b = easeOut(lin(T, CHART.claude, CHART.claude + 0.4));
  if (b > 0) {
    const bx0 = x0;
    const bx1 = x0 + jobs.length * bw + (jobs.length - 1) * gap;
    const by = y + 96 + 34;
    const mid = (bx0 + bx1) / 2;
    svg += `<g opacity="${f}" stroke="${YELLOW}" stroke-width="3" fill="none" stroke-linecap="round">
      <path d="M${mid - (mid - bx0) * b} ${by - 14} V${by} H${mid + (bx1 - mid) * b} V${by - 14}"/>
      <path d="M${mid} ${by} V${by + 18 * b}"/></g>`;
    html += `<div style="position:absolute;left:${mid}px;top:${by + 56}px;transform:translate(-50%,-50%) scale(${backOut(b)});opacity:${f};
      color:${YELLOW};font:800 64px ${FONT};letter-spacing:.12em">CLAUDE</div>`;
    html += label(T, { t0: CHART.claude + 0.5, x: mid, y: by + 108, text: 'ALL OF THE ABOVE', size: 22, out: CHART.out - 0.5 });
  }
  return { svg, html };
}

// ---------------------------------------------------------------- 2. the screenshots
const CELL = { w: 400, h: 225, gap: 24 };
const cellXY = (i) => {
  const c = i % 4;
  const r = Math.floor(i / 4);
  const x0 = 960 - (4 * CELL.w + 3 * CELL.gap) / 2;
  return [x0 + c * (CELL.w + CELL.gap), 90 + r * (CELL.h + CELL.gap)];
};

function grid(T, images) {
  let svg = '';
  let html = '';
  let top = '';
  const f = 1 - easeInOut(lin(T, GRID.out - 0.5, GRID.out));
  if (f <= 0 || T < GRID.t0) return { svg, html, top };
  html += label(T, { t0: GRID.t0, x: cellXY(0)[0], y: 52, text: 'CHECK SCREENSHOTS · TAKEN BY CLAUDE', size: 20, anchor: 'start', out: GRID.out - 0.5 });
  for (let i = 0; i < SNAPS.length - 1; i++) {
    const t0 = GRID.t0 + i * GRID.step;
    const p = backOut(lin(T, t0, t0 + 0.3));
    if (p <= 0) continue;
    const [x, y] = cellXY(i);
    const fixed = i === BAD && T >= GRID.fix;
    const src = images?.[fixed ? SNAPS.length - 1 : i];
    // the fixed one flips like a card
    const flip = i === BAD ? Math.abs(Math.cos(Math.PI * lin(T, GRID.fix - 0.15, GRID.fix + 0.15))) : 1;
    const dim = i !== BAD && T > GRID.bad - 0.2 && T < GRID.fix + 0.6 ? 0.45 : 1;
    html += `<div style="position:absolute;left:${x}px;top:${y}px;width:${CELL.w}px;height:${CELL.h}px;opacity:${f * clamp(p)};
      transform:translateY(${(1 - p) * 26}px) scaleX(${flip});background:#0d2346 ${src ? `url(${src}) center/cover` : ''};
      border:2px solid ${WHITE};filter:brightness(${dim})"></div>`;
  }
  // the mistake: a red circle and ✗, then ✓ on the fixed frame
  const [bx, by] = cellXY(BAD);
  const c = easeOut(lin(T, GRID.bad, GRID.bad + 0.4));
  if (c > 0 && T < GRID.fix - 0.1) {
    const len = 900;
    top += `<svg width="1920" height="1080" style="position:absolute;left:0;top:0"><g opacity="${f}"><ellipse cx="${bx + 200}" cy="${by + 100}" rx="150" ry="92" fill="none" stroke="${CORAL}" stroke-width="7"
      stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - c)}" transform="rotate(-6 ${bx + 200} ${by + 100})" stroke-linecap="round"/></g></svg>`;
  }
  const mark = (t0, ch, bg) => {
    const q = backOut(lin(T, t0, t0 + 0.25));
    if (q <= 0) return '';
    return `<div style="position:absolute;left:${bx + CELL.w - 30}px;top:${by - 22}px;width:60px;height:60px;border-radius:50%;background:${bg};
      color:${INK};font:800 40px/60px ${FONT};text-align:center;transform:scale(${q});opacity:${f}">${ch}</div>`;
  };
  if (T < GRID.fix - 0.1) html += mark(GRID.bad + 0.3, '✗', CORAL);
  else html += mark(GRID.fix + 0.15, '✓', YELLOW);
  html += label(T, { t0: GRID.bad + 0.4, x: bx + CELL.w / 2, y: by - 25, text: T < GRID.fix ? 'MISTAKE SPOTTED' : 'FIXED', size: 20, color: T < GRID.fix ? CORAL : YELLOW, out: GRID.out - 0.5 });
  // "before I even looked at it": the director's eye, crossed out
  const e = easeOut(lin(T, GRID.eye, GRID.eye + 0.35));
  if (e > 0) {
    const ex = 1790;
    const ey = 52;
    svg += `<g opacity="${f * e}" fill="none" stroke="${WHITE}" stroke-width="4" stroke-linecap="round">
      <path d="M${ex - 60} ${ey} Q${ex} ${ey - 46} ${ex + 60} ${ey} Q${ex} ${ey + 46} ${ex - 60} ${ey} Z"/><circle cx="${ex}" cy="${ey}" r="16"/>
      ${line(ex - 54, ey + 40, ex - 54 + 108 * easeOut(lin(T, GRID.eye + 0.25, GRID.eye + 0.5)), ey + 40 - 80 * easeOut(lin(T, GRID.eye + 0.25, GRID.eye + 0.5)), 1, `stroke="${CORAL}" stroke-width="7"`)}</g>`;
    html += label(T, { t0: GRID.eye + 0.3, x: ex - 80, y: ey - 12, text: 'DIRECTOR: NOT LOOKING YET', size: 18, anchor: 'end', out: GRID.out - 0.5 });
  }
  return { svg, html, top };
}

// ---------------------------------------------------------------- 3. the notes loop
const LC = { x: 560, y: 450, r: 230 };
const STATIONS = ['NOTE', 'BUILD', 'CHECK', 'SHOW']; // top, right, bottom, left
function loop(T) {
  let svg = '';
  let html = '';
  if (T < LOOP.t0) return { svg, html };
  const p = easeInOut(lin(T, LOOP.t0, LOOP.t0 + 0.9));
  // four arcs with arrow heads, drawn clockwise
  for (let k = 0; k < 4; k++) {
    const a0 = -Math.PI / 2 + k * (Math.PI / 2) + 0.32;
    const a1 = a0 + (Math.PI / 2 - 0.64) * clamp(p * 4 - k);
    if (a1 <= a0) continue;
    const P = (a) => [LC.x + LC.r * Math.cos(a), LC.y + LC.r * Math.sin(a)];
    const [x0, y0] = P(a0);
    const [x1, y1] = P(a1);
    svg += `<path d="M${x0} ${y0} A${LC.r} ${LC.r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${WHITE}" stroke-width="3" stroke-linecap="round"/>`;
    if (a1 - a0 > 0.6) svg += arrowHead(x1, y1, a1 + Math.PI / 2, 14);
  }
  STATIONS.forEach((s, k) => {
    const a = -Math.PI / 2 + k * (Math.PI / 2);
    const q = backOut(lin(T, LOOP.t0 + k * 0.2, LOOP.t0 + 0.3 + k * 0.2));
    if (q <= 0) return;
    html += `<div style="position:absolute;left:${LC.x + LC.r * Math.cos(a)}px;top:${LC.y + LC.r * Math.sin(a)}px;transform:translate(-50%,-50%) scale(${q});
      color:${k === 0 ? YELLOW : WHITE};background:rgba(16,48,96,.95);border:2px solid ${k === 0 ? YELLOW : WHITE};padding:8px 18px;
      font:800 30px ${FONT};letter-spacing:.12em">${s}</div>`;
  });
  // a dot runs round once for every note; the revision counter ticks when it comes back to NOTE
  let rev = 0;
  let dot = null;
  for (const [i, tn] of LOOP.notes.entries()) {
    if (T >= tn) rev = i + 1;
    const u = lin(T, tn, tn + 1.1);
    if (u > 0 && u < 1) dot = -Math.PI / 2 + 2 * Math.PI * easeInOut(u);
  }
  if (dot !== null) svg += `<circle cx="${LC.x + LC.r * Math.cos(dot)}" cy="${LC.y + LC.r * Math.sin(dot)}" r="12" fill="${CORAL}"/>`;
  html += label(T, { t0: LOOP.t0 + 0.5, x: LC.x, y: LC.y - 100, text: 'REV.', size: 24 });
  if (T > LOOP.t0 + 0.5)
    html += `<div style="position:absolute;left:${LC.x}px;top:${LC.y + 24}px;transform:translate(-50%,-50%);color:${YELLOW};
      font:800 110px/1 ${FONT};opacity:${clamp((T - LOOP.t0 - 0.5) * 3)}">${rev}</div>`;
  // the notes, like comments in the margin
  NOTES.forEach((n, i) => {
    const t0 = LOOP.notes[i];
    const q = easeOut(lin(T, t0, t0 + 0.4));
    if (q <= 0) return;
    const y = 170 + i * 150;
    html += `<div style="position:absolute;left:1000px;top:${y}px;width:880px;transform:translateX(${(1 - q) * 40}px);opacity:${q};
      border-left:5px solid ${YELLOW};padding:10px 0 10px 24px">
      <div style="color:${WHITE};opacity:.7;font:700 17px ${FONT};letter-spacing:.16em">NOTE ${i + 1}</div>
      <div style="color:${WHITE};font:600 italic 34px ${FONT};margin-top:4px">“${n}”</div></div>`;
  });
  return { svg, html };
}

export default {
  dur: DUR,
  sheet: { no: '02', title: 'THE CREW' },
  data: {
    images: SNAPS,
  },
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[1, 0.3], [2, 5.0], [3, 14.0]],
  highlight: ['director', 'crew', 'screenshots', 'mistakes', 'fix', 'notes', 'back', 'forth', 'right'],
  sfx: [
    ['pop', CHART.t0, 0.7],
    ...Array.from({ length: 6 }, (_, i) => ['pop', CHART.crew + i * 0.08, 0.35]),
    ['stamp', CHART.claude, 0.6],
    ['whoosh', CHART.out - 0.55, 0.6],
    ...Array.from({ length: 12 }, (_, i) => ['tick', GRID.t0 + i * GRID.step, 0.7]),
    ['stamp', GRID.bad + 0.3, 0.55],
    ['whoosh', GRID.fix - 0.2, 0.35],
    ['pop', GRID.fix + 0.15, 0.8],
    ['pop', GRID.eye, 0.4],
    ['whoosh', GRID.out - 0.55, 0.6],
    ...LOOP.notes.map((t) => ['pop', t, 0.6]),
  ],
  draw(T, { log }) {
    const { images } = log.data ?? {};
    const a = chart(T);
    const b = grid(T, images);
    const c = loop(T);
    return { svg: a.svg + b.svg + c.svg, html: a.html + b.html + c.html, top: b.top };
  },
};
