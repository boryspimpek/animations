// Comic overlay on the picture (its own scene and an orthographic camera in frame pixels, drawn after the picture
// chain – no halftone or glow, goes into PNG / WebM / render):
// - speech bubbles with the current line (words appear as they are said), one at a time, tail to whoever speaks:
//   Robo – the white comic bubble (punchline: yellow, comic font); the phones – chat bubbles in their own colours.
//   Words a phone shows on its screen (the chorus, Sunny's "You're absolutely right!", quoted requests, Kai's "I said
//   no.") are NOT in the bubble – a line is split into bubbles around them (screens.js shows them). Speaker out of the
//   frame → the bubble is pinned to that edge with the tail pointing out; behind the camera → at the bottom, tail down.
//   A run longer than 48 characters is split into several bubbles.
//   Camera on the audience (looking towards +z) → no bubbles (the stage is behind the camera).
// - "HA!" over the audience from the "laugh" level of the crowd track (more and bigger on a roar; none on applause).
import { LINES, SONG } from './muzyka.js';
import { FONT, hash, clamp, smooth01 } from './wspolne.js';
import { PHONE } from './phone.js';

export const DYMKI = {
  dymki: true,
  rozmiar: 1, // bubble scale
  ha: true,
  gestosc: 0.9, // how many "HA!" at full laughter
};

const HA = ['HA!', 'HA HA!', 'HAHA!', 'HE HE!', 'HA!', 'HA HA!'];
const RYK = ['HAHAHA!', 'HA HA HA!', 'LOL!', 'BRAVO!', 'HAHA!', 'HA!!'];
const HA_LIFE = 1.3;
const MAX_CHARS = 48;
const BREAK_BEFORE = new Set(['and', 'like', 'to', 'that', 'is', 'so', 'without', 'using']);

