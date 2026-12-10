// SHEET 13 · OUTRO – big kinetic words (CODE crossed out, a light bulb, a revision counter that won't stop),
// then the start page with the three music videos and the link.
//
// "You don't need to know how to code. You just need a clear idea and enough patience to keep tweaking it.
//  If you want to mess around with it yourself, I put the link in the description."
import { WHITE, YELLOW, CORAL, INK, FONT, clamp, lin, easeOut, easeInOut, backOut, label, line, sketchRect } from '../draw.js';

const DUR = 13;
// notes the director gave while making the three videos (messages in the working sessions, counted 10.12.2026)
const NOTES = 335;
const PART_A_OUT = 7.0;
const CODE_T = 0.4; // "CODE" appears
const STRIKE_T = 1.45; // crossed out
const IDEA_T = 2.9; // the bulb is drawn ("a clear idea")
const PATIENCE_T = 4.3; // the counter ("enough patience")
const PAGE_T = 7.3; // the start page
const URL = 'boryspimpek.github.io/animations';
const THUMBS = [
  ['11-pure-teledysk', 'PURE ABSURDITY'],
  ['21-fixthat-teledysk', 'FIX THAT'],
  ['31-roast-teledysk', 'ROAST'],
];

const fade = (T) => 1 - easeInOut(lin(T, PART_A_OUT - 0.5, PART_A_OUT));

// three cells side by side: CODE (crossed out) | bulb | counter
function partA(T) {
  let svg = '';
  let html = '';
  const f = fade(T);
  if (f <= 0) return { svg, html };
  // 1. CODE
  const c = backOut(lin(T, CODE_T, CODE_T + 0.35));
  if (c > 0) {
    html += `<div style="position:absolute;left:420px;top:430px;transform:translate(-50%,-50%) scale(${c});opacity:${f};
      color:${WHITE};font:800 150px ${FONT};letter-spacing:.06em">CODE</div>`;
    html += label(T, { t0: CODE_T + 0.3, x: 420, y: 560, text: 'NOT REQUIRED', size: 26, out: PART_A_OUT - 0.5 });
  }
  const k = easeOut(lin(T, STRIKE_T, STRIKE_T + 0.3));
  if (k > 0) svg += `<g opacity="${f}">${line(210, 470, 640, 400, k, `stroke="${CORAL}" stroke-width="14" stroke-linecap="round"`)}
    ${line(220, 412, 630, 455, easeOut(lin(T, STRIKE_T + 0.2, STRIKE_T + 0.45)), `stroke="${CORAL}" stroke-width="10" stroke-linecap="round"`)}</g>`;
  // 2. the bulb, drawn as a technical line drawing (stroke-dash reveal), then it lights up
  const b = easeInOut(lin(T, IDEA_T, IDEA_T + 0.8));
  if (b > 0) {
    const lit = easeOut(lin(T, IDEA_T + 0.8, IDEA_T + 1.1));
    const len = 1400;
    const st = `fill="none" stroke="${lit > 0 ? YELLOW : WHITE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"
      stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - b)}"`;
    svg += `<g opacity="${f}" transform="translate(960 400)">
      <circle cy="-40" r="${106 + 6 * lit}" fill="none" stroke="${YELLOW}" stroke-width="2" stroke-dasharray="4 10" opacity="${0.7 * lit}"/>
      <path d="M-44 70 C-44 30 -90 10 -90 -40 C-90 -100 -50 -130 0 -130 C50 -130 90 -100 90 -40 C90 10 44 30 44 70 Z" ${st}/>
      <path d="M-40 92 H40 M-34 112 H34 M-22 132 H22" ${st}/>
      <path d="M-20 70 L-20 0 L-8 -24 L8 0 L20 -24 L20 70" ${st} opacity=".8"/>
      ${[0, 1, 2, 3, 4].map((i) => {
        const a = (-150 + i * 30) * (Math.PI / 180);
        return `<path d="M${Math.cos(a) * 128} ${Math.sin(a) * 128 - 40} L${Math.cos(a) * (128 + 34 * lit)} ${Math.sin(a) * (128 + 34 * lit) - 40}"
          stroke="${YELLOW}" stroke-width="5" stroke-linecap="round" opacity="${lit}"/>`;
      }).join('')}
      </g>`;
    html += label(T, { t0: IDEA_T + 0.5, x: 960, y: 560, text: 'A CLEAR IDEA', size: 26, out: PART_A_OUT - 0.5 });
  }
  // 3. the counter: notes given, rolling fast like a revision number that never stops
  const q = backOut(lin(T, PATIENCE_T, PATIENCE_T + 0.35));
  if (q > 0) {
    const n = Math.round(NOTES * easeOut(lin(T, PATIENCE_T + 0.1, PATIENCE_T + 2.0)));
    html += `<div style="position:absolute;left:1500px;top:430px;transform:translate(-50%,-50%) scale(${q});opacity:${f};text-align:center">
      <div style="color:${WHITE};font:700 26px ${FONT};letter-spacing:.2em">REV.</div>
      <div style="color:${YELLOW};font:800 150px/1 ${FONT};font-variant-numeric:tabular-nums">${n}</div></div>`;
    html += label(T, { t0: PATIENCE_T + 0.3, x: 1500, y: 560, text: 'NOTES · AND COUNTING', size: 26, out: PART_A_OUT - 0.5 });
    const box = easeOut(lin(T, PATIENCE_T, PATIENCE_T + 0.5));
    svg += `<g opacity="${f}">${sketchRect(1310, 300, 380, 230, box, { over: 10 })}</g>`;
  }
  return { svg, html };
}

