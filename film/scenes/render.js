// SHEET 12 · RENDER – a film strip of real frames runs through the render gate, every frame gets a tick,
// the frame counter runs to the end, then the strip turns into a file: MP4 · 1080p · 4K.
//
// "Once you're happy with your cut, it renders every frame, ready for YouTube."
import { WHITE, YELLOW, INK, FONT, clamp, lin, easeOut, easeInOut, backOut, label, sketchRect } from '../draw.js';

const DUR = 6.5;
const TOTAL = 2148; // frames of Pure Absurdity at 30 fps (71.6 s)
const STILL_T = [2.5, 9, 13, 17.5, 24, 30, 36, 41, 47, 52, 58, 64, 69];
const FR = { w: 352, h: 198, gap: 34 }; // one frame on the strip
const STRIP = { y: 440, h: 290 }; // strip centre line and height (with sprocket rows)
const GATE = { x: 960, t0: 0.4 };
const RUN = [0.9, 4.6]; // the strip runs, the counter goes 1 → TOTAL
const FILE_AT = 5.0; // "ready for YouTube"

const pitch = FR.w + FR.gap;
// strip offset (px): slow start, fast run, slow stop – the counter follows the same curve
const travel = (T) => easeInOut(lin(T, RUN[0], RUN[1]));

function strip(T, stills) {
  const off = travel(T) * pitch * 26;
  const gone = easeInOut(lin(T, FILE_AT - 0.35, FILE_AT + 0.25)); // strip shrinks into the file
  if (gone >= 1) return '';
  const sy = 1 - gone * 0.92;
  const op = clamp(lin(T, 0.1, 0.5)) * (1 - gone);
  let html = `<div style="position:absolute;left:0;top:${STRIP.y - STRIP.h / 2}px;width:1920px;height:${STRIP.h}px;
    transform-origin:960px ${STRIP.h / 2}px;transform:scale(${1 - gone * 0.8},${sy});opacity:${op};overflow:hidden">
    <div style="position:absolute;inset:0;background:${INK};opacity:.82"></div>`;
  // sprocket holes, top and bottom
  const hole = 22;
  const holePitch = pitch / 6;
  const h0 = -((off % holePitch) + holePitch);
  for (let x = h0; x < 1920 + holePitch; x += holePitch)
    for (const y of [16, STRIP.h - 16 - 16])
      html += `<div style="position:absolute;left:${x}px;top:${y}px;width:${hole}px;height:16px;border-radius:3px;background:#2a5394"></div>`;
  // frames: the strip moves left, frame k sits at x0 + k * pitch - off
  const x0 = GATE.x + 2 * pitch - FR.w / 2;
  const first = Math.floor((off - x0 - FR.w) / pitch);
  for (let k = first; k < first + 9; k++) {
    const x = x0 + k * pitch - off;
    if (x < -FR.w || x > 1920) continue;
    const src = stills?.[((k % STILL_T.length) + STILL_T.length) % STILL_T.length];
    const done = x + FR.w / 2 < GATE.x; // already went through the gate
    const tick = done ? `<div style="position:absolute;right:10px;top:8px;width:34px;height:34px;border-radius:50%;background:${YELLOW};
      color:${INK};font:800 26px/34px ${FONT};text-align:center">✓</div>` : '';
    html += `<div style="position:absolute;left:${x}px;top:${(STRIP.h - FR.h) / 2}px;width:${FR.w}px;height:${FR.h}px;
      background:#0d2346 ${src ? `url(${src}) center/cover` : ''};${done ? '' : 'filter:saturate(.15) brightness(.55)'}">${tick}</div>`;
  }
  return html + '</div>';
}

// the render gate: a bracket over the strip with a lamp – frames come out of it in full colour
function gate(T) {
  const p = easeOut(lin(T, GATE.t0, GATE.t0 + 0.5));
  if (p <= 0) return { svg: '', html: '' };
  const out = 1 - lin(T, FILE_AT - 0.4, FILE_AT - 0.1);
  const x = GATE.x;
  const top = STRIP.y - STRIP.h / 2 - 34;
  const bot = STRIP.y + STRIP.h / 2 + 34;
  const w = FR.w + 30;
  const flash = T > RUN[0] && T < RUN[1] ? 0.35 + 0.25 * Math.sin(T * 40) : 0.2;
  let svg = `<g opacity="${out}">`;
  svg += sketchRect(x - w / 2, top, w, bot - top, p, { over: 12, attrs: `stroke="${YELLOW}" stroke-width="2.6" stroke-linecap="round"` });
  svg += `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${bot - top}" fill="${YELLOW}" opacity="${flash * 0.18 * p}"/>`;
  svg += '</g>';
  let html = label(T, { t0: GATE.t0 + 0.2, x, y: top - 44, text: 'RENDER', size: 24, color: YELLOW, out: FILE_AT - 0.4 });
  return { svg, html };
}

