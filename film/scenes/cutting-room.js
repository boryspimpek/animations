// SHEET 05 · THE CUTTING ROOM FLOOR – real ideas that were turned down get pinned to the sheet,
// each one is stamped CUT, then they all fall off the paper.
//
// "Of course, plenty of ideas got cut along the way. Half the job was just telling the AI what not to do."
import { WHITE, YELLOW, CORAL, FONT, clamp, lin, easeOut, backOut, label } from '../draw.js';

const DUR = 10;
const CARD = { w: 380, h: 250 };
const PIN_AT = 0.4; // first card pinned
const PIN_STEP = 0.32;
const CUT_AT = 3.35; // first CUT stamp ("cut")
const CUT_STEP = 0.26;
const FALL_AT = 6.95; // cards start falling ("what not to do")
const FALL_STEP = 0.09;

// sketches: simple white line drawings in a 380 x 170 box
const S = `fill="none" stroke="${WHITE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
const SKETCH = {
  bubble: `<circle cx="150" cy="58" r="14" ${S}/><path d="M150 72 V125 M150 90 L128 108 M150 90 L172 104 M150 125 L134 160 M150 125 L166 160" ${S}/>
    <circle cx="190" cy="46" r="5" ${S}/><circle cx="205" cy="32" r="8" ${S}/>
    <path d="M215 22 q-6 -18 14 -20 q8 -14 26 -6 q16 -10 28 4 q20 0 16 18 q12 14 -6 22 q-6 16 -26 10 q-14 12 -30 0 q-22 2 -22 -28 z" ${S}/>
    <text x="252" y="30" fill="${WHITE}" font-size="22" text-anchor="middle" font-family="${FONT}" font-weight="700">?!</text>`,
  streak: `<g transform="skewX(-14)"><text x="210" y="98" fill="none" stroke="${WHITE}" stroke-width="2.4" font-size="64" text-anchor="middle" font-family="${FONT}" font-weight="800">CRAZY</text>
    <text x="232" y="150" fill="none" stroke="${WHITE}" stroke-width="2.4" font-size="50" text-anchor="middle" font-family="${FONT}" font-weight="800">STREAK</text></g>
    <path d="M30 70 H90 M20 100 H80 M36 130 H96" ${S}/>`,
  scissors: `<path d="M110 20 H250 V160 H110 Z" ${S}/><path d="M130 50 H230 M130 72 H220 M130 94 H230" ${S} opacity=".55"/>
    <path d="M110 120 L180 110 L250 124" ${S} stroke-dasharray="8 8"/>
    <circle cx="292" cy="104" r="13" ${S}/><circle cx="292" cy="142" r="13" ${S}/><path d="M282 112 L228 126 M282 134 L228 120" ${S}/>`,
  rewind: `<path d="M120 16 H240 V164 H120 Z" ${S}/><path d="M140 46 H220 M140 70 H210 M140 94 H220 M140 118 H200" ${S} opacity=".55"/>
    <path d="M300 60 a40 40 0 1 1 -40 40" ${S}/><path d="M300 42 L302 62 L282 66" ${S}/>`,
  tailcoat: `<rect x="160" y="10" width="60" height="46" rx="8" ${S}/><rect x="170" y="19" width="40" height="28" rx="4" ${S} opacity=".55"/>
    <path d="M190 56 V64 M160 66 H220 L230 120 L246 166 L206 130 L190 112 L174 130 L134 166 L150 120 Z" ${S}/>
    <path d="M190 64 L180 96 M190 64 L200 96" ${S}/>`,
  blowing: `<path d="M118 70 q-16 0 -16 20 q0 22 18 22 h40" ${S}/><circle cx="126" cy="74" r="20" ${S}/>
    <path d="M150 80 q4 -4 8 0" ${S}/>
    <path d="M176 84 H218 M180 98 H230 M176 112 H214" ${S} stroke-dasharray="6 7"/>
    <path d="M262 150 q-26 -14 -18 -44 q4 -18 14 -24 q2 16 10 20 q10 -14 8 -32 q22 18 22 46 q0 26 -18 34 z" ${S}/>
    <path d="M232 64 q6 -10 0 -20 M282 56 q6 -10 0 -20" ${S} opacity=".55"/>`,
  chalkboard: `<rect x="90" y="18" width="220" height="136" rx="4" ${S}/><path d="M110 154 v14 M290 154 v14" ${S}/>
    <path d="M112 52 q10 -18 20 0 q10 18 20 0 M162 44 H178 M170 36 V52 M190 48 H226 M112 92 H170 M180 84 l12 16 M192 84 l-12 16 M206 92 H262 M120 126 H210" ${S}/>`,
};

const IDEAS = [
  { sketch: 'bubble', title: 'THOUGHT BUBBLE OVER THE HERO' },
  { sketch: 'streak', title: '“CRAZY STREAK”' },
  { sketch: 'scissors', title: 'SCISSORS CUT THE PAGE' },
  { sketch: 'tailcoat', title: 'A TAILCOAT FOR THE DIVA' },
  { sketch: 'rewind', title: 'REWINDING THE PAPER' },
  { sketch: 'blowing', title: 'BLOWING ON A BURNT HAND' },
  { sketch: 'chalkboard', title: 'A CHALKBOARD' },
];
// card centres: 4 on top, 3 below, slightly tilted like pinned notes
const PLACES = [
  [330, 265, -3], [750, 255, 2], [1170, 268, -1.5], [1590, 258, 3],
  [540, 595, 2.5], [960, 605, -2], [1380, 592, 1.5],
];
// pin and fall order: stamps go left to right, cards fall in a shuffled order
const FALL_ORDER = [3, 0, 5, 2, 6, 1, 4];

// the pin stays on the paper after its card has fallen
const leftPin = (cx, cy, rot) => {
  const a = (rot * Math.PI) / 180;
  const px = cx + Math.sin(a) * (CARD.h / 2 + 1);
  const py = cy - Math.cos(a) * (CARD.h / 2 + 1);
  return `<div style="position:absolute;left:${px - 8}px;top:${py - 8}px;width:16px;height:16px;border-radius:50%;
    background:${CORAL};box-shadow:0 3px 0 rgba(6,18,40,.5)"></div>`;
};