/** the line's words with dashes ("—", "–") turned into commas */
function cleanWords(words) {
  const out = [];
  for (const w of words) {
    const txt = w.word.replace(/[—–]/g, '').trim();
    if (!txt) {
      const prev = out.at(-1);
      if (prev && !/[,.:;!?]$/.test(prev.word)) out[out.length - 1] = { ...prev, word: prev.word + ',' };
      continue;
    }
    out.push(txt === w.word ? w : { ...w, word: txt });
  }
  return out;
}
const chars = (ws) => ws.reduce((n, w) => n + w.word.length + 1, -1);
function splitWords(ws) {
  const L = chars(ws);
  if (L <= MAX_CHARS || ws.length < 4) return [ws];
  let best = -1,
    bs = Infinity;
  for (let k = 2; k <= ws.length - 2; k++) {
    let sc = Math.abs(chars(ws.slice(0, k)) - L / 2) / L;
    if (/[,.:;!?"”…]$/.test(ws[k - 1].word)) sc -= 0.25;
    else if (BREAK_BEFORE.has(ws[k].word.toLowerCase())) sc -= 0.15;
    if (sc < bs) [bs, best] = [sc, k];
  }
  return [...splitWords(ws.slice(0, best)), ...splitWords(ws.slice(best))];
}
/** bubbles: { i, li, who, words, last } */
const SEGS = [];
LINES.forEach((l, li) => {
  // runs of said words between the screen words (those are on the phone's screen, not in the bubble)
  const runs = [[]];
  for (const w of l.words) {
    if (w.screen) {
      if (runs.at(-1).length) runs.push([]);
    } else runs.at(-1).push(w);
  }
  const parts = runs.filter((r) => r.length).flatMap((r) => splitWords(cleanWords(r)));
  parts.forEach((words, k) => SEGS.push({ i: SEGS.length, li, who: l.speaker, words, last: k === parts.length - 1 }));
});

const CW = 1024,
  CH = 512; // bubble canvas (frame pixels at 1080p)
const MARGIN = 30;

export function createBubbles(THREE, { camera, robot, phones, audience, talk, crowd, P = DYMKI }) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1920, 1080, 0, -10, 10);
  let W = 1920,
    H = 1080;
  const px = () => H / 1080;

  // ---------------------------------------------------------------- the bubble
  const bc = document.createElement('canvas');
  bc.width = CW;
  bc.height = CH;
  const bx = bc.getContext('2d');
  const bTex = new THREE.CanvasTexture(bc);
  bTex.colorSpace = THREE.SRGBColorSpace;
  const bubble = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: bTex, transparent: true, toneMapped: false, depthTest: false }));
  scene.add(bubble);
  let bKey = '';
  const box = { x: 0, y: 0, w: 0, h: 0, tipX: 0, tipY: 0 };

  function wrap(words, font, maxW) {
    bx.font = font;
    const rows = [[]];
    let w = 0;
    const space = bx.measureText(' ').width;
    for (const wd of words) {
      const ww = bx.measureText(wd.word).width;
      if (rows.at(-1).length && w + space + ww > maxW) {
        rows.push([]);
        w = 0;
      }
      rows.at(-1).push({ ...wd, x: rows.at(-1).length ? w + space : 0, ww });
      w = rows.at(-1).length > 1 ? w + space + ww : ww;
    }
    return rows.map((r) => ({ words: r, w: r.length ? r.at(-1).x + r.at(-1).ww : 0 }));
  }

  /**
   * seg – the words (null = "typing…" dots, `dots` = which dot is up), style: comic | chat, tail: down | left | right
   */
  function drawBubble(seg, shown, punch, style, tail, dots = 0) {
    const key = `${seg ? seg.i : 'typing'}|${shown}|${punch}|${style}|${tail}|${dots}`;
    const pc = seg && PHONE[seg.who];
    if (key === bKey) return;
    bKey = key;
    const chat = style === 'chat';
    const fs = chat ? 46 : punch ? 64 : 50;
    const font = chat ? `600 ${fs}px ${FONT.chat}` : punch ? `${fs}px ${FONT.komiks}` : `bold ${fs}px ${FONT.dymek}`;
    const rows = seg ? wrap(seg.words, font, 640) : [{ words: [], w: 132 }];
    const lh = fs * 1.2;
    const pad = chat ? 28 : 30;
    const bw = Math.max(...rows.map((r) => r.w)) + pad * 2;
    const bh = seg ? rows.length * lh + pad * 2 - (lh - fs) : 92;
    const TL = 52; // tail length
    // the bubble somewhere in the canvas, leaving room for the tail on its side
    const x0 = tail === 'left' ? 24 + TL : 24,
      y0 = tail === 'down' ? CH - 24 - TL - bh : CH - 24 - bh;
    bx.clearRect(0, 0, CW, CH);
    const fill = punch ? '#ffd23f' : pc ? pc.bubble : chat ? '#dcefff' : '#fffdf5';
    const radius = chat ? 34 : 40;
    const path = () => {
      bx.beginPath();
      bx.roundRect(x0, y0, bw, bh, radius);
    };
    // tail: a triangle (comic) or a small curl (chat) on the given side
    let tipX, tipY;
    const tailPath = (dx, dy) => {
      bx.beginPath();
      if (tail === 'down') {
        const tx = x0 + Math.min(bw * 0.18, 120);
        if (chat) {
          bx.moveTo(tx - 10 + dx, y0 + bh - 6 + dy);
          bx.quadraticCurveTo(tx - 6 + dx, y0 + bh + TL * 0.6 + dy, tx - 34 + dx, y0 + bh + TL + dy);
          bx.quadraticCurveTo(tx + 20 + dx, y0 + bh + TL * 0.7 + dy, tx + 34 + dx, y0 + bh - 6 + dy);
        } else {
          bx.moveTo(tx - 22 + dx, y0 + bh - 4 + dy);
          bx.lineTo(tx + 22 + dx, y0 + bh - 4 + dy);
          bx.lineTo(tx - 6 + dx, y0 + bh + TL + dy);
        }
        tipX = chat ? tx - 34 : tx - 6;
        tipY = y0 + bh + TL;
      } else {
        const s = tail === 'left' ? -1 : 1;
        const ex = tail === 'left' ? x0 : x0 + bw;
        const ty = y0 + bh * 0.6;
        bx.moveTo(ex - s * 6 + dx, ty - 20 + dy);
        bx.lineTo(ex - s * 6 + dx, ty + 20 + dy);
        bx.lineTo(ex + s * TL + dx, ty + 30 + dy);
        tipX = ex + s * TL;
        tipY = ty + 30;
      }
      bx.closePath();
    };
    // shadow
    bx.fillStyle = 'rgba(0,0,0,.6)';
    bx.translate(8, 8);
    path();
    bx.fill();
    tailPath(0, 0);
    bx.fill();
    bx.setTransform(1, 0, 0, 1, 0, 0);
    // tail and bubble as one outlined shape: both outlines first, twice as wide, then both fills on top – they cover
    // the inner halves, so only the outer edge of the union stays (no line across the tail where it joins the box)
    bx.lineWidth = (chat ? 5 : 6) * 2;
    bx.strokeStyle = '#000';
    bx.lineJoin = 'round';
    tailPath(0, 0);
    bx.stroke();
    path();
    bx.stroke();
    bx.fillStyle = fill;
    path();
    bx.fill();
    tailPath(0, 0);
    bx.fill();
    if (!seg) {
      // typing… three dots, one up
      for (let i = 0; i < 3; i++) {
        bx.fillStyle = i === dots ? '#2a3a55' : '#8b9ab3';
        bx.beginPath();
        bx.arc(x0 + bw / 2 + (i - 1) * 40, y0 + bh / 2 - (i === dots ? 7 : 0), 13, 0, Math.PI * 2);
        bx.fill();
      }
    } else {
      bx.font = font;
      bx.fillStyle = pc ? pc.ink : chat ? '#14233a' : '#111';
      bx.textBaseline = 'alphabetic';
      let n = 0;
      rows.forEach((r, ri) => {
        for (const wd of r.words) if (n++ < shown) bx.fillText(wd.word, x0 + pad + wd.x, y0 + pad + fs * 0.85 + ri * lh);
      });
    }
    bTex.needsUpdate = true;
    Object.assign(box, { x: tail === 'left' ? x0 - TL : x0, y: y0, w: bw + (tail === 'down' ? 0 : TL), h: bh + (tail === 'down' ? TL : 0), tipX, tipY });
  }

  // ---------------------------------------------------------------- HA! / OOOH!
  const label = (txt, col) => {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 110;
    const g = c.getContext('2d');
    g.font = `64px ${FONT.komiks}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 7;
    g.strokeStyle = '#000';
    g.strokeText(txt, 160, 58);
    g.fillStyle = col;
    g.fillText(txt, 160, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const haTex = [...HA, ...RYK].map((txt) => label(txt, '#ffd23f'));
  const haGeo = new THREE.PlaneGeometry(320, 110);
  const pool = Array.from({ length: 28 }, () => {
    const m = new THREE.Mesh(haGeo, new THREE.MeshBasicMaterial({ map: haTex[0], transparent: true, toneMapped: false, depthTest: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  const STEP = 0.12;
  const events = [];
  for (let i = 0; i * STEP < SONG; i++) {
    events.push({ t: i * STEP + hash(i * 5 + 11) * 0.08, h: hash(i * 3 + 1), who: Math.floor(hash(i * 7 + 2) * audience.people.length), word: Math.floor(hash(i * 11 + 3) * HA.length) });
  }

  const V = new THREE.Vector3();
  const toScreen = (v) => {
    v.project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((v.y + 1) / 2) * H, ok: v.z < 1 };
  };
  /** where the bubble of `who` points (world) */
  function anchor(who, out) {
    if (PHONE[who]) return phones.head(who, out);
    robot.head.getWorldPosition(out);
    out.y += 1.15;
    out.x += 0.35;
    return out;
  }
  const A = new THREE.Vector3();
  const D = new THREE.Vector3();

  return {
    resize(size) {
      W = size.width;
      H = size.height;
      cam.right = W;
      cam.top = H;
      cam.updateProjectionMatrix();
    },
    update(t) {
      // which bubble: from just before its first word until the next bubble (of the same line) or 1.2 s after the line
      const hideAt = (sg) => {
        const nx = SEGS[sg.i + 1];
        if (nx && nx.li === sg.li) return nx.words[0].start - 0.08;
        const nl = LINES[sg.li + 1]; // the next line – a chorus has no bubble, but it ends this one
        return Math.min(nx ? nx.words[0].start - 0.08 : Infinity, nl ? nl.start - 0.08 : Infinity, Math.max(sg.words.at(-1).end + 1.2, LINES[sg.li].end + 0.9));
      };
      let sg = null;
      for (const s of SEGS) if (t >= s.words[0].start - 0.1 && t < hideAt(s)) sg = s;
      const typing = false;
      const who = sg ? sg.who : 'host';
      // camera on the audience: the stage's bubbles fade out (a cut – gone at once)
      const house = smooth01((camera.getWorldDirection(D).z - 0.12) / 0.16);
      bubble.visible = P.dymki && (!!sg || typing) && house < 1;
      if (bubble.visible) {
        const a = toScreen(anchor(who, A));
        // out of the frame: pinned to that edge (or to the bottom when behind the camera)
        let tail = 'down';
        let ax = a.x,
          ay = a.y;
        if (!a.ok) {
          ax = W / 2;
          ay = 0;
        } else if (a.x < 0) tail = 'left';
        else if (a.x > W) tail = 'right';
        const style = PHONE[who] ? 'chat' : 'comic';
        if (sg) {
          const shown = sg.words.filter((w) => w.start <= t + 0.02).length;
          drawBubble(sg, Math.max(1, shown), who === 'host' && sg.last && talk.punch()[sg.li], style, tail);
        }
        const from = sg ? sg.words[0].start - 0.1 : t - 1;
        const to = sg ? hideAt(sg) : t + 1;
        const pop = smooth01((t - from) / 0.18) * (1 - smooth01((t - (to - 0.15)) / 0.15));
        const k = px() * P.rozmiar * (0.6 + 0.4 * pop);
        // canvas placed so that the tail tip lands on the anchor, then kept inside the frame
        let ox = ax - box.tipX * k,
          oy = ay - (CH - box.tipY) * k;
        const left = ox + box.x * k,
          right = ox + (box.x + box.w) * k,
          top = oy + (CH - box.y) * k,
          bottom = oy + (CH - box.y - box.h) * k;
        if (left < MARGIN) ox += MARGIN - left;
        if (right > W - MARGIN) ox -= right - (W - MARGIN);
        if (top > H - MARGIN) oy -= top - (H - MARGIN);
        if (bottom < MARGIN) oy += MARGIN - bottom;
        bubble.scale.setScalar(k);
        bubble.position.set(ox + (CW / 2) * k, oy + (CH / 2) * k, 0);
        bubble.material.opacity = pop * (1 - house);
      }

      // HA!
      pool.forEach((m) => (m.visible = false));
      if (!P.ha) return;
      let n = 0;
      for (let i = Math.max(0, Math.floor((t - HA_LIFE) / STEP) - 1); i < events.length; i++) {
        const e = events[i];
        if (e.t > t) break;
        const age = t - e.t;
        if (age >= HA_LIFE || n >= pool.length) continue;
        const lvl = crowd.level(e.t);
        if (lvl === 'cisza' || lvl === 'brawa' || e.h > P.gestosc * crowd.power(e.t) * 0.75) continue;
        const ryk = lvl === 'ryk';
        const a = toScreen(audience.headTop(e.who, V));
        if (!a.ok) continue;
        const m = pool[n++];
        const u = age / HA_LIFE;
        let s, dy, rot, op;
        if (u < 0.15) {
          const q = u / 0.15;
          s = 0.4 + 0.75 * q;
          dy = 14 * q;
          rot = -8 + 12 * q;
          op = q;
        } else {
          const q = (u - 0.15) / 0.85;
          s = 1.15 - 0.25 * q;
          dy = 14 + 76 * q;
          rot = 4 - 7 * q;
          op = 1 - q;
        }
        m.material.map = haTex[e.word + (ryk ? HA.length : 0)];
        m.material.opacity = clamp(op, 0, 1);
        m.scale.setScalar(s * px() * (ryk ? 0.95 : 0.75));
        m.rotation.z = (-rot * Math.PI) / 180;
        m.position.set(a.x, a.y + dy * px() * 1.5, 0);
        m.visible = true;
      }
    },
    render(renderer) {
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, cam);
      renderer.autoClear = ac;
    },
    dispose() {
      bTex.dispose();
      haTex.forEach((t) => t.dispose());
      haGeo.dispose();
      bubble.geometry.dispose();
      bubble.material.dispose();
      pool.forEach((m) => m.material.dispose());
    },
  };
}
