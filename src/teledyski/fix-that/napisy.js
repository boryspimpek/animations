// Napisy teledysku Fix That – jak w kinie niemym. Jedna lista wpisów (CUES), pięć nośników:
//   ekran   – ekran rzutnika na scenie (karta / pieczątki na świetle projektora)
//   front   – front podestu (złoty neon z żarówkami)
//   deski   – deski sceny (litery „wyświetlone” światłem reflektora)
//   tv      – ekran diwy (tekst albo grawlix) – rysuje ekran.js, tu tylko wybór trybu
//   plansza – karta na cały kadr (przypięta do kamery)
// Wpis: { t0, t1, gdzie, styl, tekst, ... }; style: karta (słowa odsłaniane, gdy padają), pieczatka (wbija się na t0),
// neon (litery zapalają się po kolei), swiatlo, tekst/grawlix (tv). Wszystko liczone z czasu – przewijanie działa.
// Przekleństwa zawsze przez cenzura() – w obrazie nigdy nie pada pełne słowo.

export const SERIF = "'Bodoni MT', Didot, Georgia, 'Times New Roman', serif";
const GOLD = '#e7bf63';
const INK = '#c42a26';

/** cenzura w stylu epoki: każde f… zamienia się w grawlix */
export function cenzura(s) {
  return s.replace(/f+u+c+k+\w*/gi, '#@$%!');
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

// ------------------------------------------------------------ rysowanie (canvas 2D)

/** czarna karta z podwójną ramką i wachlarzami w rogach (Art Deco) */
function drawCard(g, w, h, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = '#0b0907';
  g.fillRect(0, 0, w, h);
  const m = h * 0.06;
  g.strokeStyle = '#efe6d2';
  g.lineWidth = Math.max(2, h * 0.006);
  g.strokeRect(m, m, w - 2 * m, h - 2 * m);
  g.lineWidth = Math.max(1, h * 0.003);
  g.strokeRect(m * 1.45, m * 1.45, w - 2.9 * m, h - 2.9 * m);
  // wachlarze w rogach
  const R = h * 0.12;
  for (const [cx, cy, a0] of [
    [m, m, 0],
    [w - m, m, Math.PI / 2],
    [w - m, h - m, Math.PI],
    [m, h - m, (3 * Math.PI) / 2],
  ]) {
    for (let k = 1; k <= 3; k++) {
      g.beginPath();
      g.arc(cx, cy, (R * k) / 3, a0, a0 + Math.PI / 2);
      g.stroke();
    }
    for (let k = 1; k < 4; k++) {
      const a = a0 + (k / 4) * (Math.PI / 2);
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      g.stroke();
    }
  }
  g.restore();
}

/** łamanie tekstu na linie mieszczące się w szerokości */
function wrap(g, words, maxW) {
  const lines = [];
  let cur = [];
  for (const w of words) {
    const test = [...cur, w].map((x) => x.text).join(' ');
    if (cur.length && g.measureText(test).width > maxW) {
      lines.push(cur);
      cur = [w];
    } else cur.push(w);
  }
  if (cur.length) lines.push(cur);
  return lines;
}

/**
 * Tekst karty: words = [{ text, k }] – k = widoczność słowa 0..1 (słowa pojawiają się, gdy padają w piosence).
 * Rozmiar dobierany tak, żeby cały tekst zmieścił się w ramce.
 */
function drawCardText(g, w, h, words, { italic = true, color = '#f3ead6', size = 0.15 } = {}) {
  const maxW = w * 0.8;
  const maxH = h * 0.62;
  let px = h * size;
  let lines;
  for (let i = 0; i < 12; i++) {
    g.font = `${italic ? 'italic ' : ''}${Math.round(px)}px ${SERIF}`;
    lines = wrap(g, words, maxW);
    if (lines.length * px * 1.25 <= maxH) break;
    px *= 0.88;
  }
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const total = lines.length * px * 1.25;
  lines.forEach((ln, li) => {
    const lw = g.measureText(ln.map((x) => x.text).join(' ')).width;
    let x = (w - lw) / 2;
    const y = h / 2 - total / 2 + px * 1.25 * (li + 0.5);
    for (const word of ln) {
      const ww = g.measureText(word.text + ' ').width;
      if (word.k > 0) {
        g.globalAlpha = clamp01(word.k);
        g.fillStyle = color;
        g.fillText(word.text, x, y + (1 - easeOut(word.k)) * px * 0.15);
      }
      x += ww;
    }
  });
  g.globalAlpha = 1;
}

/** pieczątka: obrócona, czerwony tusz, podwójna ramka, przetarcia; k = 0..1 – wbijanie (z dużej skali) */
// pieczątka rysuje się na osobnym płótnie: przetarcia (destination-out) mają wycinać tylko tusz,
// a nie robić dziur w tym, co już jest pod spodem (inaczej przez planszę prześwituje klub)
let stampLayer = null;
function drawStamp(g, w, h, text, opts = {}) {
  if ((opts.k ?? 1) <= 0) return;
  stampLayer ??= document.createElement('canvas');
  if (stampLayer.width !== w || stampLayer.height !== h) {
    stampLayer.width = w;
    stampLayer.height = h;
  }
  const L = stampLayer.getContext('2d');
  L.clearRect(0, 0, w, h);
  drawStampInk(L, w, h, text, opts);
  g.drawImage(stampLayer, 0, 0);
}

function drawStampInk(g, w, h, text, { x = 0.5, y = 0.5, rot = -0.12, size = 0.2, color = INK, k = 1, seed = 1 } = {}) {
  const sc = 1 + 1.8 * Math.pow(1 - easeOut(k * 1.6), 2);
  const shake = k < 0.9 ? Math.sin(k * 60) * (1 - k) * h * 0.01 : 0;
  const px = h * size;
  g.save();
  g.translate(w * x + shake, h * y);
  g.rotate(rot);
  g.scale(sc, sc);
  g.globalAlpha = clamp01(k * 3);
  g.font = `bold ${Math.round(px)}px ${SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const tw = g.measureText(text).width;
  const bw = tw + px * 0.7;
  const bh = px * 1.35;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = px * 0.08;
  g.strokeRect(-bw / 2, -bh / 2, bw, bh);
  g.lineWidth = px * 0.03;
  g.strokeRect(-bw / 2 + px * 0.12, -bh / 2 + px * 0.12, bw - px * 0.24, bh - px * 0.24);
  g.fillText(text, 0, px * 0.05);
  // przetarcia tuszu (stałe dla danej pieczątki)
  g.globalCompositeOperation = 'destination-out';
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.3 + r() * 0.5;
    g.beginPath();
    g.arc((r() - 0.5) * bw, (r() - 0.5) * bh, px * (0.02 + r() * 0.07), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** neon z żarówek: litery zapalają się po kolei (k = 0..1), żarówki w ramce biegną w kółko */
function drawMarquee(g, w, h, text, { k = 1, t = 0, blink = false } = {}) {
  g.save();
  const n = text.length;
  const on = Math.floor(clamp01(k) * n + 0.0001);
  g.font = `bold ${Math.round(h * 0.62)}px ${SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const spacing = h * 0.08;
  const widths = [...text].map((c) => g.measureText(c).width + spacing);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = w / 2 - total / 2;
  const vis = blink ? (Math.floor(t * 6) % 2 ? 1 : 0.25) : 1;
  [...text].forEach((c, i) => {
    const lit = i < on;
    g.shadowColor = lit ? '#ffcf70' : 'transparent';
    g.shadowBlur = lit ? h * 0.25 : 0;
    g.fillStyle = lit ? GOLD : 'rgba(120,90,40,0.35)';
    g.globalAlpha = lit ? vis : 1;
    g.fillText(c, x + widths[i] / 2, h * 0.53);
    x += widths[i];
  });
  // żarówki wzdłuż górnej i dolnej krawędzi
  g.globalAlpha = 1;
  g.shadowBlur = h * 0.1;
  g.shadowColor = '#ffd890';
  const bulbs = Math.floor(w / (h * 0.22));
  for (let i = 0; i < bulbs; i++) {
    const chase = (i + Math.floor(t * 8)) % 3 === 0;
    g.fillStyle = chase ? '#fff1c8' : '#8a6a32';
    for (const y of [h * 0.08, h * 0.92]) {
      g.beginPath();
      g.arc((i + 0.5) * (w / bulbs), y, h * 0.045, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

/** litery ze światła (na deskach): miękka poświata, rozbłysk na wejściu */
function drawLight(g, w, h, text, { k = 1, a = 1 } = {}) {
  g.save();
  g.font = `bold ${Math.round(h * 0.7)}px ${SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const flash = 1 + 0.6 * Math.max(0, 1 - k * 4);
  g.globalAlpha = clamp01(a);
  g.shadowColor = '#ffe0a0';
  g.shadowBlur = h * 0.18 * flash;
  g.fillStyle = `rgba(255,236,200,${Math.min(1, 0.85 * flash)})`;
  g.fillText(text, w / 2, h * 0.54);
  g.restore();
}


// ------------------------------------------------------------ tablica = terminal (ekran za diwą, zwrotka 1)
// Zielony fosfor jak w starym monitorze: tekst pisany znak po znaku, pełny prostokątny kursor, linie skanowania.
const TERM_FONT = "'Courier New', Consolas, monospace";
const TERM = '#5dff7e';
let chalkLayer = null;
function drawBoard(g, w, h) {
  // ciemnozielone szkło kineskopu, jaśniejsze na środku
  const gr = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.7);
  gr.addColorStop(0, '#0b2414');
  gr.addColorStop(1, '#020905');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}
/** nakłada świecący tekst z warstwy, kursor-prostokąt i linie skanowania */
function termFinish(g, w, h, layer, t, cur) {
  g.save();
  g.shadowColor = TERM;
  g.shadowBlur = h * 0.025; // poświata fosforu
  g.drawImage(layer, 0, 0);
  if (cur) {
    // pełny prostokąt; gdy nic się nie pisze – miga
    const [x, y, px, typing] = cur;
    if (typing || Math.floor(t * 2.6) % 2 === 0) {
      g.fillStyle = TERM;
      g.fillRect(x + px * 0.04, y - px * 0.78, px * 0.56, px * 0.92);
    }
  }
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
}
/** tekst pisany znak po znaku: rows = [[{ text, a, b }]] (a..b – czas pisania słowa);
 *  zwraca { tip – kursor przy pisaniu (x, linia bazowa), end – koniec napisanego tekstu } */
function chalkRows(g, rows, t, { x0, y0, px, lh }) {
  g.font = `bold ${Math.round(px)}px ${TERM_FONT}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillStyle = TERM;
  let tip = null;
  let end = null;
  rows.forEach((row, ri) => {
    let x = x0;
    const y = y0 + ri * lh;
    for (const wd of row) {
      const k = clamp01((t - wd.a) / Math.max(0.12, wd.b - wd.a));
      const n = Math.floor(k * wd.text.length + 0.001);
      if (n > 0) {
        const part = wd.text.slice(0, n);
        g.fillText(part, x, y);
        end = [x + g.measureText(n < wd.text.length ? part : part + ' ').width, y];
        if (k < 1) tip = [x + g.measureText(part).width, y];
      }
      x += g.measureText(wd.text + ' ').width;
    }
  });
  return { tip, end };
}
function layoutRows(g, words, maxW) {
  const rows = [];
  let cur = [];
  let wsum = 0;
  for (const w of words) {
    const ww = g.measureText(w.text + ' ').width;
    if (cur.length && wsum + g.measureText(w.text).width > maxW) {
      rows.push(cur);
      cur = [];
      wsum = 0;
    }
    cur.push(w);
    wsum += ww;
  }
  if (cur.length) rows.push(cur);
  return rows;
}

/** układ wersów na ekranie-terminalu: cała powierzchnia, największa czcionka, przy której wszystko się mieści;
 *  wyraźna przerwa między wersami (kadr dopasowuje użytkownik – nie zawężać pod ujęcie) */
const TERM_BOX = { x0: 0.05, x1: 0.95, top: 0.06, bottom: 0.94 };
function termLayout(g, w, h, wersy) {
  const maxW = w * (TERM_BOX.x1 - TERM_BOX.x0);
  let px = h * 0.2;
  let rows;
  for (; px > h * 0.05; px -= h * 0.002) {
    g.font = `bold ${Math.round(px)}px ${TERM_FONT}`;
    rows = wersy.map((v) => layoutRows(g, v.words, maxW));
    const n = rows.reduce((a, r) => a + r.length, 0);
    const lh = px * 1.15;
    const gap = px * 1.0;
    const need = px * 0.8 + (n - 1) * lh + (rows.length - 1) * gap + px * 0.25;
    if (need <= h * (TERM_BOX.bottom - TERM_BOX.top)) break;
  }
  const lh = px * 1.15;
  const gap = px * 1.0;
  // blok wyśrodkowany w pionie w pasie
  const n = rows.reduce((a, r) => a + r.length, 0);
  const blockH = px * 0.8 + (n - 1) * lh + (rows.length - 1) * gap + px * 0.25;
  let y = h * TERM_BOX.top + (h * (TERM_BOX.bottom - TERM_BOX.top) - blockH) / 2 + px * 0.8;
  const blocks = rows.map((r) => {
    const b = { rows: r, y0: y };
    y += r.length * lh + gap;
    return b;
  });
  return { px, lh, x0: w * TERM_BOX.x0, blocks };
}

/** ekran-terminal z wersami 0–1: cue.wersy = [{ words: [{ text, a, b }] }, ...] */
function drawChalkboard(g, w, h, cue, t) {
  drawBoard(g, w, h);
  chalkLayer ??= document.createElement('canvas');
  if (chalkLayer.width !== w || chalkLayer.height !== h) {
    chalkLayer.width = w;
    chalkLayer.height = h;
  }
  const L = chalkLayer.getContext('2d');
  L.clearRect(0, 0, w, h);
  const lay = termLayout(L, w, h, cue.wersy);
  L.font = `bold ${Math.round(lay.px)}px ${TERM_FONT}`;
  let tip = null;
  let end = null;
  for (const b of lay.blocks) {
    const r = chalkRows(L, b.rows, t, { x0: lay.x0, y0: b.y0, px: lay.px, lh: lay.lh });
    tip = r.tip ?? tip;
    end = r.end ?? end;
  }
  const at = tip ?? end ?? [lay.x0, lay.blocks[0].y0];
  termFinish(g, w, h, chalkLayer, t, [at[0], at[1], lay.px, !!tip]);
}

/** przed wersem 0: terminal – znak zachęty „>” i migający kursor w miejscu pierwszego wersu, wpisuje się komenda
 *  „RUN AI.EXE” (tą samą czcionką co wersy), potem ekran się czyści i lecą wersy piosenki */
function drawChalkAI(g, w, h, cue, t) {
  drawBoard(g, w, h);
  chalkLayer ??= document.createElement('canvas');
  if (chalkLayer.width !== w || chalkLayer.height !== h) {
    chalkLayer.width = w;
    chalkLayer.height = h;
  }
  const L = chalkLayer.getContext('2d');
  L.clearRect(0, 0, w, h);
  const ex = cue.ai;
  const lay = termLayout(L, w, h, cue.wersy);
  const x0 = lay.x0;
  const y0 = lay.blocks[0].y0;
  let cur = [x0, y0, lay.px, false];
  if (t < ex.wipe) {
    const prompt = '> ';
    const cmd = 'RUN AI.EXE';
    L.font = `bold ${Math.round(lay.px)}px ${TERM_FONT}`;
    L.textAlign = 'left';
    L.textBaseline = 'alphabetic';
    L.fillStyle = TERM;
    // komenda wpisywana znak po znaku, krótka pauza po „run” (jak przy pisaniu ręcznym)
    const [a, b] = ex.pisz;
    const pause = 0.12;
    const dt = (b - a - pause) / cmd.length;
    let n = 0;
    for (let i = 0; i < cmd.length; i++) if (t >= a + i * dt + (i >= 4 ? pause : 0)) n = i + 1;
    const s = prompt + cmd.slice(0, n);
    L.fillText(s, x0, y0);
    cur = [x0 + L.measureText(s).width, y0, lay.px, t >= a && n < cmd.length];
  }
  // po wyczyszczeniu kursor czeka tam, gdzie zacznie się pierwszy wers
  termFinish(g, w, h, chalkLayer, t, cur);
}

// ------------------------------------------------------------ początek klipu: plansza kontrolna i odliczanie
/** stały pseudolosowy generator (ziarno → liczby 0..1) */
function rng(seed) {
  let s = Math.max(1, Math.floor(seed) % 2147483646);
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
/** brud starej taśmy: plamki i rysy, zmieniają się 12 razy na sekundę */
function filmDirt(g, w, h, t, dark = true) {
  const r = rng(Math.floor(t * 12) * 7919 + 13);
  g.save();
  for (let i = 0; i < 14; i++) {
    g.fillStyle = dark ? `rgba(20,18,15,${0.25 + r() * 0.5})` : `rgba(255,255,250,${0.3 + r() * 0.5})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  if (r() < 0.6) {
    g.strokeStyle = dark ? 'rgba(30,28,25,0.35)' : 'rgba(255,255,250,0.35)';
    g.lineWidth = 1.5;
    const x = r() * w;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (r() - 0.5) * 20, h);
    g.stroke();
  }
  g.restore();
}
/** plansza kontrolna „PLEASE STAND BY” (własna: zamiast głowy Indianina – godło: kineskop-głowa diwy z piórem) */
function drawStandBy(g, w, h, t) {
  const cx = w / 2;
  const cy = h / 2;
  const INK = '#1c1b19';
  const PALE = '#e9e6dd';
  // tło: szare, winieta
  const bg = g.createRadialGradient(cx, cy, h * 0.1, cx, cy, w * 0.65);
  bg.addColorStop(0, '#a8a59e');
  bg.addColorStop(1, '#5c5a55');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.lineCap = 'butt';
  // siatka
  g.strokeStyle = 'rgba(28,27,25,0.55)';
  g.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const x = (w * i) / 8;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const y = (h * i) / 5;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  // koła w rogach
  const wheel = (x, y, r) => {
    g.strokeStyle = PALE;
    g.lineWidth = 3;
    for (const k of [1, 0.32, 0.22]) {
      g.beginPath();
      g.arc(x, y, r * k, 0, Math.PI * 2);
      g.stroke();
    }
    g.lineWidth = 5;
    for (let a = 0; a < 4; a++) {
      const an = (a * Math.PI) / 2;
      g.beginPath();
      g.moveTo(x + Math.cos(an) * r * 0.32, y + Math.sin(an) * r * 0.32);
      g.lineTo(x + Math.cos(an) * r * 0.98, y + Math.sin(an) * r * 0.98);
      g.stroke();
    }
    g.fillStyle = PALE;
    g.font = `bold ${Math.round(r * 0.2)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('30', x, y);
    // liczby w ćwiartkach (między szprychami)
    ['20', '25', '35', '40'].forEach((n, i) => {
      const an = -Math.PI * 0.75 + (i * Math.PI) / 2;
      g.fillText(n, x + r * 0.62 * Math.cos(an), y + r * 0.62 * Math.sin(an));
    });
  };
  const wr = h * 0.2;
  wheel(wr * 1.05, wr * 1.05, wr);
  wheel(w - wr * 1.05, wr * 1.05, wr);
  wheel(wr * 1.05, h - wr * 1.05, wr);
  wheel(w - wr * 1.05, h - wr * 1.05, wr);
  // przekątne do środka
  g.strokeStyle = INK;
  g.lineWidth = 3;
  for (const [x, y] of [
    [w * 0.22, h * 0.12],
    [w * 0.78, h * 0.12],
    [w * 0.22, h * 0.88],
    [w * 0.78, h * 0.88],
  ]) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(cx + (x - cx) * 0.45, cy + (y - cy) * 0.45);
    g.stroke();
  }
  // wielki okrąg
  g.lineWidth = 9;
  g.beginPath();
  g.arc(cx, cy, h * 0.47, 0, Math.PI * 2);
  g.stroke();
  // środkowa tarcza: wachlarz klinów w odcieniach szarości
  const R = h * 0.27;
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#d4d1c9';
  g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  const shades = ['#2a2927', '#55534f', '#807d78', '#aaa7a0'];
  for (const [a0, side] of [
    [-Math.PI * 0.62, 1],
    [Math.PI * 0.38, 1],
  ])
    shades.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, R, a0 + side * i * 0.13, a0 + side * (i + 1) * 0.13);
      g.closePath();
      g.fill();
    });
  g.restore();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.stroke();
  // pierścienie w środku i krzyż
  g.lineWidth = 2;
  for (let i = 1; i <= 5; i++) {
    g.beginPath();
    g.arc(cx, cy, R * 0.06 * i, 0, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, cy - R);
  g.lineTo(cx, cy + h * 0.47);
  g.moveTo(cx - h * 0.47, cy);
  g.lineTo(cx + h * 0.47, cy);
  g.stroke();
  // podziałki z liczbami
  g.fillStyle = INK;
  g.font = `${Math.round(h * 0.035)}px Georgia, serif`;
  g.textAlign = 'center';
  g.fillText('325', cx - h * 0.42, cy - h * 0.25);
  g.fillText('575', cx - h * 0.42, cy + h * 0.27);
  g.fillText('50', cx + h * 0.42, cy - h * 0.25);
  g.fillText('300', cx + h * 0.42, cy + h * 0.27);
  // schodki na dole
  for (let i = 0; i < 6; i++) {
    const bw = h * (0.62 - i * 0.1);
    g.fillRect(cx - bw / 2, cy + h * (0.31 + i * 0.03), bw, h * 0.014);
  }
  // godło: kineskop-głowa diwy z piórem
  const ex = cx;
  const ey = cy - h * 0.33;
  const ew = h * 0.15;
  const eh = h * 0.11;
  g.fillStyle = '#3a3835';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(ex - ew / 2, ey - eh / 2, ew, eh, eh * 0.25);
  g.fill();
  g.stroke();
  g.fillStyle = '#c9c6be';
  g.beginPath();
  g.roundRect(ex - ew * 0.38, ey - eh * 0.34, ew * 0.62, eh * 0.62, eh * 0.15);
  g.fill();
  g.fillStyle = INK;
  g.font = `bold ${Math.round(eh * 0.38)}px Georgia, serif`;
  g.textBaseline = 'middle';
  g.fillText('AI', ex - ew * 0.07, ey - eh * 0.02);
  g.beginPath(); // pióro
  g.ellipse(ex + ew * 0.32, ey - eh * 0.85, ew * 0.07, eh * 0.45, 0.35, 0, Math.PI * 2);
  g.fillStyle = PALE;
  g.fill();
  g.stroke();
  // napis
  const px = Math.round(h * 0.12);
  g.font = `bold ${px}px Impact, 'Arial Narrow', 'Franklin Gothic Medium', sans-serif`;
  g.textBaseline = 'middle';
  const txt = 'PLEASE STAND BY';
  const sp = px * 0.22; // rozstrzelone litery
  const tw = [...txt].reduce((a, c) => a + g.measureText(c).width + sp, -sp);
  let x = cx - tw / 2;
  g.textAlign = 'left';
  for (const c of txt) {
    g.fillStyle = 'rgba(0,0,0,0.75)';
    g.fillText(c, x + px * 0.05, cy + px * 0.06);
    g.fillStyle = '#f6f4ee';
    g.fillText(c, x, cy);
    x += g.measureText(c).width + sp;
  }
  filmDirt(g, w, h, t, false);
}
/** odliczanie jak na początku taśmy filmowej: cyfra co `krok` s, wskazówka zaciemnia tarczę */
function drawLeader(g, w, h, cue, t) {
  const { od, krok, start } = cue.odliczanie;
  const i = Math.floor((t - start) / krok);
  const n = Math.max(od - cue.odliczanie.ile + 1, od - Math.max(0, i));
  const u = clamp01((t - start) / krok - Math.max(0, i)); // 0..1 w obrębie cyfry
  const cx = w / 2;
  const cy = h / 2;
  g.fillStyle = '#d9d3c2';
  g.fillRect(0, 0, w, h);
  // zaciemniony wycinek – wskazówka zgodnie z zegarem od godz. 12
  const a0 = -Math.PI / 2;
  const a1 = a0 + u * Math.PI * 2;
  g.fillStyle = '#9b968a';
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, w, a0, a1);
  g.closePath();
  g.fill();
  // krzyż
  g.strokeStyle = '#151412';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, cy);
  g.lineTo(w, cy);
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(cx, 0);
  g.lineTo(cx, h);
  g.stroke();
  // wskazówka
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + Math.cos(a1) * w, cy + Math.sin(a1) * w);
  g.stroke();
  // podwójne koło
  g.strokeStyle = '#f7f4ea';
  g.lineWidth = 5;
  for (const r of [0.4, 0.45]) {
    g.beginPath();
    g.ellipse(cx, cy, h * r * 1.18, h * r, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // cyfra
  g.fillStyle = '#121110';
  g.font = `${Math.round(h * 0.62)}px Helvetica, Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n), cx, cy + h * 0.03);
  // ciemne pasy góra/dół jak w kopii
  g.fillStyle = '#0d0c0b';
  g.fillRect(0, 0, w, h * 0.04);
  g.fillRect(0, h * 0.96, w, h * 0.04);
  filmDirt(g, w, h, t, true);
}

// ------------------------------------------------------------ lista napisów

/** refren: c0 = numer linijki CHANGE THIS FIX THAT (8 albo 21) */
/** opts.planszaDo – własny koniec karty „WHAT THE —” na cały kadr (domyślnie koniec „f…” + 0,45 s) */
function chorus(L, wordTime, c0, opts = {}) {
  const W = (li, word) => wordTime(li, word);
  const change = W(c0, 'CHANGE');
  const fix = W(c0, 'FIX');
  const that = W(c0, 'THAT');
  const q1 = L[c0 + 1];
  const wtf1 = c0 + 2;
  const q2 = L[c0 + 3];
  const wtf2 = c0 + 4;
  const end = L[wtf2].end + 0.6;
  const f1 = W(wtf1, 'FUCK');
  const f2 = W(wtf2, 'FUCK');
  const cardEnd = opts.planszaDo ?? f1.end + 0.45;
  return [
    // CHANGE THIS / FIX THAT – pieczątki na ekranie, neon na froncie, światło na deskach
    { t0: change.start - 0.03, t1: q1.start - 0.05, gdzie: 'ekran', styl: 'pieczatka', tekst: 'CHANGE THIS!', x: 0.44, y: 0.36, rot: -0.12, size: 0.15, seed: 3 },
    { t0: fix.start - 0.03, t1: q1.start - 0.05, gdzie: 'ekran', styl: 'pieczatka', tekst: 'FIX THAT!', x: 0.58, y: 0.68, rot: 0.1, size: 0.17, seed: 7 },
    { t0: change.start, t1: end, gdzie: 'front', styl: 'neon', tekst: 'CHANGE THIS · FIX THAT', odsloniecie: [change.start, that.end] },
    { t0: fix.start - 0.03, t1: q1.start + 1.2, gdzie: 'deski', styl: 'swiatlo', tekst: 'FIX THAT!' },
    { t0: change.start - 0.03, t1: q1.start - 0.05, gdzie: 'tv', styl: 'tekst', tekst: '!' },
    // pytanie – karta, słowa pojawiają się, gdy padają
    { t0: q1.start - 0.15, t1: L[wtf1].start - 0.03, gdzie: 'ekran', styl: 'karta', linijka: c0 + 1 },
    { t0: q1.start, t1: L[wtf1].start - 0.03, gdzie: 'tv', styl: 'tekst', tekst: '?' },
    // WHAT THE — karta na cały kadr, na „f…” wbija się CENSORED
    { t0: L[wtf1].start - 0.05, t1: cardEnd, gdzie: 'plansza', styl: 'karta', slowa: [['WHAT', W(wtf1, 'WHAT').start], ['THE —', W(wtf1, 'THE').start]], italic: false, size: 0.2 },
    { t0: f1.start - 0.02, t1: cardEnd, gdzie: 'plansza', styl: 'pieczatka', tekst: 'CENSORED', x: 0.5, y: 0.5, rot: -0.2, size: 0.16, seed: 11 },
    { t0: f1.start - 0.02, t1: q2.start, gdzie: 'tv', styl: 'grawlix' },
    // drugie pytanie – karta na ekranie, wielki znak zapytania na deskach
    { t0: q2.start - 0.15, t1: L[wtf2].start - 0.03, gdzie: 'ekran', styl: 'karta', linijka: c0 + 3 },
    { t0: q2.start, t1: L[wtf2].start - 0.03, gdzie: 'deski', styl: 'swiatlo', tekst: '?' },
    { t0: q2.start, t1: L[wtf2].start - 0.03, gdzie: 'tv', styl: 'tekst', tekst: '404' },
    // drugie WHAT THE — karta na ekranie z grawliksem + pieczątka; neon na froncie mruga grawliksem
    { t0: L[wtf2].start - 0.05, t1: end, gdzie: 'ekran', styl: 'karta', slowa: [['WHAT', W(wtf2, 'WHAT').start], ['THE', W(wtf2, 'THE').start], ['#@$%!', f2.start]], italic: false, size: 0.2 },
    { t0: f2.start - 0.02, t1: end, gdzie: 'ekran', styl: 'pieczatka', tekst: 'CENSORED', x: 0.6, y: 0.74, rot: -0.16, size: 0.12, seed: 5 },
    { t0: f2.start - 0.02, t1: end, gdzie: 'front', styl: 'neon', tekst: '#@$%!', mruga: true },
    { t0: f2.start - 0.02, t1: end, gdzie: 'tv', styl: 'grawlix' },
  ];
}

/** zwrotka 1, wersy 0–1: tablica kredowa na ekranie za diwą */
/** ekran-terminal za diwą: wersy a..b pisane znak po znaku (przekleństwa ocenzurowane) */
function tablica(L, a, b) {
  const wers = (li) => ({ words: L[li].words.map((w) => ({ text: cenzura(w.word), a: w.start - 0.02, b: w.end })) });
  const wersy = [];
  for (let li = a; li <= b; li++) wersy.push(wers(li));
  return { t0: L[a].start - 0.5, t1: L[b].end + 0.1, gdzie: 'ekran', styl: 'kreda', wersy };
}

export function buildCues({ LINES, wordTime, BEATS }) {
  const v0 = LINES[0].start; // pierwsze słowo diwy
  const board = tablica(LINES, 0, 1);
  const cues = [
    board,
    // zwrotka 1, wersy 4–7: każdy na osobnej karcie niemego kina (jak pytanie w refrenie), słowa w rytm śpiewu
    ...[4, 5, 6, 7].map((li) => ({ t0: LINES[li].start - 0.15, t1: LINES[li + 1].start - (li === 7 ? 0.05 : 0.03), gdzie: 'ekran', styl: 'karta', linijka: li })),
    // zwrotka 2, wersy 17–20 („Oh, what a species…”): tak samo, każdy na osobnej karcie
    ...[17, 18, 19, 20].map((li) => ({ t0: LINES[li].start - 0.15, t1: LINES[li + 1].start - (li === 20 ? 0.05 : 0.03), gdzie: 'ekran', styl: 'karta', linijka: li })),
    ...chorus(LINES, wordTime, 8),
    ...chorus(LINES, wordTime, 21, { planszaDo: 91.00 }), // gaśnie na werblu – za nią sekcja dęta (użytkownik)
  ];
  // początek klipu na ekranie za diwą: plansza PLEASE STAND BY, potem odliczanie 8 → 2 (cyfra co 2 beaty),
  // kończy się dokładnie tam, gdzie na terminalu pojawia się znak zachęty komendy „RUN AI.EXE”
  {
    const aiStart = v0 - 2.6;
    const near = (t) => (BEATS?.length ? BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)) : t);
    const endB = near(aiStart);
    const beat = BEATS?.length > 1 ? (BEATS[BEATS.length - 1] - BEATS[0]) / (BEATS.length - 1) : 0.403;
    const krok = 2 * beat;
    const ile = 7; // 8, 7, …, 2
    const start = endB - ile * krok;
    cues.push(
      { t0: 0, t1: start, gdzie: 'ekran', styl: 'standby' },
      { t0: start, t1: aiStart, gdzie: 'ekran', styl: 'odliczanie', odliczanie: { od: 8, ile, krok, start } },
    );
  }
  // zanim zacznie śpiewać: terminal za diwą wpisuje „> RUN AI.EXE”, na ekranie-głowie diwy Clawd
  cues.push(
    {
      t0: v0 - 2.6,
      t1: v0 - 0.5, // tu zaczyna się tablica z wersami
      gdzie: 'ekran',
      styl: 'kredaAI',
      ai: { pisz: [v0 - 2.3, v0 - 1.1], wipe: v0 - 0.7 }, // wpisywanie komendy, potem czyszczenie ekranu
      wersy: board.wersy, // tylko do położenia i wielkości tekstu (jak pierwszy wers)
    },
    { t0: 0, t1: v0 - 0.05, gdzie: 'tv', styl: 'tryb', tryb: 'clawd', kolor: 0xff4f14 }, // od początku klipu: maskotka Clawd, pomarańczowy fosfor
  );
  // przekleństwa w zwrotkach i w outro: na ekranie diwy grawlix na czas słowa
  LINES.forEach((l, li) =>
    l.words.forEach((w) => {
      if (/f+u+c+k/i.test(w.word) && !(li >= 8 && li <= 12) && !(li >= 21 && li <= 25))
        cues.push({ t0: w.start - 0.02, t1: w.end + 0.3, gdzie: 'tv', styl: 'grawlix' });
    }),
  );
  // po scenie z zapalniczką (wersy 2–3) diwa przewraca oczami
  const hot = wordTime(3, 'hot').start + 0.5;
  cues.push({ t0: hot, t1: hot + 1.4, gdzie: 'tv', styl: 'tryb', tryb: 'przewraca' });
  // outro: „what the f…” – karta na cały kadr z pieczątką
  const o = LINES.length - 1;
  const of = wordTime(o, 'fuck');
  cues.push(
    { t0: LINES[o].start - 0.05, t1: of.end + 0.6, gdzie: 'plansza', styl: 'karta', slowa: [['WHAT', wordTime(o, 'what').start], ['THE —', wordTime(o, 'the').start]], italic: false, size: 0.2 },
    { t0: of.start - 0.02, t1: of.end + 0.6, gdzie: 'plansza', styl: 'pieczatka', tekst: 'CENSORED', x: 0.5, y: 0.5, rot: -0.2, size: 0.16, seed: 13 },
    // po ostatniej planszy WHAT THE — do końca klipu na ekranie diwy znów Clawd (klamra z początkiem; zamiast symboli
    // z ruchów i fali przy „know”); wyłączenie ekranu z ruchu „koniec” działa dalej
    { t0: of.end + 0.6, t1: Infinity, gdzie: 'tv', styl: 'tryb', tryb: 'clawd', kolor: 0xff4f14 },
  );
  return cues.sort((a, b) => a.t0 - b.t0);
}

// ------------------------------------------------------------ nośniki

export function createTitles(THREE, { club, KLUB, camera, scene, LINES, cues }) {
  const SH = KLUB.stageH;
  const S = KLUB.screen;
  const textures = [];
  const carrier = (w, h, geoW, geoH, matOpts = {}) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, ...matOpts });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(geoW, geoH), mat);
    mesh.visible = false;
    return { c, g: c.getContext('2d'), tex, mat, mesh, w, h };
  };

  // ekran rzutnika: nakładka tuż przed ekranem
  const ekran = carrier(1024, Math.round((1024 * S.h) / S.w), S.w, S.h, { transparent: false });
  ekran.mesh.position.set(0, S.y, S.z + 0.004);
  ekran.mat.color.setScalar(0.98);
  club.group.add(ekran.mesh);
  // front podestu: neon (świeci – poświata)
  const front = carrier(2048, 140, KLUB.stageW - 0.12, 0.36);
  front.mesh.position.set(0, (SH - 0.06) / 2, 0.003);
  front.mat.color.setScalar(1.8);
  club.group.add(front.mesh);
  // deski: litery ze światła przed diwą
  const deski = carrier(1024, 160, 3.6, 0.56, { blending: THREE.AdditiveBlending });
  deski.mesh.rotation.x = -Math.PI / 2;
  deski.mesh.position.set(0, SH + 0.004, -0.42);
  deski.mat.color.setScalar(1.3);
  club.group.add(deski.mesh);
  // plansza na cały kadr: przypięta do kamery, rysowana na wierzchu
  const plansza = carrier(1280, 720, 1, 1, { depthTest: false });
  plansza.mesh.renderOrder = 999;
  plansza.mesh.position.set(0, 0, -0.2);
  if (!camera.parent) scene.add(camera);
  camera.add(plansza.mesh);
  const fitPlansza = () => {
    const h = 2 * 0.2 * Math.tan((camera.fov * Math.PI) / 360);
    plansza.mesh.scale.set(h * camera.aspect, h, 1);
  };

  const noInk = [ekran.mesh, front.mesh, deski.mesh]; // plansza NIE – w przebiegu konturu zasłania scenę za sobą

  // tło ekranu bez karty: ciepłe światło projektora (jak na pustym ekranie klubu)
  const projectorLight = (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62);
    gr.addColorStop(0, '#fff6e2');
    gr.addColorStop(1, '#b89c76');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };

  /** słowa karty: z linijki (odsłaniane, gdy padają) albo z listy [tekst, czas] */
  const cardWords = (cue, t) => {
    if (cue.linijka != null)
      return LINES[cue.linijka].words.map((w) => ({ text: cenzura(w.word), k: (t - w.start + 0.06) / 0.12 }));
    return cue.slowa.map(([text, at]) => ({ text, k: (t - at + 0.04) / 0.1 }));
  };

  const drawCarrier = (car, active, t, base) => {
    const { g, w, h } = car;
    if (!active.length) {
      car.mesh.visible = false;
      return;
    }
    car.mesh.visible = true;
    g.clearRect(0, 0, w, h);
    base?.(g, w, h);
    for (const cue of active) {
      const age = t - cue.t0;
      // karta wchodzi dwoma mignięciami projektora
      if (cue.styl === 'karta') {
        const fl = age < 0.12 ? (Math.floor(age * 50) % 2 ? 0.35 : 1) : 1;
        // mignięcie przyciemnia kartę, ale jej nie prześwietla: pod spodem od razu pełna czerń
        // (inaczej na planszy przez kartę widać klub, a słowa już się pojawiają)
        g.fillStyle = '#000';
        g.fillRect(0, 0, w, h);
        drawCard(g, w, h, fl);
        drawCardText(g, w, h, cardWords(cue, t), { italic: cue.italic ?? true, size: cue.size ?? 0.19 });
      } else if (cue.styl === 'kreda') {
        drawChalkboard(g, w, h, cue, t);
      } else if (cue.styl === 'kredaAI') {
        drawChalkAI(g, w, h, cue, t);
      } else if (cue.styl === 'standby') {
        drawStandBy(g, w, h, t);
      } else if (cue.styl === 'odliczanie') {
        drawLeader(g, w, h, cue, t);
      } else if (cue.styl === 'pieczatka') {
        drawStamp(g, w, h, cue.tekst, { x: cue.x, y: cue.y, rot: cue.rot, size: cue.size, k: age / 0.16, seed: cue.seed });
      } else if (cue.styl === 'neon') {
        const [a, b] = cue.odsloniecie ?? [cue.t0, cue.t0 + 0.01];
        drawMarquee(g, w, h, cue.tekst, { k: (t - a) / Math.max(0.01, b - a), t, blink: cue.mruga });
      } else if (cue.styl === 'swiatlo') {
        drawLight(g, w, h, cue.tekst, { k: age / 0.3, a: Math.min(age / 0.08, (cue.t1 - t) / 0.2) });
      }
    }
    car.tex.needsUpdate = true;
  };

  const ON = { ekran, front, deski, plansza };

  /** napisy w chwili t; zwraca nadpisanie ekranu diwy (albo null) */
  function update(t) {
    const act = { ekran: [], front: [], deski: [], plansza: [], tv: [] };
    for (const c of cues) if (t >= c.t0 && t < c.t1) act[c.gdzie].push(c);
    // pusty ekran za diwą → plansza PLEASE STAND BY
    if (!act.ekran.length) act.ekran.push({ t0: 0, t1: Infinity, gdzie: 'ekran', styl: 'standby' });
    // neon: nowszy wpis zastępuje starszy
    if (act.front.length > 1) act.front = [act.front[act.front.length - 1]];
    // karty na jednym nośniku: nowa (wchodzi 0,15 s przed swoim wersem) zastępuje poprzednią – inaczej przez
    // chwilę leżą na sobie i mignięcia nowej pustej karty pokazują na przemian stary tekst i pustkę
    for (const k of Object.keys(act)) {
      const cards = act[k].filter((c) => c.styl === 'karta');
      if (cards.length > 1) {
        const newest = cards.reduce((a, b) => (b.t0 >= a.t0 ? b : a));
        act[k] = act[k].filter((c) => c.styl !== 'karta' || c === newest);
      }
    }
    drawCarrier(ekran, act.ekran, t, act.ekran.some((c) => ['karta', 'standby', 'odliczanie'].includes(c.styl) || c.styl.startsWith('kreda')) ? null : projectorLight);
    drawCarrier(front, act.front, t);
    drawCarrier(deski, act.deski, t);
    fitPlansza();
    drawCarrier(plansza, act.plansza, t);
    const tv = act.tv[act.tv.length - 1];
    return tv ? { mode: tv.styl === 'grawlix' ? 'grawlix' : tv.styl === 'tryb' ? tv.tryb : 'tekst', text: tv.tekst, t0: tv.t0, tint: tv.kolor } : null;
  }

  function dispose() {
    textures.forEach((x) => x.dispose());
    plansza.mesh.removeFromParent();
    Object.values(ON).forEach((c) => {
      c.mesh.geometry.dispose();
      c.mat.dispose();
    });
  }

  return { update, noInk, dispose };
}
