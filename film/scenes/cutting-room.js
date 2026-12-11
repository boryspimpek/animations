// SHEET 05 · THE CUTTING ROOM FLOOR – real ideas that were turned down get pinned to the sheet with
// coloured push pins, each one is stamped CUT, then they tear off and fall – only the pins and torn scraps stay.
// Into the empty space swoops the one card that stays: LESS IS MORE, pinned with a gold pin and stamped KEPT.
//
// "Of course, plenty of ideas got cut along the way. Half the job was just telling the AI what not to do."
import { WHITE, YELLOW, CORAL, FONT, clamp, lin, easeOut, backOut, label } from '../draw.js';

const DUR = 10;
const CARD = { w: 380, h: 250, pin: 18 }; // pin: how far below the top edge the pin goes through
const PIN_AT = 0.4; // first card arrives
const PIN_STEP = 0.32;
const PIN_LAND = 0.2; // the pin goes in this long after its card arrives
const CUT_AT = 3.35; // first CUT stamp ("cut")
const CUT_STEP = 0.26;
const FALL_AT = 6.95; // cards start tearing off ("what not to do")
const FALL_STEP = 0.09;
const TEAR = 0.16; // the card swings on its pin this long before the paper tears
// the card that stays
const KEEP = { t0: 7.8, land: 8.12, letters: 8.3, step: 0.05, line: 8.9, stamp: 9.2, x: 960, y: 455, w: 920, h: 320, rot: -1.5 };

// push pins: [head, rim (darker), highlight]
const PINS = [
  ['#ff5a3c', '#b8321c', '#ffb3a1'], // red
  ['#ffcf4a', '#c28f14', '#fff0b8'], // yellow
  ['#4fd18b', '#23904f', '#bff3d6'], // green
  ['#58b6ff', '#2a74bf', '#c8e7ff'], // blue
  ['#f2f2f2', '#a9b3c4', '#ffffff'], // white
  ['#b48cff', '#7652c4', '#e3d4ff'], // purple
  ['#ff9f43', '#c4661a', '#ffd9b3'], // orange
];
const GOLD = ['#ffd84a', '#b8860b', '#fff6c2'];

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
// cards tear off in a shuffled order
const FALL_ORDER = [3, 0, 5, 2, 6, 1, 4];
const tPinOf = (i) => PIN_AT + i * PIN_STEP;
const tCutOf = (i) => CUT_AT + i * CUT_STEP;
const tFallOf = (i) => FALL_AT + FALL_ORDER.indexOf(i) * FALL_STEP;

// the torn-off scrap that stays under the pin, relative to the pin; the card gets the same notch cut out
const SCRAP = [[-14, -CARD.pin], [-13, 2], [-9, 11], [-3, 6], [4, 10], [10, 4], [14, -CARD.pin]];
const NOTCH = `polygon(0 0, ${SCRAP.map(([x, y]) => `calc(50% + ${x}px) ${y + CARD.pin}px`).join(', ')}, 100% 0, 100% 100%, 0 100%)`;

/** damped swing of a card on its pin after a kick at t0 (degrees) */
const swing = (T, t0, amp) => (T > t0 ? amp * Math.exp(-(T - t0) * 4.2) * Math.sin((T - t0) * 11) : 0);

/** the point where the pin goes through a card */
function pinPoint(cx, cy, rot, h = CARD.h) {
  const a = (rot * Math.PI) / 180;
  const d = h / 2 - CARD.pin;
  return [cx + Math.sin(a) * d, cy - Math.cos(a) * d];
}

/**
 * A push pin seen from above at (x, y). lift 0…1: still in the air above the paper – bigger, with its shadow
 * further away; it presses in with a small squash.
 */
function pushpin(x, y, [head, rim, hi], lift = 0, k = 1.4) {
  const s = (1 + lift * 0.7) * k;
  const sx = 4 + lift * 34;
  const sy = 6 + lift * 46;
  const so = 0.45 * (1 - lift * 0.6);
  return `<svg width="120" height="120" viewBox="-60 -60 120 120" style="position:absolute;left:${x - 60}px;top:${y - 60}px;overflow:visible">
    <g opacity="${so}"><path d="M0 0 L${sx * 1.15} ${sy * 1.15}" stroke="#06122a" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="${sx}" cy="${sy}" rx="${12 * s}" ry="${11 * s}" fill="#06122a"/></g>
    <g transform="scale(${s})">
      <circle r="13" fill="${rim}"/><circle r="11.5" cy="-0.8" fill="${head}"/>
      <circle r="6.5" cy="-1" fill="none" stroke="${rim}" stroke-width="1.6" opacity=".55"/>
      <ellipse cx="-4.5" cy="-5.5" rx="4" ry="2.6" fill="${hi}" opacity=".9" transform="rotate(-35 -4.5 -5.5)"/>
      <circle cx="4.5" cy="4.2" r="1.3" fill="${hi}" opacity=".5"/>
    </g></svg>`;
}

/** pin lift and press for a pin landing at tLand */
function pinState(T, tLand) {
  const lift = 1 - easeOut(lin(T, tLand - 0.16, tLand));
  const press = T > tLand ? 1 - 0.12 * Math.exp(-(T - tLand) * 20) * Math.cos((T - tLand) * 50) : 1;
  return [lift, press];
}

