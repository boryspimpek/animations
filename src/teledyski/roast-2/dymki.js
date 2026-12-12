// Nakładka komiksowa na obraz (własna scena i kamera ortogonalna w pikselach kadru, rysowana po łańcuchu obrazu –
// bez rastra i poświaty, trafia do PNG / WebM / renderu):
// - dymek nad głową robota z bieżącą linijką (słowa pojawiają się, gdy padają; puenta – żółty dymek komiksowym krojem),
// - „HA!” nad głowami widzów: od poziomu „śmiech” na ścieżce widowni, ile – z mocy, przy ryku
//   więcej, większe i głośniejsze napisy; nad kim – z ziarna, liczone z t.
import { LINES, SONG } from './muzyka.js';
import { FONT, hash, clamp, smooth01 } from './wspolne.js';

export const DYMKI = {
  dymki: true,
  rozmiar: 1, // skala dymka
  ha: true,
  gestosc: 0.9, // ile „HA!” przy pełnym śmiechu
};

const HA = ['HA!', 'HA HA!', 'HAHA!', 'HE HE!', 'HA!', 'HA HA!']; // śmiech
const RYK = ['HAHAHA!', 'HA HA HA!', 'LOL!', 'BRAVO!', 'HAHA!', 'HA!!']; // ryk
const HA_LIFE = 1.3;
const OOH = ['OOOH!', 'OOF!', 'OOOOH!', 'EWW!', 'OHHH!']; // the house winces at the robot's disgust (Roast 2)
const OOH_LIFE = 1.5;
const MAX_CHARS = 48; // a longer line is split into several bubbles (Roast 2: big bubbles covered the picture)
const BREAK_BEFORE = new Set(['and', 'like', 'to', 'that', 'is', 'nobody']);

/** the line's words with dashes ("—", "–") turned into commas (the user found them odd in the bubbles) */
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
/** split a run of words into bubbles of at most MAX_CHARS: near the middle, best after a comma / before "and"… */
function splitWords(ws) {
  const L = chars(ws);
  if (L <= MAX_CHARS || ws.length < 4) return [ws];
  let best = -1,
    bs = Infinity;
  for (let k = 2; k <= ws.length - 2; k++) {
    let sc = Math.abs(chars(ws.slice(0, k)) - L / 2) / L;
    if (/[,.:;!?]$/.test(ws[k - 1].word)) sc -= 0.25;
    else if (BREAK_BEFORE.has(ws[k].word.toLowerCase())) sc -= 0.15;
    if (sc < bs) [bs, best] = [sc, k];
  }
  return [...splitWords(ws.slice(0, best)), ...splitWords(ws.slice(best))];
}
/** bubbles: { i, li, words, last } – i numbers them, li = the line, last = the line's last bubble */
const SEGS = [];
LINES.forEach((l, li) => {
  const parts = splitWords(cleanWords(l.words));
  parts.forEach((words, k) => SEGS.push({ i: SEGS.length, li, words, last: k === parts.length - 1 }));
});

const CW = 1024,
  CH = 512; // canvas dymka (piksele kadru 1080p)

