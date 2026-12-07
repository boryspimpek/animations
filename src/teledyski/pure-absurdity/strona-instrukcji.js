// Strona instrukcji montażu do wstawki L8 (gagi/napisy.js): rysunek strony na canvasie – białe kreski na przezroczystym
// tle, kolor nadaje materiał roli ('typoInk' = tusz, 'typoCoral' = pieczątki), więc strona zmienia się razem ze stylem.
// Duże śpiewane słowa NIE są tu narysowane – to osobne rzędy słów (odsłaniane na śpiew), tu jest dla nich miejsce.
// Układ w jednostkach strony: środek w (0, 0), wysokość 1, szerokość PW, y w górę.
import { FONTS } from './napisy.js';

/** Miejsca na stronie (wspólne dla rysunku i rzędów słów) */
export const PAGE = {
  corner: 0.07, // zagięty róg (przód: prawy górny, odwrót: lewy górny)
  rows: [0.2, 0.02], // wysokość rzędów dużych słów
  rowHeight: 0.15,
  stampFront: { x: 0.185, y: -0.282, rot: -0.2, h: 0.058 }, // NOT INCL. na dolnej krawędzi pudełka LOGIC
  stampBack: { x: 0.18, y: -0.235, rot: 0.17, h: 0.045 }, // NOT YOUR MANUAL – obok kaczki, nad podpisem
};

const K = 1400; // pikseli na jednostkę strony