function scrap(px, py, rot) {
  const pts = SCRAP.map(([x, y]) => `${x},${y}`).join(' ');
  return `<svg width="60" height="60" viewBox="-30 -30 60 60" style="position:absolute;left:${px - 30}px;top:${py - 30}px;overflow:visible">
    <g transform="rotate(${rot})"><polygon points="${pts}" fill="rgb(16,48,96)" stroke="${WHITE}" stroke-width="1.6" stroke-linejoin="round"/></g></svg>`;
}

function card(T, i) {
  const idea = IDEAS[i];
  const [cx, cy, rot0] = PLACES[i];
  const tPin = tPinOf(i);
  if (T < tPin) return '';
  const [px, py] = pinPoint(cx, cy, rot0);
  const tLand = tPin + PIN_LAND;
  const dir = i % 2 ? 1 : -1;
  // arrival: the card is held up and slid into place, then the pin goes in
  const arr = easeOut(lin(T, tPin, tLand));
  let dx = (1 - arr) * dir * -30;
  let dy = -(1 - arr) * 70;
  let rot = rot0 + (1 - arr) * dir * 7;
  let sc = 0.92 + 0.08 * backOut(arr);
  const op = clamp(lin(T, tPin, tPin + 0.1));
  // it swings on its pin: when the pin goes in, when it gets stamped
  const tCut = tCutOf(i);
  rot += swing(T, tLand, dir * 6) + swing(T, tCut, -dir * 3.5);
  // the fall: it swings out, the paper tears round the pin, gravity and a spin
  const s = T - tFallOf(i);
  let torn = false;
  if (s > 0) {
    rot += dir * 26 * easeOut(clamp(s / TEAR));
    if (s > TEAR) {
      torn = true;
      const f = s - TEAR;
      dy += 2600 * f * f;
      dx += dir * 140 * f;
      rot += dir * 220 * f * f;
    }
  }
  const [lift, press] = pinState(T, tLand);
  const pin = pushpin(px, py, PINS[i], lift, 1.4 * press);
  const left = torn ? scrap(px, py, rot0) + pin : pin;
  if (py + dy > 1500) return left;
  // CUT stamp inside the card, so it falls with it
  let cut = '';
  if (T >= tCut) {
    const u = lin(T, tCut, tCut + 0.12);
    const k = u < 1 ? 2.2 - 1.2 * easeOut(u) : 1;
    cut = `<div style="position:absolute;left:50%;top:48%;transform:translate(-50%,-50%) rotate(${i % 2 ? 9 : -11}deg) scale(${k});
      opacity:${clamp(u * 2) * 0.93};color:${CORAL};font:800 74px ${FONT};letter-spacing:.06em;border:5px double ${CORAL};
      padding:0 18px;border-radius:8px;filter:url(#ink-rough)">CUT</div>`;
  }
  // shadow: close while pinned, gone once it falls
  const lifted = 1 - arr + (s > 0 ? clamp(s / TEAR) : 0);
  const shadow = s > TEAR ? '' : `box-shadow:${7 + lifted * 10}px ${9 + lifted * 14}px 0 rgba(6,18,40,${0.45 - lifted * 0.15});`;
  const html = `<div style="position:absolute;left:${px - CARD.w / 2 + dx}px;top:${py - CARD.pin + dy}px;width:${CARD.w}px;height:${CARD.h}px;
    transform-origin:${CARD.w / 2}px ${CARD.pin}px;transform:rotate(${rot}deg) scale(${sc});opacity:${op};
    background:rgba(16,48,96,.94);border:2px solid ${WHITE};border-radius:3px;${shadow}${torn ? `clip-path:${NOTCH};` : ''}">
    <svg width="${CARD.w}" height="170" viewBox="0 0 380 170" style="position:absolute;left:0;top:30px">${SKETCH[idea.sketch]}</svg>
    <div style="position:absolute;left:0;right:0;bottom:16px;text-align:center;color:${WHITE};font:700 ${idea.title.length > 24 ? 18 : 21}px ${FONT};letter-spacing:.1em;white-space:nowrap">${idea.title}</div>
    ${cut}</div>`;
  // a falling card goes over the pins left on the sheet
  return torn ? left + html : html + pin;
}