// the start page: three thumbnails in a browser frame, the address, an arrow down
function partB(T) {
  let svg = '';
  let html = '';
  const p = easeOut(lin(T, PAGE_T, PAGE_T + 0.6));
  if (p <= 0) return { svg, html };
  const F = { x: 300, y: 90, w: 1320, h: 560 };
  svg += sketchRect(F.x, F.y, F.w, F.h, p, { over: 14 });
  svg += `<line x1="${F.x}" y1="${F.y + 50}" x2="${F.x + F.w * p}" y2="${F.y + 50}" stroke="${WHITE}" stroke-width="2"/>`;
  html += `<div style="position:absolute;left:${F.x + 24}px;top:${F.y + 12}px;opacity:${p};color:${WHITE};font:700 22px ${FONT};letter-spacing:.06em">
    ● ● ● &nbsp; ${URL}</div>`;
  THUMBS.forEach(([id, name], i) => {
    const q = backOut(lin(T, PAGE_T + 0.4 + i * 0.18, PAGE_T + 0.8 + i * 0.18));
    if (q <= 0) return;
    const x = F.x + 40 + i * 420;
    html += `<div style="position:absolute;left:${x}px;top:${F.y + 110}px;width:400px;transform:translateY(${(1 - q) * 30}px);opacity:${clamp(q)}">
      <div style="width:400px;height:225px;background:#0d2346 url(/assets/miniatury/${id}.jpg) center/cover;border:2px solid ${WHITE}"></div>
      <div style="margin-top:14px;color:${WHITE};font:700 26px ${FONT};letter-spacing:.12em;text-align:center">${name}</div></div>`;
  });
  // the link and the arrow pointing down to the description
  const u = lin(T, PAGE_T + 1.6, PAGE_T + 2.4);
  if (u > 0) {
    const shown = URL.slice(0, Math.round(URL.length * u));
    html += `<div style="position:absolute;left:960px;top:${F.y + F.h - 110}px;transform:translateX(-50%);color:${YELLOW};
      font:800 54px ${FONT};letter-spacing:.04em;white-space:nowrap">${shown}${u < 1 ? '|' : ''}</div>`;
  }
  const a = easeOut(lin(T, PAGE_T + 2.6, PAGE_T + 3.0));
  if (a > 0) {
    const bob = 8 * Math.sin((T - PAGE_T) * 5);
    const y = F.y + F.h + 40 + bob;
    svg += `<g opacity="${a}">${line(960, y, 960, y + 70 * a, 1, `stroke="${YELLOW}" stroke-width="6" stroke-linecap="round"`)}
      <path d="M936 ${y + 54 * a} L960 ${y + 80 * a} L984 ${y + 54 * a}" fill="none" stroke="${YELLOW}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    html += label(T, { t0: PAGE_T + 2.7, x: 1010, y: F.y + F.h + 60, text: 'LINK IN THE DESCRIPTION', size: 26, anchor: 'start' });
  }
  return { svg, html };
}

// sound: CODE lands, is struck out, the bulb lights, the counter ticks, the page sweeps in, the address types itself
function sfx() {
  const ticks = Array.from({ length: 22 }, (_, i) => ['tick', PATIENCE_T + 0.1 + 1.9 * (1 - Math.sqrt(1 - i / 22)), 0.5]);
  const typing = Array.from({ length: 16 }, (_, i) => ['click', PAGE_T + 1.6 + (0.8 * i) / 16, 0.35]);
  return [
    ['pop', CODE_T, 0.8], ['paper', STRIKE_T, 0.45], ['pop', IDEA_T + 0.8, 0.8], ['pop', PATIENCE_T, 0.6], ...ticks,
    ['whoosh', PAGE_T - 0.3, 0.9], ...THUMBS.map((_, i) => ['pop', PAGE_T + 0.4 + i * 0.18, 0.5]), ...typing,
    ['pop', PAGE_T + 2.6, 0.6],
  ];
}

export default {
  sfx,
  dur: DUR,
  sheet: { no: '13', title: 'THE END' },
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[19, 0.3], [20, 2.3], [21, 7.3]],
  highlight: ['code', 'clear', 'idea', 'patience', 'link', 'description'],
  draw(T) {
    const a = partA(T);
    const b = partB(T);
    return { svg: a.svg + b.svg, html: a.html + b.html };
  },
};