/** rysunek jednej strony (back – odwrót: „zła strona” z innej instrukcji) → CanvasTexture */
export function drawManualPage(THREE, { PW, back = false }) {
  const c = document.createElement('canvas');
  c.width = Math.round(PW * K);
  c.height = K;
  const g = c.getContext('2d');
  const X = (x) => (x + PW / 2) * K;
  const Y = (y) => (0.5 - y) * K;
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = (pts) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
  };
  const line = (pts, w = 3, dash = null) => {
    g.lineWidth = w;
    g.setLineDash(dash ? dash.map((d) => d * K) : []);
    path(pts);
    g.stroke();
    g.setLineDash([]);
  };
  const circle = (x, y, r, w = 3, fill = false) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(X(x), Y(y), r * K, 0, Math.PI * 2);
    if (fill) g.fill();
    else g.stroke();
  };
  const text = (s, x, y, size, { align = 'left', weight = 'bold', font = FONTS.mono } = {}) => {
    g.font = `${weight} ${Math.round(size * K)}px ${font}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, X(x), Y(y));
  };
  const arrowHead = (x, y, ang, s = 0.014) => {
    path([
      [x - s * Math.cos(ang - 0.45), y - s * Math.sin(ang - 0.45)],
      [x, y],
      [x - s * Math.cos(ang + 0.45), y - s * Math.sin(ang + 0.45)],
    ]);
    g.stroke();
  };
  const numbered = (n, x, y, r = 0.022) => {
    circle(x, y, r, 3);
    text(n, x, y - 0.001, r * 1.25, { align: 'center' });
  };

  // ---------------------------------------------------------------- ramka z zagiętym rogiem i siatka
  const m = 0.03; // margines ramki
  const x0 = -PW / 2 + m;
  const x1 = PW / 2 - m;
  const y0 = -0.5 + m;
  const y1 = 0.5 - m;
  const ch = PAGE.corner + 0.012; // ścięcie ramki pod zagiętym rogiem
  const frame = back
    ? [[x0, y0], [x1, y0], [x1, y1], [x0 + ch, y1], [x0, y1 - ch], [x0, y0]]
    : [[x0, y0], [x1, y0], [x1, y1 - ch], [x1 - ch, y1], [x0, y1], [x0, y0]];
  g.save();
  path(frame);
  g.clip();
  for (let i = 0, x = x0; x <= x1 + 1e-6; x += 0.02, i++) {
    g.globalAlpha = i % 5 ? 0.06 : 0.13;
    line([[x, y0], [x, y1]], 1.5);
  }
  for (let i = 0, y = y0; y <= y1 + 1e-6; y += 0.02, i++) {
    g.globalAlpha = i % 5 ? 0.06 : 0.13;
    line([[x0, y], [x1, y]], 1.5);
  }
  g.restore();
  g.globalAlpha = 1;
  line(frame, 4);
  const fi = 0.009; // druga, cienka ramka
  line(
    back
      ? [[x0 + fi, y0 + fi], [x1 - fi, y0 + fi], [x1 - fi, y1 - fi], [x0 + ch + fi * 0.4, y1 - fi], [x0 + fi, y1 - ch - fi * 0.4], [x0 + fi, y0 + fi]]
      : [[x0 + fi, y0 + fi], [x1 - fi, y0 + fi], [x1 - fi, y1 - ch - fi * 0.4], [x1 - ch - fi * 0.4, y1 - fi], [x0 + fi, y1 - fi], [x0 + fi, y0 + fi]],
    1.5,
  );

  // ---------------------------------------------------------------- nagłówek: krok w kółku, tytuł, podwójna linia
  const sx = -PW / 2 + (back ? 0.105 : 0.09);
  circle(sx, 0.4, 0.047, 5);
  text(back ? '?' : '8', sx, 0.398, 0.068, { align: 'center' });
  text('ASSEMBLY INSTRUCTIONS', sx + 0.07, 0.418, 0.033);
  text(back ? 'DAY EDITION (?) · STEP 08 / 14 (?)' : 'NIGHT EDITION · STEP 08 / 14', sx + 0.07, 0.381, 0.02, { weight: '' });
  if (!back) {
    // księżyc (wydanie nocne) pod zagiętym rogiem
    const mx = x1 - 0.06;
    g.beginPath();
    g.arc(X(mx), Y(0.392), 0.022 * K, 0, Math.PI * 2);
    g.arc(X(mx + 0.012), Y(0.398), 0.019 * K, 0, Math.PI * 2, true);
    g.fill('evenodd');
  }
  line([[x0 + 0.015, 0.345], [x1 - 0.015, 0.345]], 4);
  line([[x0 + 0.015, 0.334], [x1 - 0.015, 0.334]], 1.5);

  // ---------------------------------------------------------------- odnośniki przy rzędach słów
  PAGE.rows.forEach((y, i) => numbered(back ? ['!', '?'][i] : String(i + 1), x0 + 0.045, y));

  // ---------------------------------------------------------------- rysunki
  line([[x0 + 0.015, -0.075], [x1 - 0.015, -0.075]], 1.5, [0.012, 0.008]);
  if (!back) {
    // fig. A: ludzik w czapce czyta instrukcję do góry nogami
    const hx = -0.19;
    const feet = -0.32;
    circle(hx, -0.115, 0.026, 4); // głowa
    g.lineWidth = 4;
    g.beginPath();
    g.arc(X(hx), Y(-0.112), 0.028 * K, Math.PI, 0); // czapka
    g.stroke();
    line([[hx, -0.112], [hx + 0.045, -0.112]], 4); // daszek
    line([[hx, -0.141], [hx, -0.235]], 4); // tułów
    line([[hx, -0.235], [hx - 0.028, feet]], 4);
    line([[hx, -0.235], [hx + 0.025, feet]], 4);
    line([[hx, -0.16], [hx + 0.055, -0.185]], 4); // ręce do książeczki
    line([[hx, -0.17], [hx + 0.05, -0.2]], 4);
    // książeczka do góry nogami (linijki tekstu u dołu stron, odwrócony numer)
    const bx = hx + 0.085;
    const by = -0.19;
    line([[bx - 0.035, by + 0.025], [bx, by + 0.018], [bx + 0.035, by + 0.025], [bx + 0.035, by - 0.025], [bx, by - 0.032], [bx - 0.035, by - 0.025], [bx - 0.035, by + 0.025]], 3);
    line([[bx, by + 0.018], [bx, by - 0.032]], 2);
    for (let k = 0; k < 3; k++) {
      line([[bx - 0.028, by - 0.017 + k * 0.009], [bx - 0.006, by - 0.02 + k * 0.009]], 2);
      line([[bx + 0.006, by - 0.02 + k * 0.009], [bx + 0.028, by - 0.017 + k * 0.009]], 2);
    }
    g.save();
    g.translate(X(bx), Y(by + 0.06));
    g.rotate(Math.PI);
    g.font = `bold ${Math.round(0.022 * K)}px ${FONTS.mono}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('8', 0, 0);
    g.restore();
    // strzałka obrotu wokół książeczki i znak zapytania nad głową
    g.lineWidth = 3;
    g.beginPath();
    g.arc(X(bx), Y(by), 0.062 * K, -0.3, -2.2, true);
    g.stroke();
    const ea = 2.2;
    arrowHead(bx + 0.062 * Math.cos(ea), by + 0.062 * Math.sin(ea), ea + Math.PI / 2 + 0.25);
    text('?', hx - 0.045, -0.085, 0.045, { align: 'center' });
    text('fig. A', hx + 0.03, -0.345, 0.019, { align: 'center', weight: '' });
    // strzałka do fig. B
    line([[-0.015, -0.2], [0.04, -0.2]], 4);
    arrowHead(0.04, -0.2, 0, 0.018);
    // fig. B: pudełko LOGIC (rzut aksonometryczny, przerywane – brak w zestawie), 4 śrubki
    const cx = 0.17;
    const cy = -0.215;
    const s = 0.05;
    const d = [0.03, 0.022]; // głębokość
    const dash = [0.01, 0.007];
    line([[cx - s, cy - s], [cx + s, cy - s], [cx + s, cy + s], [cx - s, cy + s], [cx - s, cy - s]], 3, dash);
    line([[cx - s, cy + s], [cx - s + d[0], cy + s + d[1]], [cx + s + d[0], cy + s + d[1]], [cx + s, cy + s]], 3, dash);
    line([[cx + s + d[0], cy + s + d[1]], [cx + s + d[0], cy - s + d[1]], [cx + s, cy - s]], 3, dash);
    text('LOGIC', cx, cy + 0.012, 0.02, { align: 'center' });
    const screws = [[cx - 0.1, cy + 0.085, cx - s, cy + s], [cx + 0.115, cy + 0.11, cx + s + d[0], cy + s + d[1]], [cx - 0.105, cy - 0.075, cx - s, cy - s], [cx + 0.13, cy + 0.01, cx + s + d[0], cy - s + d[1]]];
    for (const [qx, qy, tx, ty] of screws) {
      circle(qx, qy, 0.011, 3);
      line([[qx - 0.007, qy], [qx + 0.007, qy]], 2);
      const ang = Math.atan2(ty - qy, tx - qx);
      line([[qx + 0.012 * Math.cos(ang), qy + 0.012 * Math.sin(ang)], [qx + 0.035 * Math.cos(ang), qy + 0.035 * Math.sin(ang)]], 4); // gwint
      line([[qx + 0.04 * Math.cos(ang), qy + 0.04 * Math.sin(ang)], [tx, ty]], 1.5, [0.006, 0.006]);
    }
    text('×4', cx - 0.13, cy + 0.115, 0.022, { align: 'center' });
    text('fig. B', cx - 0.05, -0.345, 0.019, { align: 'center', weight: '' });
  } else {
    // fig. C: gumowa kaczka w rzucie rozstrzelonym (zupełnie inna instrukcja)
    const bx = -0.04;
    const by = -0.255;
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(X(bx), Y(by), 0.105 * K, 0.048 * K, 0, 0, Math.PI * 2);
    g.stroke();
    line([[bx - 0.095, by + 0.02], [bx - 0.135, by + 0.06], [bx - 0.085, by + 0.035]], 4); // ogonek
    g.beginPath();
    g.ellipse(X(bx + 0.01), Y(by + 0.005), 0.05 * K, 0.022 * K, -0.2, 0.2, Math.PI - 0.2); // skrzydło
    g.stroke();
    const hx = bx + 0.115;
    const hy = by + 0.13;
    circle(hx, hy, 0.045, 4); // głowa
    circle(hx + 0.015, hy + 0.012, 0.006, 3, true); // oko
    const kx = hx + 0.095;
    line([[kx, hy + 0.012], [kx + 0.05, hy - 0.002], [kx, hy - 0.016], [kx, hy + 0.012]], 4); // dziób
    line([[hx - 0.02, hy - 0.05], [bx + 0.07, by + 0.04]], 1.5, [0.006, 0.006]);
    line([[hx + 0.05, hy - 0.002], [kx - 0.005, hy - 0.002]], 1.5, [0.006, 0.006]);
    numbered('1', bx - 0.15, by - 0.035, 0.019);
    numbered('2', hx - 0.075, hy + 0.035, 0.019);
    numbered('3', kx + 0.025, hy + 0.05, 0.019);
    text('×1', bx - 0.15, by - 0.075, 0.02, { align: 'center' });
    text('fig. C  RUBBER DUCK (APPROX.)', 0, -0.345, 0.019, { align: 'center', weight: '' });
  }

  // ---------------------------------------------------------------- stopka: kod kreskowy, numer strony, rewizja
  line([[x0 + 0.015, -0.367], [x1 - 0.015, -0.367]], 1.5);
  let bxp = x0 + 0.02;
  const bars = back ? '3112213121132211' : '2113121231122131';
  for (let i = 0; bxp < x0 + 0.15; i++) {
    const w = +bars[i % bars.length] * 0.003;
    if (i % 2 === 0) g.fillRect(X(bxp), Y(-0.39), w * K, 0.06 * K);
    bxp += w + 0.0025;
  }
  text(back ? 'PAGE 47 / 12' : 'PAGE 46 / 12', 0.03, -0.42, 0.024, { align: 'center' });
  text(back ? 'REV. ?' : 'REV. 0', x1 - 0.015, -0.405, 0.017, { align: 'right', weight: '' });
  text('(APPROX.)', x1 - 0.015, -0.433, 0.017, { align: 'right', weight: '' });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** pieczątka: tekst w podwójnej ramce (białe na przezroczystym) → { tex, aspect } */
export function drawStamp(THREE, label) {
  const px = 110;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = `bold ${px}px ${FONTS.mono}`;
  g.font = font;
  const w = Math.ceil(g.measureText(label).width + px * 1.0);
  const h = Math.ceil(px * 1.7);
  c.width = w;
  c.height = h;
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineWidth = px * 0.1;
  g.beginPath();
  g.roundRect(px * 0.08, px * 0.08, w - px * 0.16, h - px * 0.16, px * 0.2);
  g.stroke();
  g.lineWidth = px * 0.04;
  g.beginPath();
  g.roundRect(px * 0.24, px * 0.24, w - px * 0.48, h - px * 0.48, px * 0.12);
  g.stroke();
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, w / 2, h / 2 + px * 0.05);
  // przetarcia tuszu: wymazane drobne plamki (wygląda jak odbita pieczątka)
  g.globalCompositeOperation = 'destination-out';
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    g.beginPath();
    g.arc(rnd() * w, rnd() * h, rnd() * px * 0.06, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, aspect: w / h };
}