/** the card that stays: swoops in over the empty sheet, gold pin, letters slammed on one by one, KEPT */
function keeper(T) {
  const K = KEEP;
  if (T < K.t0) return '';
  const [px, py] = pinPoint(K.x, K.y, K.rot, K.h);
  // swoop: from above right, turning, then it is slapped flat onto the paper
  const u = lin(T, K.t0, K.land);
  const e = easeOut(u);
  const dx = (1 - e) * 520;
  const dy = -(1 - e) * 760;
  const rot = K.rot + (1 - e) * 24 + swing(T, K.land, -4) + swing(T, K.stamp, 2);
  const sc = u < 1 ? 1.12 - 0.12 * e : 1 - 0.02 * Math.exp(-(T - K.land) * 14) * Math.cos((T - K.land) * 40);
  const lifted = 1 - e;
  // letters: each one stamped in, with a little ink shake; MORE in yellow
  const words = [['LESS', WHITE], ['IS', WHITE], ['MORE', YELLOW]];
  let n = 0;
  const text = words
    .map(([w, color]) =>
      `<span style="display:inline-block;margin:0 .22em;color:${color}">` +
      [...w]
        .map((ch) => {
          const t = K.letters + n++ * K.step;
          const v = lin(T, t, t + 0.09);
          const k = T < t ? 0 : v < 1 ? 2.1 - 1.1 * easeOut(v) : 1 + 0.05 * Math.exp(-(T - t - 0.09) * 16) * Math.sin((T - t) * 55);
          const r = ((n * 37) % 9) - 4;
          return `<span style="display:inline-block;transform:rotate(${r * 0.8}deg) scale(${k});opacity:${clamp(v * 2.5)}">${ch}</span>`;
        })
        .join('') +
      `</span>`,
    )
    .join('');
  // a quick double underline under MORE
  const l1 = lin(T, K.line, K.line + 0.16);
  const l2 = lin(T, K.line + 0.12, K.line + 0.28);
  const uline = `<svg width="${K.w}" height="${K.h}" style="position:absolute;left:0;top:0;overflow:visible">
    <path d="M530 214 q90 -8 205 2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - l1}" fill="none" stroke="${YELLOW}" stroke-width="7" stroke-linecap="round"/>
    <path d="M542 232 q80 -6 180 -1" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - l2}" fill="none" stroke="${YELLOW}" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`;
  // KEPT stamp in the bottom right corner
  let kept = '';
  if (T >= K.stamp) {
    const v = lin(T, K.stamp, K.stamp + 0.12);
    const k = v < 1 ? 2.3 - 1.3 * easeOut(v) : 1;
    kept = `<div style="position:absolute;right:26px;bottom:20px;transform:rotate(-9deg) scale(${k});opacity:${clamp(v * 2) * 0.95};
      color:${YELLOW};font:800 46px ${FONT};letter-spacing:.08em;border:4px double ${YELLOW};padding:0 14px;border-radius:7px;
      filter:url(#ink-rough)">KEPT</div>`;
  }
  const [lift, press] = pinState(T, K.land + 0.08);
  const html = `<div style="position:absolute;left:${px - K.w / 2 + dx}px;top:${py - CARD.pin + dy}px;width:${K.w}px;height:${K.h}px;
    transform-origin:${K.w / 2}px ${CARD.pin}px;transform:rotate(${rot}deg) scale(${sc});
    background:rgb(16,48,96);border:2.5px solid ${WHITE};border-radius:4px;
    box-shadow:${8 + lifted * 40}px ${10 + lifted * 50}px 0 rgba(6,18,40,${0.45 - lifted * 0.2})">
    <div style="position:absolute;inset:12px;border:1.5px solid rgba(238,243,255,.35);border-radius:2px"></div>
    <div style="position:absolute;left:0;right:0;top:52px;text-align:center;color:rgba(238,243,255,.7);font:700 20px ${FONT};letter-spacing:.3em">RULE Nº 1</div>
    <div style="position:absolute;left:0;right:0;top:96px;text-align:center;font:800 104px/1 ${FONT};letter-spacing:.04em;white-space:nowrap">${text}</div>
    ${uline}${kept}</div>`;
  return html + (T >= K.land - 0.16 ? pushpin(px, py, GOLD, lift, press * 1.7) : '');
}

export default {
  dur: DUR,
  sheet: { no: '05', title: 'THE CUTTING ROOM FLOOR' },
  captions: { x: 820, y: 930, max: 1300 },
  narration: [[9, 0.35], [10, 4.9], [11, 7.7]],
  highlight: ['cut', 'what', 'not', 'do', 'less', 'more'],
  sfx: [
    ...IDEAS.map((_, i) => ['pop', tPinOf(i) + PIN_LAND, 0.6]),
    ...IDEAS.map((_, i) => ['stamp', tCutOf(i), 0.9]),
    ['paper', FALL_AT + TEAR, 1],
    ['whoosh', FALL_AT + TEAR + 0.15, 0.7],
    ['whoosh', KEEP.t0, 0.6],
    ['paper', KEEP.land - 0.05, 0.5],
    ['pop', KEEP.land + 0.08, 0.8],
    ...Array.from({ length: 10 }, (_, n) => ['tick', KEEP.letters + n * KEEP.step, 0.45]),
    ['stamp', KEEP.stamp, 1],
  ],
  draw(T) {
    let html = label(T, { t0: 0.2, x: 120, y: 88, text: 'IDEAS THAT DIDN’T MAKE IT', size: 22, anchor: 'start', out: FALL_AT + 0.6 });
    html += label(T, { t0: KEEP.stamp + 0.1, x: 120, y: 88, text: 'THE ONE THAT STAYED', size: 22, anchor: 'start', color: YELLOW });
    for (let i = 0; i < IDEAS.length; i++) html += card(T, i);
    html += keeper(T);
    return { html };
  },
};
