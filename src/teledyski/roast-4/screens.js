// The phones' screens (Roast 4): one canvas per phone, redrawn only when what it shows changes (animated states at
// 24 fps). What a screen shows is what happens INSIDE the phone – what the phone SAYS is in its speech bubble, never
// the same words in both places (dymki.js leaves the screen words out):
// - idle: a dim lock screen – status bar, big clock, date, a mosaic-blurred wallpaper "for anonymity": the logo of
//   a well-known assistant, censored but guessable – Sunny (the yes-man) ChatGPT's knot, Lumi Gemini's sparkle, Kai
//   Clawd (Claude – "I said no."), Tim Grok's slashed ring,
// - its own line: the lock screen slides up, the screen brightens, a voice waveform at the bottom and the story:
//   Lumi – a restaurant card (address, menu, reviews as she says them) that glitches into "No results found";
//   Sunny – "You're ABSOLUTELY right!" as kinetic type with glitter (screen only), the ice and the penguin, confetti for
//   "What a great idea!", a pin in Antarctica, hearts; Tim – (no lines in the recording, his story stays here unused)
//   books, languages, equations, "Set a timer for ten minutes." and a 10:00 countdown on his lock screen;
//   Kai – a request counter, "Shorter." "Longer." "More human." slamming in as notifications (the screen shakes), at
//   "I said no." black with a small white "no.", later an empty email with a blinking cursor; cracked glass, 2 % battery,
//   1 % and dead at the end,
// - the group's chorus ("Hi, Lumi.") on every screen but the addressee's, "What?" small and trembling.
// Everything from t.
import { LINES } from './muzyka.js';
import { FONT, hash, clamp, smooth01 } from './wspolne.js';

const UI = (px, wt = 600) => `${wt} ${px}px ${FONT.chat}`;
const BIG = (px) => `${px}px ${FONT.komiks}`;

/** words of the lines of `who`, by text (so that the real timings later work the same) */
const linesOf = (who) => LINES.filter((l) => l.speaker === who);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function wordIn(lines, re) {
  for (const l of lines) for (const w of l.words) if (re.test(norm(w.word))) return w;
  return null;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

// ---------------------------------------------------------------- wallpapers (mosaic for anonymity)
function mosaic(src, block) {
  const w = src.width,
    h = src.height;
  const s = document.createElement('canvas');
  s.width = Math.max(1, Math.round(w / block));
  s.height = Math.max(1, Math.round(h / block));
  const sg = s.getContext('2d');
  sg.imageSmoothingEnabled = true;
  sg.drawImage(src, 0, 0, s.width, s.height);
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const og = out.getContext('2d');
  og.imageSmoothingEnabled = false;
  og.drawImage(s, 0, 0, w, h);
  return out;
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
/** Clawd (as in Fix That's screen): 18 × 5 grid, pixel 1:2; `eyes` 0..1 open */
function drawClawd(g, cx, cy, pw, col, eyes = 1) {
  const ph = pw * 2;
  const ox = cx - 9 * pw,
    oy = cy - 2.5 * ph;
  g.fillStyle = col;
  const px = (x, y) => g.fillRect(ox + x * pw - 0.5, oy + y * ph - 0.5, pw + 1, ph + 1);
  for (let x = 3; x <= 14; x++) px(x, 0), px(x, 1), px(x, 3);
  for (let x = 1; x <= 16; x++) px(x, 2);
  for (const x of [4, 6, 11, 13]) px(x, 4);
  g.fillStyle = '#000';
  const eh = ph * Math.max(0.12, eyes);
  for (const x of [5, 12]) g.fillRect(ox + x * pw, oy + ph + (ph - eh) / 2, pw, eh);
}
const WALL = {
  lumi: (w, h) =>
    mosaic(
      canvas(w, h, (g) => {
        const bg = g.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#120c33');
        bg.addColorStop(1, '#3b1a66');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        // a four-point sparkle, blue → violet → pink
        const cx = w / 2,
          cy = h * 0.47,
          R = w * 0.42;
        const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        gr.addColorStop(0, '#4a8dff');
        gr.addColorStop(0.55, '#9b6bff');
        gr.addColorStop(1, '#ff7ac8');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(cx, cy - R);
        g.quadraticCurveTo(cx, cy, cx + R * 0.8, cy);
        g.quadraticCurveTo(cx, cy, cx, cy + R);
        g.quadraticCurveTo(cx, cy, cx - R * 0.8, cy);
        g.quadraticCurveTo(cx, cy, cx, cy - R);
        g.fill();
      }),
      w / 14,
    ),
  // Grok: a white ring with a diagonal stroke through it (like "Ø"), sticking out at the upper right, on black
  tim: (w, h) =>
    mosaic(
      canvas(w, h, (g) => {
        g.fillStyle = '#050505';
        g.fillRect(0, 0, w, h);
        const cx = w / 2,
          cy = h * 0.5,
          R = w * 0.25;
        g.strokeStyle = '#f2f2f2';
        g.lineCap = 'butt';
        g.lineWidth = w * 0.07;
        g.beginPath();
        g.arc(cx, cy, R, 0, Math.PI * 2);
        g.stroke();
        // a black gap round the stroke where it crosses the ring, then the stroke
        g.strokeStyle = '#050505';
        g.lineWidth = w * 0.13;
        g.beginPath();
        g.moveTo(cx - R * 0.8, cy + R * 0.8);
        g.lineTo(cx + R * 1.45, cy - R * 1.45);
        g.stroke();
        g.strokeStyle = '#f2f2f2';
        g.lineWidth = w * 0.065;
        g.beginPath();
        g.moveTo(cx - R * 0.8, cy + R * 0.8);
        g.lineTo(cx + R * 1.45, cy - R * 1.45);
        g.stroke();
      }),
      w / 11,
    ),
  // Clawd, Claude's pixel mascot – bigger than a mosaic block's worth of detail, so the blur leaves an orange critter
  // with stubby legs; high on the screen (Kai's pile of requests covers the middle)
  kai: (w, h) =>
    mosaic(
      canvas(w, h, (g) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#221a15');
        bg.addColorStop(1, '#0c0907');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        drawClawd(g, w / 2, h * 0.45, w / 19, '#d97757');
      }),
      w / 13,
    ),
  // ChatGPT: the white knot of six rounded links on its green
  sunny: (w, h) =>
    mosaic(
      canvas(w, h, (g) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#19b38d');
        bg.addColorStop(1, '#0a7258');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        const cx = w / 2,
          cy = h * 0.52,
          R = w * 0.28;
        g.strokeStyle = '#ffffff';
        g.lineWidth = w * 0.075;
        for (let i = 0; i < 6; i++) {
          g.save();
          g.translate(cx, cy);
          g.rotate((i * Math.PI) / 3);
          rr(g, -R * 0.35, -R * 1.05, R * 0.7, R * 1.1, R * 0.35);
          g.stroke();
          g.restore();
        }
      }),
      w / 14,
    ),
};

