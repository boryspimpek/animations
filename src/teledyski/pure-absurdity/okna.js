// Życie w oknach: pojedyncze okna zapalają się i gasną na beat (nie cała dyskoteka – kilka naraz w całym mieście),
// a w kilku oknach wisi firanka, zza której co jakiś czas ktoś wygląda (albo kot).
//  - miganie: nakładka na okno (rola windowLit = zapalenie ciemnego, window = zgaszenie zapalonego), przełączenia
//    zawsze na beacie; każde okno ma własny rytm (długość serii w beatach, losowa szansa) – stan liczony z numeru beatu.
//  - zaglądanie: firanka (dwie półprzezroczyste połówki) na zapalonym oknie, rysowana na canvasie razem z sylwetką:
//    połówka firanki odsuwa się, z boku wysuwa się głowa z oczami, rozgląda się w rytm, mruga, chowa się, firanka wraca.
// Okna z miasto.js (bd.g.userData.windows). Ustawienia: ARRANGE.okna w klip.js.
import { BEATS, beat } from './muzyka.js';
import { palColor } from './styl.js';

export const WINDOW_LIFE = { label: 'Okna: miganie i ktoś za firanką' }; // okno: gag.window

const hash = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const nearestBeat = (t) => BEATS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));

/**
 * buildings – city.buildings; heroX(t) – gdzie bohater; A – ARRANGE.okna:
 *   { szansa, seria: [min, max] (beaty), od (s), zagladania: [{ t, dx, kto: 'ktos' | 'kot', pietro: 1 | 2 }] }
 *   (dx – o ile przed bohaterem [m] szukać okna; okno wybierane w budynku pierwszego rzędu)
 */