function counter(T) {
  const n = Math.max(1, Math.round(travel(T) * TOTAL));
  const op = clamp(lin(T, 0.5, 0.9)) * (1 - lin(T, FILE_AT - 0.4, FILE_AT - 0.1));
  if (op <= 0) return '';
  return `<div style="position:absolute;left:960px;top:${STRIP.y + STRIP.h / 2 + 70}px;transform:translateX(-50%);opacity:${op};
    color:${WHITE};font:700 44px ${FONT};letter-spacing:.14em;white-space:nowrap">FRAME <span style="color:${YELLOW}">${String(n).padStart(4, '0')}</span> / ${TOTAL}</div>`;
}

// the file: a sheet with a folded corner, name and format tags
function file(T) {
  const p = lin(T, FILE_AT - 0.1, FILE_AT + 0.35);
  if (p <= 0) return '';
  const s = 0.6 + 0.4 * backOut(p);
  const tags = ['MP4', '1080p', '4K'];
  let html = `<div style="position:absolute;left:960px;top:${STRIP.y}px;width:300px;height:380px;transform:translate(-50%,-50%) scale(${s});
    opacity:${clamp(p * 3)};background:rgba(16,48,96,.95);border:3px solid ${WHITE};border-radius:4px;
    clip-path:polygon(0 0,76% 0,100% 18%,100% 100%,0 100%)">
    <svg width="300" height="380" style="position:absolute;left:-3px;top:-3px"><path d="M228 0 V68 H300" fill="none" stroke="${WHITE}" stroke-width="3"/>
      <path d="M120 140 L190 180 L120 220 Z" fill="${YELLOW}"/></svg>
    <div style="position:absolute;left:0;right:0;top:268px;text-align:center;color:${WHITE};font:700 22px ${FONT};letter-spacing:.1em">PURE-ABSURDITY.MP4</div></div>`;
  tags.forEach((t, i) => {
    const q = backOut(lin(T, FILE_AT + 0.45 + i * 0.22, FILE_AT + 0.75 + i * 0.22));
    if (q <= 0) return;
    html += `<div style="position:absolute;left:${1240 + 0 * i}px;top:${STRIP.y - 110 + i * 84}px;transform:translateX(${(1 - q) * 40}px);opacity:${clamp(q)};
      color:${INK};background:${YELLOW};font:800 40px ${FONT};letter-spacing:.08em;padding:4px 18px;border-radius:4px">${t}</div>`;
  });
  html += label(T, { t0: FILE_AT + 0.4, x: 680, y: STRIP.y - 12, text: `${TOTAL} FRAMES · 71.6 S`, size: 24, anchor: 'end' });
  return html;
}

// a tick for every frame that comes out of the gate, a whoosh when the strip becomes the file, pops for the tags
function sfx() {
  const ticks = [];
  for (let k = 1, T = RUN[0]; k <= 26 && T < RUN[1]; T += 1 / 120) if (travel(T) * 26 >= k) ticks.push(['tick', T, 0.7]), k++;
  return [['whoosh', 0.1, 0.5], ...ticks, ['whoosh', FILE_AT - 0.4, 0.9], ...[0, 1, 2].map((i) => ['pop', FILE_AT + 0.45 + i * 0.22, 0.7])];
}

export default {
  sfx,
  dur: DUR,
  sheet: { no: '12', title: 'RENDER' },
  data: { stills: STILL_T.map((t) => ({ video: '11-pure-teledysk', t })) },
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[18, 0.4, 0, 9], [18, 4.9, 10]],
  highlight: ['cut', 'every', 'frame', 'youtube'],
  draw(T, { log }) {
    const stills = log.data?.stills;
    const g = gate(T);
    const html = strip(T, stills) + g.html + counter(T) + file(T);
    return { svg: g.svg, html };
  },
};