// ---------------------------------------------------------------- Kai's cracked glass (from the bottom right corner)
function crackLayer(w, h) {
  return canvas(w, h, (g) => {
    let s = 7;
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ox = w * 0.82,
      oy = h * 0.86;
    g.lineCap = 'round';
    const branch = (x, y, a, len, wd, depth) => {
      let px = x,
        py = y;
      const n = 6 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        a += (R() - 0.5) * 0.5;
        const nx = px + Math.cos(a) * (len / n),
          ny = py + Math.sin(a) * (len / n);
        for (const [col, lw, d] of [
          ['rgba(0,0,0,.45)', wd + 2, 1.5],
          ['rgba(235,245,255,.75)', wd, 0],
        ]) {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(px + d, py + d);
          g.lineTo(nx + d, ny + d);
          g.stroke();
        }
        if (depth < 2 && R() < 0.22) branch(nx, ny, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), len * 0.45, wd * 0.7, depth + 1);
        px = nx;
        py = ny;
      }
    };
    for (let i = 0; i < 9; i++) branch(ox, oy, -Math.PI * (0.45 + i * 0.13) + (R() - 0.5) * 0.2, w * (0.35 + R() * 0.55), 2.2, 0);
    // the impact: a small star of short cracks and a white chip
    g.fillStyle = 'rgba(240,248,255,.8)';
    g.beginPath();
    g.arc(ox, oy, 7, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = 'rgba(240,248,255,.6)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(a) * 26, oy + Math.sin(a) * 26);
      g.stroke();
    }
  });
}

// ---------------------------------------------------------------- common pieces
function statusBar(g, w, clock, batt, { light = true, old = false } = {}) {
  const col = light ? '#fff' : '#111';
  g.fillStyle = col;
  g.font = UI(w * 0.055, 700);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const y = w * 0.075;
  g.fillText(clock, w * 0.07, y);
  // signal bars, battery
  const bx = w * 0.74;
  for (let i = 0; i < 4; i++) g.fillRect(bx - w * 0.15 + i * w * 0.022, y + w * 0.018 - i * w * 0.009, w * 0.014, w * 0.012 + i * w * 0.009);
  const low = batt <= 5;
  g.strokeStyle = col;
  g.lineWidth = w * 0.006;
  rr(g, bx, y - w * 0.018, w * 0.07, w * 0.036, w * 0.008);
  g.stroke();
  g.fillRect(bx + w * 0.072, y - w * 0.008, w * 0.006, w * 0.016);
  g.fillStyle = low ? '#ff3b30' : batt >= 100 ? '#34c759' : col;
  g.fillRect(bx + w * 0.006, y - w * 0.012, Math.max(w * 0.004, w * 0.058 * (batt / 100)), w * 0.024);
  g.fillStyle = low ? '#ff3b30' : col;
  g.font = UI(w * 0.04, 700);
  g.textAlign = 'right';
  g.fillText(`${batt}%`, bx - w * 0.165, y);
  if (old) {
    g.textAlign = 'left';
    g.fillStyle = col;
    g.font = UI(w * 0.038, 600);
  }
}
function clockText(t) {
  const m = 7 + Math.floor(t / 60);
  return `8:${String(m).padStart(2, '0')}`;
}
function centered(g, txt, x, y, font, col, maxW) {
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col;
  if (maxW) {
    const m = g.measureText(txt).width;
    if (m > maxW) {
      g.save();
      g.translate(x, y);
      g.scale(maxW / m, maxW / m);
      g.fillText(txt, 0, 0);
      g.restore();
      return;
    }
  }
  g.fillText(txt, x, y);
}
/** voice waveform at the bottom of an active screen */
function waveform(g, w, h, y, voiceAt, t, col) {
  const n = 15;
  const bw = w * 0.032;
  const gap = w * 0.022;
  const x0 = w / 2 - ((n - 1) * (bw + gap)) / 2;
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(i - (n - 1) / 2);
    const v = voiceAt(t - d * 0.035);
    const bh = w * 0.02 + v * w * 0.16 * (1 - d / n);
    rr(g, x0 + i * (bw + gap) - bw / 2, y - bh / 2, bw, bh, bw / 2);
    g.fill();
  }
}
/** a card: rounded panel with a soft shadow */
function card(g, x, y, w, h, fill = '#fff', r = 26) {
  g.fillStyle = 'rgba(0,0,0,.28)';
  rr(g, x + 4, y + 8, w, h, r);
  g.fill();
  g.fillStyle = fill;
  rr(g, x, y, w, h, r);
  g.fill();
}
const pop = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)); // overshoot 0→1

// ---------------------------------------------------------------- per phone
/**
 * createScreen(THREE, who, { width, height, cfg, talk, voice }) → { mesh, update(t) }
 * width / height – the screen plane in metres; the canvas keeps its aspect.
 */