export function createBubbles(THREE, { camera, robot, audience, show, crowd, P = DYMKI }) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1920, 1080, 0, -10, 10);
  let W = 1920,
    H = 1080;
  const px = () => H / 1080; // piksele kadru na piksel wzorca 1080p

  // ---------------------------------------------------------------- dymek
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

  function drawBubble(line, shown, punch) {
    const key = `${line.i}|${shown}|${punch}`;
    if (key === bKey) return;
    bKey = key;
    const fs = punch ? 64 : 50;
    const font = punch ? `${fs}px ${FONT.komiks}` : `bold ${fs}px ${FONT.dymek}`;
    const rows = wrap(line.words, font, 640);
    const lh = fs * 1.18;
    const pad = 30;
    const bw = Math.max(...rows.map((r) => r.w)) + pad * 2;
    const bh = rows.length * lh + pad * 2 - (lh - fs);
    const x0 = 24,
      y0 = CH - 70 - bh; // dymek w lewym dolnym rogu canvasu, ogonek pod nim
    bx.clearRect(0, 0, CW, CH);
    const fill = punch ? '#ffd23f' : '#fffdf5';
    const path = () => {
      bx.beginPath();
      bx.roundRect(x0, y0, bw, bh, 40);
    };
    const tx = x0 + Math.min(bw * 0.18, 120);
    const tail = (dx, dy) => {
      bx.beginPath();
      bx.moveTo(tx - 22 + dx, y0 + bh - 4 + dy);
      bx.lineTo(tx + 22 + dx, y0 + bh - 4 + dy);
      bx.lineTo(tx - 6 + dx, y0 + bh + 52 + dy);
      bx.closePath();
    };
    // cień
    bx.fillStyle = 'rgba(0,0,0,.6)';
    path();
    bx.translate(8, 8);
    bx.fill();
    tail(0, 0);
    bx.fill();
    bx.setTransform(1, 0, 0, 1, 0, 0);
    // ogonek i dymek z obrysem
    bx.lineWidth = 6;
    bx.strokeStyle = '#000';
    bx.lineJoin = 'round';
    bx.fillStyle = fill;
    tail(0, 0);
    bx.fill();
    bx.stroke();
    path();
    bx.fill();
    bx.stroke();
    bx.fillStyle = fill;
    bx.fillRect(tx - 18, y0 + bh - 6, 34, 6); // zamalowany obrys u nasady ogonka
    // tekst
    bx.font = font;
    bx.fillStyle = '#111';
    bx.textBaseline = 'alphabetic';
    let n = 0;
    rows.forEach((r, ri) => {
      for (const wd of r.words) {
        if (n++ < shown) bx.fillText(wd.word, x0 + pad + wd.x, y0 + pad + fs * 0.85 + ri * lh);
      }
    });
    bTex.needsUpdate = true;
    Object.assign(box, { x: x0, y: y0, w: bw, h: bh + 52, tipX: tx - 6, tipY: y0 + bh + 52 });
  }

  // ---------------------------------------------------------------- HA!
  const haTex = [...HA, ...RYK].map((txt) => {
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
    g.fillStyle = '#ffd23f';
    g.fillText(txt, 160, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const oohTex = OOH.map((txt) => {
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
    g.fillStyle = '#9dff5a'; // the green of the disgusted face
    g.fillText(txt, 160, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  // "OOOH!" over the house: a burst right after each disgust moment
  const oohEvents = [];
  for (const [mi, key] of ['disgust', 'disgust2'].entries()) {
    const t0 = show.M[key];
    if (t0 == null) continue;
    for (let i = 0; i < 9; i++)
      oohEvents.push({ t: t0 + 0.25 + hash(mi * 97 + i * 13 + 5) * 1.1, who: Math.floor(hash(mi * 89 + i * 7 + 3) * audience.people.length), word: i % OOH.length });
  }
  const haGeo = new THREE.PlaneGeometry(320, 110);
  const pool = Array.from({ length: 28 }, () => {
    const m = new THREE.Mesh(haGeo, new THREE.MeshBasicMaterial({ map: haTex[0], transparent: true, toneMapped: false, depthTest: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  // kandydaci co 0,12 s (kiedy, nad kim, który napis); czy się pokaże – z mocy w tej chwili (szansa = moc × gęstość)
  const STEP = 0.12;
  const events = [];
  for (let i = 0; i * STEP < SONG; i++) {
    events.push({ t: i * STEP + hash(i * 5 + 11) * 0.08, h: hash(i * 3 + 1), who: Math.floor(hash(i * 7 + 2) * audience.people.length), word: Math.floor(hash(i * 11 + 3) * HA.length) });
  }

  const V = new THREE.Vector3();
  const VD = new THREE.Vector3();
  const toScreen = (v) => {
    v.project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((v.y + 1) / 2) * H, ok: v.z < 1 };
  };

  return {
    resize(size) {
      W = size.width;
      H = size.height;
      cam.right = W;
      cam.top = H;
      cam.updateProjectionMatrix();
    },
    update(t) {
      // bubble: from just before its first word until the next bubble (of the same line) or 1.2 s after the line
      const hideAt = (sg) => {
        const nx = SEGS[sg.i + 1];
        if (nx && nx.li === sg.li) return nx.words[0].start - 0.08;
        return Math.min(nx ? nx.words[0].start - 0.08 : Infinity, sg.words.at(-1).end + 1.2);
      };
      let sg = null;
      for (const s of SEGS) if (t >= s.words[0].start - 0.1 && t < hideAt(s)) sg = s;
      // the tail aims above the robot's head; camera on the house, or the head out of frame → no bubble (it jumped about)
      robot.head.getWorldPosition(V);
      V.y += 1.15;
      V.x += 0.35;
      camera.getWorldDirection(VD);
      const a = toScreen(V);
      const onHouse = VD.z > 0.3 || !a.ok || a.x < -0.05 * W || a.x > 1.05 * W || a.y < -0.05 * H || a.y > 1.1 * H;
      bubble.visible = P.dymki && !!sg && !onHouse;
      if (bubble.visible) {
        const shown = sg.words.filter((w) => w.start <= t + 0.02).length;
        drawBubble(sg, Math.max(1, shown), sg.last && show.punch()[sg.li]);
        const hide = hideAt(sg);
        const pop = smooth01((t - (sg.words[0].start - 0.1)) / 0.18) * (1 - smooth01((t - (hide - 0.15)) / 0.15));
        const k = px() * P.rozmiar * (0.6 + 0.4 * pop);
        // przesunięcie, żeby dymek mieścił się w kadrze
        let ox = a.x - box.tipX * k,
          oy = a.y - (CH - box.tipY) * k; // lewy dolny róg canvasu w kadrze (oś y w górę)
        const left = ox + box.x * k,
          right = ox + (box.x + box.w) * k,
          top = oy + (CH - box.y) * k;
        if (left < 20) ox += 20 - left;
        if (right > W - 20) ox -= right - (W - 20);
        if (top > H - 20) oy -= top - (H - 20);
        bubble.scale.setScalar(k);
        bubble.position.set(ox + (CW / 2) * k, oy + (CH / 2) * k, 0);
        bubble.material.opacity = pop;
      }

      // HA!
      pool.forEach((m) => (m.visible = false));
      if (!P.ha) return;
      let n = 0;
      for (const e of oohEvents) {
        const age = t - e.t;
        if (age < 0 || age >= OOH_LIFE || n >= pool.length) continue;
        let a = toScreen(audience.headTop(e.who, V));
        let big = 1;
        // the house out of frame (a close-up on the robot): it shouts from behind the camera, up from the bottom edge
        if (!a.ok || a.x < 0 || a.x > W || a.y < 0 || a.y > H) {
          a = { x: W * (0.1 + 0.8 * hash(e.who * 3 + 1)), y: H * (0.08 + 0.14 * hash(e.who * 5 + 2)) };
          big = 1.8;
        }
        const m = pool[n++];
        const u = age / OOH_LIFE;
        const q = Math.min(1, u / 0.12);
        m.material.map = oohTex[e.word];
        m.material.opacity = clamp(Math.min(q, (1 - u) / 0.35), 0, 1);
        m.scale.setScalar((0.5 + 0.4 * q) * px() * 0.85 * big);
        m.rotation.z = Math.sin(age * 9 + e.who) * 0.08; // a wobbly wince
        m.position.set(a.x, a.y + 60 * u * px() * 1.5, 0);
        m.visible = true;
      }
      for (let i = Math.max(0, Math.floor((t - HA_LIFE) / STEP) - 1); i < events.length; i++) {
        const e = events[i];
        if (e.t > t) break;
        const age = t - e.t;
        if (age >= HA_LIFE || n >= pool.length) continue;
        const lvl = crowd.level(e.t);
        if (lvl === 'cisza' || e.h > P.gestosc * crowd.power(e.t) * 0.75) continue;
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
      oohTex.forEach((t) => t.dispose());
      haGeo.dispose();
      bubble.geometry.dispose();
      bubble.material.dispose();
      pool.forEach((m) => m.material.dispose());
    },
  };
}