function card(T, i) {
  const idea = IDEAS[i];
  const [cx, cy, rot0] = PLACES[i];
  const tPin = PIN_AT + i * PIN_STEP;
  if (T < tPin) return '';
  const pin = lin(T, tPin, tPin + 0.28);
  let x = cx;
  let y = cy - (1 - easeOut(pin)) * 60;
  let rot = rot0 + (1 - pin) * 6;
  let sc = 0.9 + 0.1 * backOut(pin);
  let op = clamp(pin * 3);
  // the fall: a tiny lift, then gravity and a spin
  const tFall = FALL_AT + FALL_ORDER.indexOf(i) * FALL_STEP;
  const s = T - tFall;
  if (s > 0) {
    const dir = i % 2 ? 1 : -1;
    y += -40 * Math.min(s, 0.12) / 0.12 + 2600 * Math.max(0, s - 0.12) ** 2;
    x += dir * 120 * s;
    rot += dir * 140 * s * s + dir * 10 * Math.min(s, 0.15) / 0.15;
    if (y > 1300) return leftPin(cx, cy, rot0);
  }
  // CUT stamp inside the card, so it falls with it
  const tCut = CUT_AT + i * CUT_STEP;
  let cut = '';
  if (T >= tCut) {
    const u = lin(T, tCut, tCut + 0.12);
    const k = u < 1 ? 2.2 - 1.2 * easeOut(u) : 1;
    cut = `<div style="position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) rotate(${i % 2 ? 9 : -11}deg) scale(${k});
      opacity:${clamp(u * 2) * 0.93};color:${CORAL};font:800 74px ${FONT};letter-spacing:.06em;border:5px double ${CORAL};
      padding:0 18px;border-radius:8px;filter:url(#ink-rough)">CUT</div>`;
  }
  // the pin (a small coral circle) stays on the paper when the card falls
  const pinDot = s > 0 ? '' : `<div style="position:absolute;left:50%;top:-9px;width:16px;height:16px;margin-left:-8px;border-radius:50%;
    background:${CORAL};box-shadow:0 3px 0 rgba(6,18,40,.5)"></div>`;
  const shadow = s > 0 ? 0 : 1;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${CARD.w}px;height:${CARD.h}px;
    transform:translate(-50%,-50%) rotate(${rot}deg) scale(${sc});opacity:${op};
    background:rgba(16,48,96,.92);border:2px solid ${WHITE};border-radius:3px;box-shadow:${shadow * 8}px ${shadow * 10}px 0 rgba(6,18,40,.45)">
    <svg width="${CARD.w}" height="170" viewBox="0 0 380 170" style="position:absolute;left:0;top:14px">${SKETCH[idea.sketch]}</svg>
    <div style="position:absolute;left:0;right:0;bottom:16px;text-align:center;color:${WHITE};font:700 ${idea.title.length > 24 ? 18 : 21}px ${FONT};letter-spacing:.1em;white-space:nowrap">${idea.title}</div>
    ${cut}${pinDot}</div>` + (s > 0 ? leftPin(cx, cy, rot0) : '');
}

export default {
  dur: DUR,
  sheet: { no: '05', title: 'THE CUTTING ROOM FLOOR' },
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[9, 0.35], [10, 4.9]],
  highlight: ['cut', 'what', 'not', 'do'],
  sfx: [
    ...IDEAS.map((_, i) => ['pop', PIN_AT + i * PIN_STEP, 0.6]),
    ...IDEAS.map((_, i) => ['stamp', CUT_AT + i * CUT_STEP, 0.9]),
    ['paper', FALL_AT, 1],
    ['whoosh', FALL_AT + 0.15, 0.7],
  ],
  draw(T) {
    let html = label(T, { t0: 0.2, x: 120, y: 88, text: 'IDEAS THAT DIDN’T MAKE IT', size: 22, anchor: 'start', out: FALL_AT + 0.6 });
    for (let i = 0; i < IDEAS.length; i++) html += card(T, i);
    // the empty sheet answers back
    html += label(T, { t0: 8.4, x: 960, y: 420, text: 'LESS IS MORE', size: 54, color: YELLOW, spacing: 0.22 });
    return { html };
  },
};
