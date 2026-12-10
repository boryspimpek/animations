// Shared drawing helpers for the film overlay (film/overlay.html) and scene files (film/scenes/*.js).
// Pure functions of time: every helper takes the film time T and returns an SVG or HTML string.
// Safe to import in Node (film.mjs reads scene files) – nothing touches the DOM at import time.

export const YELLOW = '#ffcf4a';
export const WHITE = '#eef3ff';
export const CORAL = '#ff6b4a';
export const PAPER = '#163d74';
export const INK = '#0b1a33';
export const FONT = "Bahnschrift, 'DIN Alternate', 'Arial Narrow', sans-serif";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 → 1 while T goes from a to b */
export const lin = (T, a, b) => clamp((T - a) / (b - a));
export const easeOut = (u) => 1 - Math.pow(1 - u, 3);
export const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const backOut = (u) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
};

/** line drawn from (x1, y1) towards (x2, y2), p = 0…1 of its length */
export function line(x1, y1, x2, y2, p, attrs = '') {
  if (p <= 0) return '';
  const x = x1 + (x2 - x1) * p;
  const y = y1 + (y2 - y1) * p;
  return `<line x1="${x1}" y1="${y1}" x2="${x}" y2="${y}" ${attrs}/>`;
}

/** arrow head with its tip at (x, y), pointing along angle */
export function arrowHead(x, y, angle, k = 12, fill = WHITE) {
  const pt = (d) => [x + Math.cos(angle + d) * k, y + Math.sin(angle + d) * k];
  return `<path d="M${x},${y} L${pt(Math.PI - 0.35)} L${pt(Math.PI + 0.35)} Z" fill="${fill}"/>`;
}

/** rectangle drawn like a pencil sketch: four lines overshooting the corners, p = 0…1 */
export function sketchRect(x, y, w, h, p, { over = 18, attrs = `stroke="${WHITE}" stroke-width="2.2" stroke-linecap="round"` } = {}) {
  const x2 = x + w;
  const y2 = y + h;
  return (
    line(x - over, y, x2 + over, y, p, attrs) + line(x2 + over, y2, x - over, y2, p, attrs) +
    line(x, y - over, x, y2 + over, p, attrs) + line(x2, y2 + over, x2, y - over, p, attrs)
  );
}

/**
 * Rubber stamp slammed onto the sheet at t0: big and see-through, then hits, ink settles.
 * Returns HTML (absolute, centred on x, y).
 */
export function stamp(T, { t0, x, y, text, size = 90, color = CORAL, rot = -8, border = true, out = Infinity }) {
  if (T < t0 || T > out + 0.3) return '';
  const u = lin(T, t0, t0 + 0.13);
  const scale = u < 1 ? 2.4 - 1.4 * easeOut(u) : 1 + 0.04 * Math.exp(-(T - t0 - 0.13) * 18) * Math.sin((T - t0) * 60);
  const op = clamp(u * 2) * (1 - lin(T, out, out + 0.3));
  const frame = border ? `border:${size * 0.06}px double ${color};padding:${size * 0.02}px ${size * 0.18}px;border-radius:${size * 0.08}px;` : '';
  return `<div style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg) scale(${scale});
    opacity:${op * 0.92};color:${color};font:700 ${size}px ${FONT};letter-spacing:.04em;white-space:nowrap;${frame}
    mix-blend-mode:normal;filter:url(#ink-rough)">${text}</div>`;
}

/**
 * Mechanical drum counter (odometer) rolling from 0 to value between t0 and t1.
 * The lowest drum turns continuously, higher drums click over when the one below passes 9.
 */
export function odometer(T, { t0, t1, x, y, value, digit = { w: 96, h: 136 }, size = 118, group = 3 }) {
  if (T < t0 - 0.4) return '';
  const v = value * easeInOut(lin(T, t0, t1));
  const n = String(value).length;
  const appear = easeOut(lin(T, t0 - 0.4, t0));
  let cols = '';
  for (let i = n - 1; i >= 0; i--) {
    const place = Math.pow(10, i);
    const pos = v / place;
    let shown;
    if (i === 0) shown = pos % 10;
    else {
      // a higher drum turns only while the drums below go through their last unit (…999 → …000)
      const below = v % place;
      shown = (Math.floor(pos) % 10) + clamp(below - (place - 1));
    }
    const stack = Array.from({ length: 11 }, (_, k) => `<div style="height:${digit.h}px;line-height:${digit.h}px">${k % 10}</div>`).join('');
    const gap = i > 0 && i % group === 0 ? 'margin-right:26px;' : 'margin-right:8px;';
    cols += `<div style="${gap}width:${digit.w}px;height:${digit.h}px;overflow:hidden;position:relative;border-radius:8px;
      background:linear-gradient(#0d2344,#173c6e 45%,#173c6e 55%,#0d2344);box-shadow:inset 0 0 0 2px rgba(238,243,255,.55)">
      <div style="transform:translateY(${-shown * digit.h}px);text-align:center;font:700 ${size}px ${FONT};color:${WHITE}">${stack}</div>
      <div style="position:absolute;inset:0;background:linear-gradient(rgba(11,26,51,.65),transparent 28%,transparent 72%,rgba(11,26,51,.65))"></div></div>`;
  }
  return `<div style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,0) scale(${0.9 + 0.1 * appear});opacity:${appear};display:flex">${cols}</div>`;
}

/** small letter-spaced label (blueprint lettering), HTML */
export function label(T, { t0, x, y, text, size = 22, color = WHITE, anchor = 'middle', spacing = 0.16, weight = 700, out = Infinity }) {
  if (T < t0 || T > out + 0.3) return '';
  const u = easeOut(lin(T, t0, t0 + 0.35));
  const op = u * (1 - lin(T, out, out + 0.3));
  const tx = anchor === 'middle' ? '-50%' : anchor === 'end' ? '-100%' : '0';
  return `<div style="position:absolute;left:${x}px;top:${y}px;transform:translate(${tx},${(1 - u) * 10}px);opacity:${op};
    font:${weight} ${size}px ${FONT};letter-spacing:${spacing}em;color:${color};white-space:nowrap">${text}</div>`;
}