export function createWindowLife(THREE, kit, { buildings, heroX, A }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const front = buildings.filter((bd) => !bd.far && bd.g.userData.windows);

  // ---------------------------------------------------------------- zaglądanie: wybór okien
  const peeks = (A.zagladania ?? []).map((p, k) => {
    const T = nearestBeat(p.t);
    const want = heroX(T) + (p.dx ?? 2.5);
    // okno na pierwszym piętrze (nie parter, nie witryna) w pierwszym rzędzie, najbliżej miejsca przed bohaterem;
    // zapalone czy nie – na czas zajrzenia i tak zapala się w nim światło
    let bd = null;
    let win = null;
    for (const b of front)
      for (const w of b.g.userData.windows.list) {
        const [y0, y1] = (p.pietro ?? 1) === 1 ? [1.6, 3.2] : [3.2, 4.8];
        if (w.sw >= 0.7 || w.y < y0 || w.y > y1) continue;
        if (!win || Math.abs(b.g.position.x + w.x - want) < Math.abs(bd.g.position.x + win.x - want)) (bd = b), (win = w);
      }
    return { ...p, T, bd, win, side: hash(k, 9) < 0.5 ? -1 : 1, k };
  });
  const peekWins = new Set(peeks.map((p) => p.win));

  // ---------------------------------------------------------------- miganie
  const sets = [];
  for (const bd of buildings) {
    const W = bd.g.userData.windows;
    if (!W) continue;
    const mk = (lit) => {
      const list = W.list.filter((w) => w.lit === lit && w.sw < 0.7 && !peekWins.has(w));
      if (!list.length) return null;
      // zapalony ciemny = kolor zapalonych w tym budynku; zgaszony zapalony = kolor ciemnego okna
      const im = new THREE.InstancedMesh(W.winGeo, null, list.length);
      kit.reg(im, lit ? 'window' : 'windowLit', { edges: false, cast: false, tint: W.litTint });
      im.frustumCulled = false;
      bd.g.add(im);
      return { im, list, seeds: list.map((w, i) => bd.ph * 1000 + i * 7.31 + (lit ? 0.5 : 0)) };
    };
    for (const s of [mk(true), mk(false)]) if (s) sets.push({ ...s, z: W.z + 0.0025, far: bd.far, W });
  }
  const m4 = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const pos = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const [sMin, sMax] = A.seria ?? [2, 8];
  /** czy okno (ziarno s) jest w beacie bi przełączone: serie po L beatów, każda z szansą p */
  const flipped = (s, bi) => {
    const L = sMin + Math.floor(hash(s, 1) * (sMax - sMin + 1));
    const o = Math.floor(hash(s, 2) * L);
    const k = Math.floor((bi + o) / L);
    return hash(s, k + 3) < (A.szansa ?? 0.05);
  };
  let lastBi = null;
  function updateBlink(st, bi) {
    const on = st >= (A.od ?? 0);
    const key = on ? bi : -1;
    if (key === lastBi) return;
    lastBi = key;
    for (const S of sets) {
      S.list.forEach((w, i) => {
        const f = on && flipped(S.seeds[i], bi);
        S.W.setBlink(w.idx, f ? !w.lit : w.lit); // framuga w rysunku: ciemna, gdy okno świeci
        if (f) {
          pos.set(w.x, w.y, S.z);
          sc.set(w.sw, w.sh, 1);
          S.im.setMatrixAt(i, m4.compose(pos, q, sc));
        } else S.im.setMatrixAt(i, ZERO);
      });
      S.im.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- zaglądanie: rysunek
  const CW = 128;
  const CH = 192;
  const DUR = 3.6; // ile trwa jedno zajrzenie [s] (od zapalenia światła do zasunięcia firanki)
  const col = (c) => `#${new THREE.Color(palColor(c)).getHexString()}`;
  for (const p of peeks) {
    const c = document.createElement('canvas');
    c.width = CW;
    c.height = CH;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const g = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.Mesh(g, mat);
    const W = p.bd.g.userData.windows;
    m.position.set(p.win.x, p.win.y, W.z + 0.004);
    m.scale.set(p.win.sw, p.win.sh, 1);
    m.renderOrder = 2;
    p.bd.g.add(m);
    Object.assign(p, { ctx: c.getContext('2d'), tex, mesh: m, last: null });
    geos.push(g);
    mats.push(mat);
    texs.push(tex);
  }

  /** stan zajrzenia w chwili st: odsunięcie firanki, wysunięcie głowy, rozglądanie */
  function peekState(p, st) {
    const a = st - p.T;
    if (a < -0.3 || a > DUR + 0.3) return { open: 0, head: 0, look: 0, blink: false, bob: 0, light: 0 };
    // światło w pokoju: zapala się tuż przed zajrzeniem (na beat), gaśnie po zasunięciu firanki
    const light = a < 0 ? 0 : a < DUR + 0.1 ? 1 : 0;
    const open = smooth((a - 0.4) / 0.25) * (1 - smooth((a - DUR + 0.45) / 0.35)); // beat po zapaleniu światła
    const head = smooth((a - 0.55) / 0.3) * (1 - smooth((a - DUR + 0.7) / 0.3));
    const b = beat(st);
    // rozglądanie: patrzy w jedną stronę, na beat zmienia (co 2 beaty), w środku zajrzenia mrugnięcie
    const look = Math.floor(b.bp / 2) % 2 ? 1 : -1;
    const blink = Math.abs(a - 2.0) < 0.07;
    return { open: Math.max(0, open), head: Math.max(0, head), look, blink, bob: b.pulse, light };
  }

  function drawPeek(p, s) {
    const g = p.ctx;
    const pal = kit.S.pal;
    g.clearRect(0, 0, CW, CH);
    const side = p.side; // z której strony odsuwa się firanka i wychodzi głowa
    // zapalone światło w pokoju (zasłania kolor okna pod spodem)
    if (s.light > 0) {
      g.fillStyle = col(p.bd.g.userData.windows.litColor?.() ?? pal.windowLit);
      g.fillRect(0, 0, CW, CH);
    }
    // sylwetka (za firanką): głowa + ramiona, wysunięte z boku okna
    if (s.head > 0.001) {
      g.fillStyle = col(pal.heroDark);
      const hx = CW / 2 + side * (CW * 0.62) * (1 - s.head) + side * 6;
      const hy = CH * 0.47 + s.bob * 3;
      const r = CW * 0.2;
      g.beginPath();
      g.ellipse(hx, hy + r * 2.15, r * 1.7, r * 1.15, 0, Math.PI, 0); // ramiona
      g.fill();
      g.beginPath();
      g.arc(hx, hy, r, 0, Math.PI * 2);
      g.fill();
      if (p.kto === 'kot') {
        for (const e of [-1, 1]) {
          g.beginPath();
          g.moveTo(hx + e * r * 0.95, hy - r * 0.25);
          g.lineTo(hx + e * r * 0.75, hy - r * 1.55);
          g.lineTo(hx + e * r * 0.15, hy - r * 0.8);
          g.fill();
        }
      } else {
        // kok na czubku głowy
        g.beginPath();
        g.arc(hx - side * r * 0.2, hy - r * 1.05, r * 0.42, 0, Math.PI * 2);
        g.fill();
      }
      // oczy: patrzą w bok, mrugają
      g.fillStyle = col(p.kto === 'kot' ? pal.catEye : pal.windowLit);
      for (const e of [-1, 1]) {
        const ex = hx + e * r * 0.38 + s.look * r * 0.22;
        const ey = hy - r * 0.05;
        g.beginPath();
        if (s.blink) g.fillRect(ex - r * 0.17, ey - 1, r * 0.34, 3);
        else g.arc(ex, ey, r * 0.15, 0, Math.PI * 2);
        g.fill();
      }
    }
    // firanka: dwie półprzezroczyste połówki z fałdami; jedna odsuwa się do boku (zbiera się w wąski pas)
    // firanka: jasna, półprzezroczysta (na zapalonym oknie wychodzi bladym światłem w każdym stylu)
    const curtain = '#ffffff';
    const ink = 'rgba(0,0,0,0.55)';
    for (const half of [-1, 1]) {
      const opening = half === side ? s.open : 0;
      const w = (CW / 2 + 4) * (1 - 0.75 * opening);
      const x0 = half < 0 ? 0 : CW - w;
      g.globalAlpha = 0.5;
      g.fillStyle = curtain;
      g.beginPath();
      // dolny brzeg lekko falisty, przy odsunięciu firanka podwiązana (zwęża się ku dołowi)
      const tie = opening * w * 0.35;
      g.moveTo(x0, 0);
      g.lineTo(x0 + w, 0);
      if (half < 0) {
        g.lineTo(x0 + w - tie, CH * 0.62);
        g.lineTo(x0 + w, CH);
        g.lineTo(x0, CH);
      } else {
        g.lineTo(x0 + w, CH);
        g.lineTo(x0, CH);
        g.lineTo(x0 + tie, CH * 0.62);
      }
      g.closePath();
      g.fill();
      // fałdy
      g.globalAlpha = 0.35;
      g.strokeStyle = ink;
      g.lineWidth = 2;
      const n = 3;
      for (let i = 1; i <= n; i++) {
        const fx = x0 + (w * i) / (n + 1);
        g.beginPath();
        g.moveTo(fx, 4);
        g.lineTo(fx + (half < 0 ? -1 : 1) * tie * 0.4 * (i / n), CH - 6);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    // karnisz
    g.fillStyle = col(pal.heroDark);
    g.fillRect(0, 0, CW, 6);
    p.tex.needsUpdate = true;
  }

  const peekT0 = peeks.length ? Math.min(...peeks.map((p) => p.T)) : 0;
  const peekT1 = peeks.length ? Math.max(...peeks.map((p) => p.T)) + DUR : 0;
  return {
    groups: [],
    window: [Math.max(0, peekT0 - 1), peekT1 + 1],
    focus: peeks[0] ? peeks[0].bd.g.position.clone().add(new THREE.Vector3(peeks[0].win.x, peeks[0].win.y, 2)) : new THREE.Vector3(),
    /** okna z zaglądaniem (do podglądu w warsztacie) */
    peeks,
    update(st, b) {
      updateBlink(st, b.bi);
      for (const p of peeks) {
        const s = peekState(p, st);
        p.bd.g.userData.windows.setBlink(p.win.idx, s.light > 0 || p.win.lit);
        // przerysowanie tylko, gdy coś się zmieniło (albo zmienił się styl – kolory)
        const key = `${kit.S.key}|${s.light}|${s.open.toFixed(3)}|${s.head.toFixed(3)}|${s.look}|${s.blink}|${s.bob.toFixed(2)}`;
        if (key === p.last) continue;
        p.last = key;
        drawPeek(p, s);
      }
    },
    dispose() {
      sets.forEach((S) => S.im.removeFromParent());
      peeks.forEach((p) => p.mesh.removeFromParent());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