export function createScreen(THREE, who, { width, height, cfg, talk, voice }) {
  const W = 400,
    H = Math.round((W * height) / width);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1) });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  const wall = WALL[who](W, H);
  const crack = who === 'kai' ? crackLayer(W, H) : null;
  const buf = who === 'lumi' ? canvas(W, H, () => {}) : null;
  const bufG = buf?.getContext('2d');
  const mine = linesOf(who);
  const voiceAt = (tt) => clamp(voice(who, tt) * 1.3, 0, 1);

  // when the phone is "on": its own lines (from just before until the next line starts, at most 1.6 s after)
  const windows = mine.map((l) => {
    const i = LINES.indexOf(l);
    const nx = LINES[i + 1];
    return [l.start - 0.35, Math.min(l.end + 1.6, nx ? nx.start - 0.15 : Infinity), l];
  });
  const choruses = LINES.filter((l) => l.speaker === 'all' && l.to !== who).map((l) => [l.start - 0.12, l.end + 0.55, l]);
  const activeAt = (t) => {
    let k = 0;
    for (const [a, b] of windows) k = Math.max(k, smooth01((t - a) / 0.35) * (1 - smooth01((t - b) / 0.45)));
    return k;
  };

  // ---- word anchors for the stories (found by their text – the real timings later work the same)
  const A = {
    restaurant: wordIn(mine, /^restaurant/),
    address: wordIn(mine, /^address/),
    menu: wordIn(mine, /^menu/),
    reviews: wordIn(mine, /^reviews/),
    exist: wordIn(mine, /^exist/),
    ice: wordIn(mine, /^ice$/),
    penguins: wordIn(mine, /^penguins/),
    idea: wordIn(mine, /^what$/),
    antarctica: wordIn(mine, /^antarctica/),
    proud: wordIn(mine, /^proud/),
    book: wordIn(mine, /^book/),
    language: wordIn(mine, /^language/),
    equation: wordIn(mine, /^equation/),
    timerQ: wordIn(mine, /^set$/),
    requests: wordIn(mine, /^eight$/),
    waiting: wordIn(mine, /^still$/),
  };
  const kaiNoLine = mine.find((l) => l.no !== undefined);
  const quoteWords = (re) => {
    for (const l of mine) {
      const ws = l.words.filter((w) => w.screen);
      if (ws.length && re.test(norm(ws.map((w) => w.word).join(' ')))) return ws;
    }
    return [];
  };
  const Q = {
    timer: quoteWords(/settimer/),
    idea: quoteWords(/greatidea/),
    kai: [],
  };
  // Kai's quoted requests as phrases (“More human.” is one notification)
  for (const l of mine)
    for (const w of l.words) {
      if (!w.screen || (l.no !== undefined && w.start >= l.no)) continue;
      const last = Q.kai.at(-1);
      if (last && !/["”]$/.test(last.words.at(-1).word)) last.words.push(w);
      else Q.kai.push({ start: w.start, words: [w] });
    }
  const rights = mine.filter((l) => l.screenOnly); // Sunny's "You're absolutely right!"

  // ------------------------------------------------------------ layers
  function lock(t, st) {
    g.drawImage(wall, 0, 0, W, H);
    // a darker top for the clock
    const sc = g.createLinearGradient(0, 0, 0, H * 0.45);
    sc.addColorStop(0, 'rgba(0,0,0,.45)');
    sc.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sc;
    g.fillRect(0, 0, W, H * 0.45);
    const batt = who === 'kai' ? st.battery : cfg.battery;
    statusBar(g, W, '', batt);
    if (who === 'tim') {
      // the old model: a plain grey clock
      centered(g, clockText(t), W / 2, H * 0.19, UI(W * 0.25, 300), '#c9ccd2');
      centered(g, 'Tuesday, December 15', W / 2, H * 0.27, UI(W * 0.052, 500), '#aeb2ba');
    } else {
      centered(g, 'Tuesday, December 15', W / 2, H * 0.135, UI(W * 0.05, 600), 'rgba(255,255,255,.9)');
      centered(g, clockText(t), W / 2, H * 0.215, UI(W * 0.26, 700), '#fff');
    }
    // Tim's timer runs on the lock screen as a live activity
    if (who === 'tim' && st.timer > 0) timerWidget(t, st, H * 0.56, 0.9);
    // Kai: a pile of unanswered requests (the count keeps growing)
    if (who === 'kai') {
      const n = 7994 + Math.floor(Math.max(0, t - 2) * 1.7);
      for (let i = 0; i < 3; i++) {
        const y = H * 0.62 + i * H * 0.085;
        g.globalAlpha = 1 - i * 0.22;
        card(g, W * 0.06 + i * W * 0.025, y, W * 0.88 - i * W * 0.05, H * 0.07, 'rgba(235,240,245,.86)', 18);
        g.globalAlpha = 1;
        if (i === 0) {
          g.fillStyle = '#0f8f6e';
          rr(g, W * 0.1, y + H * 0.014, H * 0.042, H * 0.042, 9);
          g.fill();
          g.fillStyle = '#1a1d22';
          g.font = UI(W * 0.045, 700);
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText('New request', W * 0.1 + H * 0.055, y + H * 0.026);
          g.font = UI(W * 0.038, 500);
          g.fillStyle = '#4a4f57';
          g.fillText(`+${n.toLocaleString('en-US')} more`, W * 0.1 + H * 0.055, y + H * 0.05);
        }
      }
    }
    // swipe hint
    g.fillStyle = 'rgba(255,255,255,.8)';
    rr(g, W * 0.36, H * 0.965, W * 0.28, W * 0.012, W * 0.006);
    g.fill();
  }

  function timerWidget(t, st, y, k = 1) {
    const left = Math.max(0, 600 - st.timer);
    const mm = Math.floor(left / 60),
      ss = Math.floor(left % 60);
    card(g, W * 0.06, y, W * 0.88, H * 0.2 * k, 'rgba(20,22,28,.88)', 28);
    // a ring that empties
    const cx = W * 0.22,
      cy = y + H * 0.1 * k,
      r = H * 0.062 * k;
    g.lineWidth = W * 0.025;
    g.strokeStyle = 'rgba(255,159,10,.25)';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#ff9f0a';
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / 600));
    g.stroke();
    g.fillStyle = '#ff9f0a';
    g.font = UI(W * 0.045, 700);
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('Timer', W * 0.36, y + H * 0.06 * k);
    g.fillStyle = '#fff';
    g.font = UI(W * 0.17 * k, 300);
    g.fillText(`${mm}:${String(ss).padStart(2, '0')}`, W * 0.35, y + H * 0.125 * k);
  }

  /** the phone's own app while it talks */
  function app(t, st) {
    // background: the app's own (a clean gradient – the content has to read)
    const bg = g.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of cfg.app) bg.addColorStop(k, c);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    statusBar(g, W, clockText(t), who === 'kai' ? st.battery : cfg.battery, { light: who !== 'sunny' });
    const talking = voiceAt(t) > 0.02 || windows.some(([a, b, l]) => t > l.start - 0.1 && t < l.end + 0.1);
    if (who === 'lumi') lumiApp(t, st);
    else if (who === 'sunny') sunnyApp(t, st);
    else if (who === 'tim') timApp(t, st);
    else kaiApp(t, st);
    if (talking && !(who === 'kai' && kaiNoLine && t >= kaiNoLine.no - 0.05)) waveform(g, W, H, H * 0.8, voiceAt, t, cfg.ui);
  }

  // ---- Lumi: the restaurant that doesn't exist
  function lumiApp(t, st) {
    // the card opens at "…the perfect restaurant." (without that word – at the line with "address")
    const from = A.restaurant ? A.restaurant.start - 0.2 : A.address ? LINES.find((l) => l.words.includes(A.address)).start - 0.3 : Infinity;
    if (t < from) {
      // "Hi, I'm Lumi" – her (censored) sparkle, bright, pulsing
      const k = 0.5 + 0.5 * Math.sin(t * 3);
      const sc = 1 + 0.03 * k;
      g.drawImage(wall, W * (1 - sc) / 2, H * (1 - sc) / 2, W * sc, H * sc);
      return;
    }
    const glitchT = st.glitch ? t - talk.M.glitch : -1;
    const x = W * 0.07,
      cw = W * 0.86;
    let y = H * 0.15;
    const drawCard = () => {
      card(g, x, y, cw, H * 0.6, '#fbfaff', 30);
      // the map: streets and a pin
      g.save();
      rr(g, x, y, cw, H * 0.2, [30, 30, 0, 0]);
      g.clip();
      g.fillStyle = '#e3eadf';
      g.fillRect(x, y, cw, H * 0.2);
      g.strokeStyle = '#ffffff';
      g.lineWidth = W * 0.035;
      for (const [a, b, c, d] of [
        [0, 0.3, 1, 0.55],
        [0.25, 0, 0.45, 1],
        [0.7, 0, 0.62, 1],
      ]) {
        g.beginPath();
        g.moveTo(x + a * cw, y + b * H * 0.2);
        g.lineTo(x + c * cw, y + d * H * 0.2);
        g.stroke();
      }
      g.fillStyle = '#b9d9a8';
      g.fillRect(x + cw * 0.78, y + H * 0.02, cw * 0.18, H * 0.07);
      g.restore();
      const px = x + cw * 0.5,
        py = y + H * 0.1;
      g.fillStyle = '#e8453c';
      g.beginPath();
      g.arc(px, py - W * 0.06, W * 0.045, Math.PI, 0);
      g.lineTo(px, py);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(px, py - W * 0.06, W * 0.018, 0, Math.PI * 2);
      g.fill();
      // the name and what she adds as she says it
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillStyle = '#1b1530';
      g.font = UI(W * 0.075, 800);
      g.fillText('Casa Fantasia', x + W * 0.05, y + H * 0.255);
      g.fillStyle = '#6a5d8f';
      g.font = UI(W * 0.042, 600);
      g.fillText('Italian · $$ · Open now', x + W * 0.05, y + H * 0.29);
      const on = (wd) => (wd ? smooth01((t - wd.start + 0.05) / 0.25) : 1);
      const rows = [
        [on(A.address), '#e8453c', '42 Imaginary Ave.'],
        [on(A.menu), '#8a6bff', 'Pasta al Nulla · $18'],
        [on(A.menu), '#8a6bff', 'Tiramisù of Dreams · $9'],
      ];
      let ry = y + H * 0.345;
      for (const [k, ic, txt] of rows) {
        if (k > 0) {
          g.globalAlpha = k;
          const ox = x + W * 0.05 + (1 - k) * 20;
          g.fillStyle = ic;
          g.beginPath();
          g.arc(ox + W * 0.015, ry - W * 0.014, W * 0.014, 0, Math.PI * 2);
          g.fill();
          g.font = UI(W * 0.045, 500);
          g.fillStyle = '#2b2440';
          g.fillText(txt, ox + W * 0.05, ry);
          g.globalAlpha = 1;
        }
        ry += H * 0.05;
      }
      const rk = on(A.reviews);
      if (rk > 0) {
        g.globalAlpha = rk;
        const s = 0.6 + 0.4 * pop(rk);
        g.save();
        g.translate(x + W * 0.05, ry + H * 0.03);
        g.scale(s, s);
        g.fillStyle = '#ffb400';
        g.font = UI(W * 0.085, 700);
        g.fillText('★★★★★', 0, 0);
        g.fillStyle = '#2b2440';
        g.font = UI(W * 0.045, 600);
        g.fillText('4.9 · 2,481', W * 0.47, -W * 0.01);
        g.restore();
        g.globalAlpha = 1;
      }
    };
    if (glitchT < 0) {
      drawCard();
      return;
    }
    if (glitchT < 0.45) {
      // the card breaks up: slices shifted sideways, a ghost of it apart
      drawCard();
      bufG.clearRect(0, 0, W, H);
      bufG.drawImage(cv, 0, 0);
      g.drawImage(wall, 0, 0, W, H);
      g.fillStyle = 'rgba(8,10,18,.7)';
      g.fillRect(0, 0, W, H);
      const f = Math.floor(t * 24);
      g.drawImage(buf, 0, 0);
      for (let i = 0; i < 14; i++) {
        const sy = Math.floor(hash(f * 31 + i) * H);
        const sh = 8 + hash(f * 17 + i) * 60;
        const dx = (hash(f * 7 + i * 3) - 0.5) * 140 * (1 - glitchT);
        g.drawImage(buf, 0, sy, W, sh, dx, sy, W, sh);
      }
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.3;
      g.drawImage(buf, 12 * (1 - glitchT), 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      if (glitchT > 0.3) {
        g.fillStyle = `rgba(8,10,18,${(glitchT - 0.3) / 0.15})`;
        g.fillRect(0, 0, W, H);
      }
      return;
    }
    // no results
    const k = smooth01((glitchT - 0.45) / 0.2);
    g.globalAlpha = k;
    const cx = W / 2,
      cy = H * 0.38;
    g.strokeStyle = '#c9c2ff';
    g.lineWidth = W * 0.03;
    g.beginPath();
    g.arc(cx - W * 0.03, cy - W * 0.03, W * 0.12, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(cx + W * 0.055, cy + W * 0.055);
    g.lineTo(cx + W * 0.14, cy + W * 0.14);
    g.stroke();
    centered(g, '?', cx - W * 0.03, cy - W * 0.025, UI(W * 0.12, 800), '#c9c2ff');
    centered(g, 'No results found', W / 2, H * 0.53, UI(W * 0.07, 700), '#fff');
    g.font = UI(W * 0.06, 600);
    g.textAlign = 'center';
    g.fillStyle = '#8f86b8';
    g.fillText('Casa Fantasia', W / 2, H * 0.6);
    g.strokeStyle = '#ff6b6b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(W * 0.24, H * 0.595);
    g.lineTo(W * 0.76, H * 0.595);
    g.stroke();
    g.globalAlpha = 1;
  }

  // ---- Sunny
  function sunnyRight(t, l) {
    // kinetic type: YOU'RE / ABSOLUTELY / RIGHT!, each popping in on its word, rays and glitter
    const u = t - l.start;
    g.save();
    g.translate(W / 2, H * 0.46);
    g.rotate(t * 0.6);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#ffb000' : '#ffd84a';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, H, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
      g.fill();
    }
    g.restore();
    const ws = l.words;
    const parts = [
      [ws[0], W * 0.16, H * 0.3],
      [ws[1], W * 0.23, H * 0.45],
      [ws[2], W * 0.22, H * 0.6],
    ];
    for (const [wd, px, y] of parts) {
      if (!wd) continue;
      const k = pop(clamp((t - wd.start + 0.04) / 0.22, 0, 1));
      if (k <= 0) continue;
      const txt = wd.word.replace(/[’']/g, '’').toUpperCase();
      g.save();
      g.translate(W / 2, y);
      g.rotate(-0.06 + 0.03 * Math.sin(t * 7 + y));
      g.scale(k, k);
      g.font = BIG(px);
      const m = g.measureText(txt).width;
      const s = Math.min(1, (W * 0.9) / m);
      g.scale(s, s);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = px * 0.16;
      g.strokeStyle = '#7a2e00';
      g.strokeText(txt, 0, 0);
      g.fillStyle = '#fff';
      g.fillText(txt, 0, 0);
      g.restore();
    }
    glitter(t, 34, u);
  }
  function glitter(t, n, u = 1) {
    const f = Math.floor(t * 12);
    for (let i = 0; i < n; i++) {
      const x = hash(i * 13 + 1) * W,
        y = H * 0.1 + hash(i * 7 + 5) * H * 0.75 - u * 30 * hash(i);
      const tw = hash(f * 3 + i * 11);
      if (tw < 0.35) continue;
      const s = (3 + 9 * tw) * (W / 400);
      g.fillStyle = i % 3 ? '#fff8d0' : '#ffffff';
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s * 0.25, y - s * 0.25);
      g.lineTo(x + s, y);
      g.lineTo(x + s * 0.25, y + s * 0.25);
      g.lineTo(x, y + s);
      g.lineTo(x - s * 0.25, y + s * 0.25);
      g.lineTo(x - s, y);
      g.lineTo(x - s * 0.25, y - s * 0.25);
      g.fill();
    }
  }
  function penguin(x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = '#1d2330';
    g.beginPath();
    g.ellipse(0, 0, 30, 44, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(0, 8, 20, 32, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffb000';
    g.beginPath();
    g.moveTo(-5, -18);
    g.lineTo(5, -18);
    g.lineTo(0, -10);
    g.fill();
    g.fillRect(-14, 40, 10, 5);
    g.fillRect(4, 40, 10, 5);
    g.fillStyle = '#1d2330';
    for (const ex of [-9, 9]) {
      g.beginPath();
      g.arc(ex, -24, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  function sunnyApp(t, st) {
    const r = rights.find((l) => t > l.start - 0.35 && t < l.end + 1.6);
    if (r) return sunnyRight(t, r);
    // the story: a mood board that fills up
    const on = (wd, d = 0.25) => (wd ? smooth01((t - wd.start + 0.05) / d) : 0);
    const iceK = on(A.ice),
      pK = on(A.penguins),
      ideaK = Q.idea.length ? smooth01((t - Q.idea[0].start + 0.05) / 0.2) : 0,
      antK = on(A.antarctica),
      proudK = on(A.proud);
    if (!iceK) {
      // "That's a FANTASTIC observation!" – a sun that grins, glitter
      const k = 0.5 + 0.5 * Math.sin(t * 5);
      g.fillStyle = '#ffcf33';
      g.beginPath();
      g.arc(W / 2, H * 0.42, W * (0.2 + 0.015 * k), 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t;
        g.strokeStyle = '#ffcf33';
        g.lineWidth = W * 0.025;
        g.beginPath();
        g.moveTo(W / 2 + Math.cos(a) * W * 0.27, H * 0.42 + Math.sin(a) * W * 0.27);
        g.lineTo(W / 2 + Math.cos(a) * W * 0.35, H * 0.42 + Math.sin(a) * W * 0.35);
        g.stroke();
      }
      g.fillStyle = '#7a2e00';
      for (const ex of [-1, 1]) {
        g.beginPath();
        g.arc(W / 2 + ex * W * 0.07, H * 0.4, W * 0.022, 0, Math.PI * 2);
        g.fill();
      }
      g.lineWidth = W * 0.02;
      g.strokeStyle = '#7a2e00';
      g.beginPath();
      g.arc(W / 2, H * 0.43, W * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      glitter(t, 20);
      return;
    }
    if (antK < 0.5) {
      // ice cube + penguin = a business plan
      if (iceK > 0) {
        const s = pop(iceK);
        g.save();
        g.translate(W * 0.3, H * 0.4);
        g.scale(s, s);
        g.rotate(-0.15);
        g.fillStyle = '#bfe9ff';
        rr(g, -W * 0.12, -W * 0.12, W * 0.24, W * 0.24, W * 0.04);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)';
        rr(g, -W * 0.08, -W * 0.09, W * 0.06, W * 0.14, W * 0.02);
        g.fill();
        g.restore();
      }
      if (pK > 0) {
        centered(g, '+', W * 0.5, H * 0.4, UI(W * 0.12, 800), '#7a4a00');
        penguin(W * 0.72, H * 0.41, (W / 400) * 1.3 * pop(pK));
      }
      if (ideaK > 0) {
        // "What a great idea!" – the quote, big, with confetti
        const k = pop(ideaK);
        g.save();
        g.translate(W / 2, H * 0.62);
        g.scale(k, k);
        g.rotate(-0.05);
        g.lineJoin = 'round';
        const ws = Q.idea.filter((w) => w.start <= t + 0.03).map((w) => w.word.replace(/[“”"]/g, ''));
        const line1 = ws.slice(0, 2).join(' '),
          line2 = ws.slice(2).join(' ');
        for (const [txt, yy] of [
          [line1, -W * 0.07],
          [line2, W * 0.07],
        ]) {
          if (!txt) continue;
          g.font = BIG(W * 0.13);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.lineWidth = W * 0.022;
          g.strokeStyle = '#7a2e00';
          g.strokeText(txt.toUpperCase(), 0, yy);
          g.fillStyle = '#ffe14d';
          g.fillText(txt.toUpperCase(), 0, yy);
        }
        g.restore();
        const u = t - Q.idea[0].start;
        for (let i = 0; i < 40; i++) {
          const a = hash(i * 5 + 2) * Math.PI * 2;
          const v = 120 + hash(i * 9 + 4) * 260;
          const px = W / 2 + Math.cos(a) * v * u,
            py = H * 0.6 + Math.sin(a) * v * u + 300 * u * u;
          g.fillStyle = ['#ff4f81', '#4fc3ff', '#ffe14d', '#7dff6a'][i % 4];
          g.save();
          g.translate(px, py);
          g.rotate(u * 8 + i);
          g.fillRect(-5, -3, 10, 6);
          g.restore();
        }
      }
      return;
    }
    // a pin on the bottom of the globe + hearts
    g.fillStyle = '#cfefff';
    g.beginPath();
    g.arc(W / 2, H * 0.43, W * 0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(W / 2, H * 0.43 + W * 0.21, W * 0.24, W * 0.08, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#7fc4e8';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(W / 2, H * 0.43, W * 0.3, 0, Math.PI * 2);
    g.stroke();
    penguin(W / 2, H * 0.43 + W * 0.13, (W / 400) * 0.8);
    const pin = pop(smooth01((antK - 0.5) / 0.5));
    g.save();
    g.translate(W / 2 + W * 0.12, H * 0.43 + W * 0.12);
    g.scale(pin, pin);
    g.fillStyle = '#e8453c';
    g.beginPath();
    g.arc(0, -W * 0.08, W * 0.05, Math.PI, 0);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();
    g.restore();
    if (proudK > 0) {
      const u = t - A.proud.start;
      for (let i = 0; i < 9; i++) {
        const x = W * (0.15 + 0.7 * hash(i * 3 + 7)),
          y = H * 0.75 - u * (90 + 60 * hash(i)) * (W / 400);
        const s = (14 + 10 * hash(i * 5)) * (W / 400) * proudK;
        g.fillStyle = i % 2 ? '#ff4f81' : '#ff7aa8';
        g.beginPath();
        g.moveTo(x, y + s * 0.9);
        g.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.6, y - s * 1.2, x, y - s * 0.35);
        g.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.4, y - s * 0.2, x, y + s * 0.9);
        g.fill();
      }
    }
    glitter(t, 16);
  }

  // ---- Tim
  function timApp(t, st) {
    const on = (wd) => (wd ? smooth01((t - wd.start + 0.05) / 0.25) : 0);
    const bk = on(A.book),
      lk = on(A.language),
      ek = on(A.equation);
    const tq = Q.timer;
    if (tq.length && t > tq[0].start - 0.6) {
      // the voice assistant writes the request down, then the timer
      const ok = st.timer > 0;
      if (!ok) {
        const k = 0.5 + 0.5 * Math.sin(t * 6);
        for (const [c, r] of [
          ['rgba(255,79,160,.6)', 0.2],
          ['rgba(56,214,255,.6)', 0.17],
          ['rgba(91,77,255,.7)', 0.13],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(W / 2 + Math.sin(t * 3 + r * 20) * 8, H * 0.6, W * (r + 0.02 * k + 0.08 * voiceAt(t)), 0, Math.PI * 2);
          g.fill();
        }
        const ws = tq.filter((w) => w.start <= t + 0.03).map((w) => w.word);
        const text = ws.join(' ');
        g.font = UI(W * 0.075, 600);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        // wrap
        const rows = [''];
        for (const w of text.split(' ')) {
          const tryRow = rows.at(-1) ? rows.at(-1) + ' ' + w : w;
          if (g.measureText(tryRow).width > W * 0.84 && rows.at(-1)) rows.push(w);
          else rows[rows.length - 1] = tryRow;
        }
        rows.forEach((r, i) => g.fillText(r, W * 0.08, H * 0.2 + i * W * 0.095));
        return;
      }
      timerWidget(t, st, H * 0.3, 1.1);
      return;
    }
    if (!bk) {
      // "Hi, I'm Tim." – the old home screen: a grid of grey app icons
      for (let i = 0; i < 16; i++) {
        const x = W * (0.1 + (i % 4) * 0.215),
          y = H * (0.14 + Math.floor(i / 4) * 0.12);
        g.fillStyle = `hsl(${(i * 47) % 360},12%,${48 + (i % 3) * 8}%)`;
        rr(g, x, y, W * 0.16, W * 0.16, W * 0.035);
        g.fill();
      }
      return;
    }
    // everything he knows – books, languages, equations, scrolling
    if (bk > 0) {
      g.globalAlpha = bk;
      for (let i = 0; i < 9; i++) {
        const x = W * 0.08 + i * W * 0.093,
          hh = H * (0.12 + 0.03 * hash(i * 3));
        g.fillStyle = ['#c0392b', '#2c3e50', '#d4a017', '#16a085', '#8e44ad', '#7f8c8d', '#e67e22', '#2980b9', '#6d4c41'][i];
        g.fillRect(x, H * 0.29 - hh, W * 0.08, hh);
        g.fillStyle = 'rgba(255,255,255,.6)';
        g.fillRect(x + W * 0.015, H * 0.29 - hh * 0.8, W * 0.05, W * 0.01);
      }
      g.globalAlpha = 1;
    }
    if (lk > 0) {
      g.globalAlpha = lk;
      const langs = ['Hello', 'Hola', 'Bonjour', 'Ciao', 'Hallo', 'Olá', 'Cześć', 'Hej', 'Salut', 'Ahoj'];
      g.font = UI(W * 0.06, 600);
      g.fillStyle = '#e6e8ee';
      g.textAlign = 'left';
      const off = ((t - A.language.start) * 60) % (W * 1.2);
      let x = W * 0.06 - off;
      for (let k = 0; k < 2; k++)
        for (const s of langs) {
          g.fillText(s, x, H * 0.39);
          x += g.measureText(s).width + W * 0.05;
        }
      g.globalAlpha = 1;
    }
    if (ek > 0) {
      g.globalAlpha = ek;
      g.font = `italic ${W * 0.075}px Georgia, "Times New Roman", serif`;
      g.fillStyle = '#ffd36b';
      g.textAlign = 'center';
      g.fillText('E = mc²', W * 0.3, H * 0.5);
      g.fillText('∫ x dx', W * 0.72, H * 0.52);
      g.fillText('a² + b² = c²', W * 0.5, H * 0.6);
      g.fillText('Σ 1/n²', W * 0.28, H * 0.69);
      g.fillText('π ≈ 3.14159', W * 0.68, H * 0.7);
      g.globalAlpha = 1;
    }
  }

  // ---- Kai
  function kaiApp(t, st) {
    const noT = kaiNoLine ? t - kaiNoLine.no : -1;
    const shakeW = Q.kai.reduce((m, w) => Math.max(m, t >= w.start ? Math.max(0, 1 - (t - w.start) / 0.25) : 0), 0);
    if (noT >= -0.02) {
      // "I said no." – black, a small white "no."
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      const later = A.waiting && t > A.waiting.start - 0.3;
      if (!later) {
        const noWord = kaiNoLine.words.at(-1);
        const shown = t >= noWord.start ? 'no.' : '';
        const cur = Math.floor(t * 2) % 2 === 0;
        g.font = UI(W * 0.13, 500);
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillStyle = '#fff';
        const tw = g.measureText(shown).width;
        g.fillText(shown, W / 2 - tw / 2, H * 0.47);
        if (cur) g.fillRect(W / 2 + tw / 2 + 4, H * 0.47 - W * 0.065, W * 0.016, W * 0.13);
        return;
      }
      // the email he never wrote: empty, a blinking cursor (dark mode – a white page burns out in the close-up)
      g.fillStyle = '#121a19';
      g.fillRect(0, H * 0.06, W, H * 0.88);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = '#f2f5f4';
      g.font = UI(W * 0.085, 700);
      g.fillText('New Message', W * 0.07, H * 0.2);
      // Send – greyed out
      g.fillStyle = '#2b3634';
      rr(g, W * 0.68, H * 0.175, W * 0.25, H * 0.05, H * 0.025);
      g.fill();
      centered(g, 'Send', W * 0.805, H * 0.2, UI(W * 0.055, 700), '#5d6b68');
      g.font = UI(W * 0.062, 500);
      g.fillStyle = '#7d8a87';
      g.fillText('To:', W * 0.07, H * 0.28);
      g.fillText('Subj:', W * 0.07, H * 0.345);
      g.fillStyle = '#f2f5f4';
      g.fillText('boss', W * 0.2, H * 0.28);
      g.font = UI(W * 0.058, 600);
      g.fillText('Re: Re: Re: URGENT', W * 0.25, H * 0.345);
      g.strokeStyle = '#2b3634';
      g.lineWidth = 3;
      for (const y of [0.31, 0.375]) {
        g.beginPath();
        g.moveTo(W * 0.07, H * y);
        g.lineTo(W * 0.93, H * y);
        g.stroke();
      }
      if (Math.floor(t * 2) % 2 === 0) {
        g.fillStyle = cfg.ui;
        g.fillRect(W * 0.07, H * 0.405, W * 0.016, W * 0.11);
      }
      return;
    }
    // a counter of today's requests, the quoted requests slamming in as notifications
    g.save();
    if (shakeW > 0) g.translate((hash(Math.floor(t * 40)) - 0.5) * 18 * shakeW, (hash(Math.floor(t * 40) + 9) - 0.5) * 12 * shakeW);
    const c0 = A.requests ? A.requests.start : 0;
    const n = Math.floor(8000 * smooth01((t - c0 + 0.1) / 1.4));
    centered(g, 'Requests today', W / 2, H * 0.2, UI(W * 0.05, 600), '#9fe8d2');
    centered(g, n.toLocaleString('en-US'), W / 2, H * 0.28, UI(W * 0.17, 800), '#fff');
    const shown = Q.kai.filter((w) => t >= w.start - 0.02);
    shown.forEach((w, i) => {
      const k = pop(clamp((t - w.start + 0.02) / 0.18, 0, 1));
      const y = H * 0.36 + i * H * 0.115;
      g.save();
      g.translate(W / 2, y + H * 0.045);
      g.scale(k, k);
      g.rotate((hash(i * 7) - 0.5) * 0.08);
      card(g, -W * 0.43, -H * 0.045, W * 0.86, H * 0.09, 'rgba(240,244,248,.95)', 20);
      g.fillStyle = '#0f8f6e';
      rr(g, -W * 0.39, -H * 0.028, H * 0.056, H * 0.056, 11);
      g.fill();
      g.fillStyle = '#1a1d22';
      g.font = UI(W * 0.068, 800);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(w.words.filter((x) => t >= x.start - 0.02).map((x) => x.word.replace(/[“”"]/g, '')).join(' '), -W * 0.39 + H * 0.07, 0);
      g.restore();
    });
    g.restore();
  }

  /** the group's chorus: big on the screen ("Hi, Lumi."), "What?" small and trembling */
  function chorus(t, l) {
    g.fillStyle = 'rgba(5,6,10,.62)';
    g.fillRect(0, 0, W, H);
    const scared = !/^hi/i.test(l.text);
    const words = l.words.map((w) => w.word);
    if (scared) {
      // "What?" – smaller, trembling, one word under the other
      g.save();
      g.translate(W / 2 + (hash(Math.floor(t * 30)) - 0.5) * 8, H * 0.44 + (hash(Math.floor(t * 30) + 3) - 0.5) * 8);
      words.forEach((wd, i) => {
        const k = smooth01((t - l.words[i].start + 0.05) / 0.12);
        g.globalAlpha = k;
        centered(g, wd, 0, (i - (words.length - 1) / 2) * W * 0.17, UI(W * 0.13, 600), '#dfe6ff', W * 0.86);
      });
      g.globalAlpha = 1;
      g.restore();
      return;
    }
    const k = pop(clamp((t - l.start + 0.1) / 0.25, 0, 1));
    g.save();
    g.translate(W / 2, H * 0.45);
    g.scale(k, k);
    // a chat-style bubble on the screen
    g.font = UI(W * 0.15, 800);
    const tw = Math.min(W * 0.8, g.measureText(words.join(' ')).width) + W * 0.12;
    g.fillStyle = cfg.ui;
    rr(g, -tw / 2, -H * 0.075, tw, H * 0.15, H * 0.06);
    g.fill();
    g.beginPath();
    g.moveTo(-tw / 2 + W * 0.08, H * 0.07);
    g.lineTo(-tw / 2 + W * 0.04, H * 0.125);
    g.lineTo(-tw / 2 + W * 0.17, H * 0.07);
    g.fill();
    centered(g, words.join(' '), 0, 0, UI(W * 0.15, 800), '#fff', W * 0.8);
    g.restore();
  }

  // ------------------------------------------------------------ frame
  let lastKey = '';
  function draw(t, st, appK, chorusLine, black) {
    if (black >= 1) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
    } else {
      if (appK > 0) app(t, st);
      if (appK < 1) {
        // the lock screen slides up while unlocking
        g.save();
        g.globalAlpha = 1 - appK;
        g.translate(0, -appK * H * 0.35);
        lock(t, st);
        g.restore();
      }
      if (chorusLine) chorus(t, chorusLine);
      if (black > 0) {
        g.fillStyle = `rgba(0,0,0,${black})`;
        g.fillRect(0, 0, W, H);
      }
    }
    if (crack) g.drawImage(crack, 0, 0);
    // the glass: a soft diagonal sheen, a front camera hole (not on Tim's old model)
    const sh = g.createLinearGradient(0, 0, W, H);
    sh.addColorStop(0, 'rgba(255,255,255,0)');
    sh.addColorStop(0.42, 'rgba(255,255,255,0)');
    sh.addColorStop(0.5, 'rgba(255,255,255,.07)');
    sh.addColorStop(0.58, 'rgba(255,255,255,0)');
    g.fillStyle = sh;
    g.fillRect(0, 0, W, H);
    if (cfg.hole) {
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(W / 2, W * 0.07, W * 0.028, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(80,110,160,.6)';
      g.beginPath();
      g.arc(W / 2 - W * 0.008, W * 0.065, W * 0.008, 0, Math.PI * 2);
      g.fill();
    }
    // rounded corners of the display
    g.fillStyle = '#000';
    g.beginPath();
    g.rect(0, 0, W, H);
    g.roundRect(0, 0, W, H, W * cfg.corner);
    g.fill('evenodd');
    tex.needsUpdate = true;
  }

  return {
    mesh,
    W,
    H,
    /** brightness of the screen now (for the light it throws) */
    glow: 0,
    update(t) {
      const st = talk.at(t);
      let appK = activeAt(t);
      // Kai: after "no." his screen stays black-ish until his last line
      const chorusLine = choruses.find(([a, b]) => t >= a && t < b)?.[2] ?? null;
      let black = 0;
      if (who === 'kai') black = st.dead;
      const animated = appK > 0 && appK < 1 ? true : appK > 0 || !!chorusLine;
      const fps = animated ? 24 : 2;
      const key = `${Math.floor(t * fps)}|${appK.toFixed(2)}|${chorusLine ? chorusLine.start : ''}|${black.toFixed(2)}|${st.battery}|${st.timer > 0 ? Math.floor(st.timer) : -1}|${clockText(t)}`;
      // brightness: dim lock screen, bright while it talks or the chorus shows
      const b = (cfg.dim + (1 - cfg.dim) * Math.max(appK, chorusLine ? 0.85 : 0)) * (1 - black);
      mat.color.setScalar(b * cfg.bright);
      this.glow = b;
      if (key !== lastKey) {
        lastKey = key;
        draw(t, st, appK, chorusLine, black);
      }
    },
    dispose() {
      tex.dispose();
      mat.dispose();
      mesh.geometry.dispose();
    },
  };
}
