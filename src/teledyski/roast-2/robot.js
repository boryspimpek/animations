// Robot-komik: jeździ na kuli (pasy jak piłka plażowa), żółty tułów z LED-ami, kremowa głowa z ekranem-twarzą,
// antena, ręka z mikrofonem i wolna ręka do gestów. Bryły z prototypu (piosenki/roast/robot-standup.html).
// Poza = średnia celów z ostatnich chwil (smoothed) – płynnie, a wciąż liczona z samego t.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { vocal } from './muzyka.js';
import { clamp } from './wspolne.js';

export const ROBOT = {
  r: 0.42, // promień kuli [m]
  z: 0.4,
  gesty: 1, // siła gestów wolnej ręki
  twarz: 0x5ff2ff, // kolor twarzy na ekranie
  disgust: 0x8dff4a, // face colour when disgusted (Roast 2: green instead of the angry red)
};

export function createRobot(THREE, kit, { parent, show, P = ROBOT }) {
  const { mk, toon, canvasTex } = kit;
  const R = P.r;
  const robot = new THREE.Group();
  robot.position.set(0, 1, P.z);
  parent.add(robot);

  const ballTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#2b2f3a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2b632';
    for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 11, h);
    g.fillStyle = '#e8e4da';
    g.fillRect(0, 57, w, 14);
  });
  const ball = mk(new THREE.SphereGeometry(R, 32, 20), toon(0xffffff, ballTex), robot, [0, R, 0]);
  const upper = new THREE.Group();
  upper.position.y = 2 * R - 0.02;
  robot.add(upper);
  const yellow = toon(0xf2b632),
    cream = toon(0xe8e4da),
    steel = toon(0x9aa3b5),
    orange = toon(0xe86a2c),
    ink = toon(0x1d2330);
  const ring = mk(new THREE.TorusGeometry(0.34, 0.07, 10, 28), ink, upper, [0, 0.02, 0]);
  ring.rotation.x = Math.PI / 2;
  mk(new RoundedBoxGeometry(1.1, 0.95, 0.8, 4, 0.16), yellow, upper, [0, 0.6, 0]);
  mk(new RoundedBoxGeometry(0.62, 0.34, 0.06, 2, 0.03), ink, upper, [0, 0.62, 0.4], 0.012);
  const leds = [0xff4040, 0xb6ff3d, 0x3de0ff].map((c, i) =>
    mk(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: c }), upper, [(i - 1) * 0.16, 0.62, 0.44], 0),
  );
  mk(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 16), steel, upper, [0, 1.14, 0], 0);
  const head = new THREE.Group();
  head.position.y = 1.25;
  upper.add(head);
  mk(new RoundedBoxGeometry(1.25, 0.85, 0.85, 4, 0.2), cream, head, [0, 0.43, 0]);
  mk(new RoundedBoxGeometry(1.05, 0.68, 0.06, 2, 0.03), ink, head, [0, 0.43, 0.42], 0.012);
  for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 20), orange, head, [s * 0.66, 0.43, 0], 0).rotation.z = Math.PI / 2;
  // antenna casts no shadow (Roast 2: from behind it drew a stain down the back of the head)
  mk(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), steel, head, [0.3, 1.0, 0], 0).castShadow = false;
  const tip = mk(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 }), head, [0.3, 1.23, 0], 0.012);
  tip.castShadow = false;

  // twarz na ekranie (canvas przerysowywany tylko przy zmianie)
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 160;
  const fx = fc.getContext('2d');
  const faceTex = new THREE.CanvasTexture(fc);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.5875), new THREE.MeshBasicMaterial({ map: faceTex, color: new THREE.Color(1.5, 1.5, 1.5) }));
  screen.position.set(0, 0.43, 0.455);
  head.add(screen);
  const rr = (x, y, w, h, r) => {
    fx.beginPath();
    fx.roundRect(x - w / 2, y - h / 2, w, h, r);
    fx.fill();
  };
  let lastFace = '';
  function drawFace(expr, mouth, look, blink) {
    const key = `${P.twarz}|${P.disgust}|${expr}|${mouth.toFixed(2)}|${look.toFixed(2)}|${blink}`;
    if (key === lastFace) return;
    lastFace = key;
    const col = '#' + (expr === 'disgust' ? P.disgust : P.twarz).toString(16).padStart(6, '0');
    fx.fillStyle = expr === 'disgust' ? '#06160a' : '#071820';
    fx.fillRect(0, 0, 256, 160);
    fx.fillStyle = fx.strokeStyle = col;
    fx.shadowColor = col;
    fx.shadowBlur = 14;
    fx.lineWidth = 12;
    fx.lineCap = 'round';
    const lo = look * 16;
    for (const [x, i] of [
      [84, 0],
      [172, 1],
    ]) {
      if (expr === 'happy') {
        fx.beginPath();
        fx.arc(x + lo, 72, 22, Math.PI * 1.15, Math.PI * 1.85);
        fx.stroke();
      } else if (expr === 'disgust') {
        // lopsided: one brow arched high over a heavy-lidded eye, the other pulled down over a squint
        fx.beginPath();
        if (i === 0) {
          fx.moveTo(x + lo - 26, 36);
          fx.quadraticCurveTo(x + lo - 2, 14, x + lo + 22, 28);
        } else {
          fx.moveTo(x + lo - 24, 46);
          fx.lineTo(x + lo + 24, 40);
        }
        fx.stroke();
        rr(x + lo, i === 0 ? 64 : 66, i === 0 ? 38 : 34, blink ? 5 : i === 0 ? 13 : 6, 4);
      } else if (blink) rr(x + lo, 60, 38, 7, 3);
      else if (expr === 'smug' && i === 0) rr(x + lo, 66, 38, 14, 6);
      else rr(x + lo, 58, 34, 44, 12);
    }
    if (expr === 'happy') {
      fx.beginPath();
      fx.arc(128 + lo * 0.5, 108, 36, 0, Math.PI);
      fx.closePath();
      fx.fill();
    } else if (expr === 'smug' && mouth < 0.05) {
      fx.beginPath();
      fx.moveTo(98, 122);
      fx.quadraticCurveTo(140, 132, 162, 110);
      fx.stroke();
    } else if (expr === 'disgust') {
      // "ugh": a wobbly line sagging to one side, opened by the voice; tongue out when silent
      const a = 4 + mouth * 12;
      fx.beginPath();
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        fx.lineTo(90 + u * 80 + lo * 0.5, 116 + u * u * 12 + Math.sin(u * Math.PI * 3) * a);
      }
      fx.stroke();
      if (mouth < 0.1) rr(116 + lo * 0.5, 132, 22, 22, 10);
    } else rr(128 + lo * 0.5, 120, 70 - mouth * 18, 8 + mouth * 30, 8);
    faceTex.needsUpdate = true;
  }

  function arm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.68, 0.85, 0);
    upper.add(sh);
    mk(new THREE.SphereGeometry(0.14, 16, 12), orange, sh);
    mk(new THREE.CapsuleGeometry(0.075, 0.32, 4, 10), steel, sh, [0, -0.24, 0]);
    const el = new THREE.Group();
    el.position.y = -0.48;
    sh.add(el);
    mk(new THREE.SphereGeometry(0.095, 14, 10), orange, el);
    mk(new THREE.CapsuleGeometry(0.07, 0.3, 4, 10), steel, el, [0, -0.22, 0]);
    const hand = new THREE.Group();
    hand.position.y = -0.44;
    el.add(hand);
    mk(new THREE.SphereGeometry(0.1, 14, 10), ink, hand, null, 0.012);
    for (const f of [-1, 1]) mk(new THREE.BoxGeometry(0.05, 0.14, 0.05), ink, hand, [f * 0.055, -0.1, 0], 0);
    return { sh, el, hand, side };
  }
  const micArm = arm(-1),
    freeArm = arm(1);
  const mic = new THREE.Group();
  micArm.hand.add(mic);
  mk(new THREE.CylinderGeometry(0.035, 0.028, 0.28, 10), toon(0x15151c), mic, [0, -0.16, 0], 0.01);
  mk(new THREE.SphereGeometry(0.078, 14, 10), toon(0x5a5f6e), mic, [0, -0.33, 0], 0.012);

  // cel pozy w chwili t (liczby – uśredniane w czasie)
  const KEYS = ['uz', 'uy', 'ux', 'hy', 'hz', 'hx', 'msx', 'msz', 'mex', 'fsx', 'fsz', 'fex', 'look'];
  function target(t) {
    const st = show.at(t);
    const m = st.mode;
    const v = st.vel;
    const talking = m === 'talk' || m === 'punch';
    const g = 0.5 + 0.5 * Math.sin(t * 3.1);
    const G = P.gesty;
    let fsx = -0.15,
      fsz = 0.2,
      fex = -0.3;
    if (st.disgust > 0) {
      // "ew": the free hand up and waving it off
      fsx = -1.15;
      fsz = 0.15 + 0.12 * Math.sin(t * 16);
      fex = -0.55;
    } else if (m === 'talk') {
      fsx = -0.3 - 0.7 * g * G;
      fsz = 0.25 + 0.45 * G * (0.5 + 0.5 * Math.sin(t * 2.3));
      fex = -0.6 - 0.6 * g * G;
    } else if (m === 'punch') {
      fsx = -0.5 - 1.0 * G;
      fsz = 0.4 + 0.55 * G;
      fex = -0.15;
    } else if (m === 'laugh') {
      fsx = -0.6 + Math.sin(t * 12) * 0.15;
      fsz = 0.7;
      fex = -1.6;
    } else if (m === 'roll') {
      fsx = -0.2 - Math.abs(v) * 0.2;
      fsz = 0.25 + Math.abs(v) * 0.15;
      fex = -0.4;
    } else if (m === 'pause') {
      fsx = -0.1;
      fsz = 0.12;
      fex = -1.9;
    }
    const micUp = m !== 'laugh' && m !== 'roll';
    return {
      uz: clamp(-(v * 0.07 + st.acc * 0.03), -0.32, 0.32),
      uy: clamp(v * 0.25, -0.5, 0.5),
      ux: st.disgust > 0 ? -0.12 : m === 'punch' ? 0.13 : m === 'laugh' ? -0.08 : 0,
      hy: st.disgust > 0 ? 0.22 : talking ? Math.sin(t * 0.9) * 0.35 : m === 'pause' ? 0.15 : 0,
      hz: st.disgust > 0 ? -0.12 : m === 'pause' ? 0.16 : m === 'laugh' ? Math.sin(t * 14) * 0.09 : 0,
      hx: st.disgust > 0 ? -0.06 : talking ? Math.sin(t * 6) * 0.05 : m === 'laugh' ? -0.15 : 0,
      msx: micUp ? -0.75 : -0.35,
      msz: micUp ? 0.38 : 0.15,
      mex: micUp ? -1.75 : -1.1,
      fsx,
      fsz,
      fex,
      look: clamp(v * 0.5, -1, 1),
    };
  }
  function pose(t) {
    const tau = 0.12,
      n = 8,
      step = (tau * 2.5) / n;
    const out = Object.fromEntries(KEYS.map((k) => [k, 0]));
    let w = 0;
    for (let i = 0; i < n; i++) {
      const k = Math.exp(-(i * step) / tau);
      const p = target(t - i * step);
      for (const key of KEYS) out[key] += p[key] * k;
      w += k;
    }
    for (const key of KEYS) out[key] /= w;
    return out;
  }

  // ---- Roast 2 gestures on top of the smoothed pose (moments from the timeline, all computed from t)
  const M = show.M;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const lerp = (a, b, k) => a + (b - a) * k;
  /** six-seven: both hands out front, palms up, see-sawing up and down like weighing two things */
  function sixSeven(t) {
    const u = t - M.sixSeven;
    if (u < 0 || u > 1.6) return null;
    return { w: Math.max(0, Math.min(1, u / 0.15, (1.6 - u) / 0.3)), osc: Math.sin(u * Math.PI * 2 * 2.6) };
  }
  const DROP = { sx: -1.4, sz: -0.35, ex: -0.05, hand: 1.45 }; // mic arm straight out, the mic hanging below the hand
  const REST = { sx: -0.15, sz: 0.12, ex: -0.3 }; // the empty hand afterwards

  // the dropped mic: its own copy in the stage group, head at the origin, handle up
  const dropMic = new THREE.Group();
  parent.add(dropMic);
  mk(new THREE.CylinderGeometry(0.035, 0.028, 0.28, 10), toon(0x15151c), dropMic, [0, 0.17, 0], 0.01);
  mk(new THREE.SphereGeometry(0.078, 14, 10), toon(0x5a5f6e), dropMic, [0, 0, 0], 0.012);
  const micHead = mic.children[1];
  const FLOOR = robot.position.y + 0.078; // head resting on the boards
  const LIE = Math.PI / 2 - Math.atan((0.078 - 0.035) / 0.3); // lying on its side, handle a bit lower than the head
  let micStart = null; // { p, q } – the in-hand mic at the moment of release, in stage coordinates
  const qUp = new THREE.Quaternion();
  const qTip = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  function apply(t) {
    const st = show.at(t);
    const p = pose(t);
    robot.position.x = st.x;
    robot.visible = Math.abs(st.x) < 11.2; // deep in the wings (Roast 2: rolls on / off)
    ball.rotation.set(0, 0, -st.x / R);
    upper.rotation.set(p.ux, p.uy, p.uz);
    const laughing = st.mode === 'laugh';
    const dis = st.disgust;
    upper.position.y = 2 * R - 0.02 + Math.sin(t * 9) * 0.006 + (laughing ? Math.abs(Math.sin(t * 11)) * 0.05 : 0) + dis * Math.sin(t * 38) * 0.005;
    head.rotation.set(p.hx, p.hy, p.hz);
    micArm.sh.rotation.set(p.msx, 0, p.msz);
    micArm.el.rotation.x = p.mex;
    micArm.hand.rotation.x = 0;
    freeArm.sh.rotation.set(p.fsx, 0, p.fsz);
    freeArm.el.rotation.x = p.fex;

    const six = sixSeven(t);
    if (six) {
      const { w, osc } = six;
      // upper arms forward and out, forearms up in front of the chest, see-sawing in turn
      freeArm.sh.rotation.set(lerp(p.fsx, -0.5, w), 0, lerp(p.fsz, 0.6, w));
      freeArm.el.rotation.x = lerp(p.fex, -1.5 + 0.5 * osc, w);
      micArm.sh.rotation.set(lerp(p.msx, -0.5, w), 0, lerp(p.msz, -0.6, w));
      micArm.el.rotation.x = lerp(p.mex, -1.5 - 0.5 * osc, w);
      upper.rotation.z += 0.05 * osc * w;
      head.rotation.z += 0.06 * osc * w;
    }

    const t0 = M.micDrop;
    if (t > t0 - 0.7) {
      const up = ease((t - (t0 - 0.7)) / 0.4);
      const down = ease((t - (t0 + 0.45)) / 0.45);
      const from = t < t0 ? { sx: p.msx, sz: p.msz, ex: p.mex } : DROP;
      const to = t < t0 ? DROP : REST;
      const k = t < t0 ? up : down;
      micArm.sh.rotation.set(lerp(from.sx, to.sx, k), 0, lerp(from.sz, to.sz, k));
      micArm.el.rotation.x = lerp(from.ex, to.ex, k);
      micArm.hand.rotation.x = DROP.hand * (t < t0 ? up : 1 - down);
      head.rotation.x -= 0.1 * up * (1 - down); // chin up
    }
    mic.visible = t < t0;

    const talking = st.mode === 'talk' || st.mode === 'punch';
    const mouth = talking ? clamp(vocal(t) * 1.25, 0, 1) : 0;
    drawFace(st.expr, Math.round(mouth * 20) / 20, Math.round(p.look * 20) / 20, st.blink);
    const hot = laughing || dis > 0;
    const blinkTip = 1.4 + Math.sin(t * (hot ? 20 : 4)) * 0.9;
    if (dis > 0) tip.material.color.setRGB(0.2, blinkTip, 0.25);
    else tip.material.color.setRGB(blinkTip, 0.15, 0.15);
    leds.forEach((l, i) =>
      dis > 0 ? l.material.color.setRGB(0.35, 1.5, 0.2) : l.material.color.setHSL((i * 0.3 + t * 0.1) % 1, 1, 0.5 + 0.35 * Math.sin(t * 5 + i * 2)),
    );
  }

  function updateDropMic(t) {
    const u = t - M.micDrop;
    dropMic.visible = u >= 0;
    if (u < 0) return;
    const { p, q } = micStart;
    const g = 11;
    const hit = Math.sqrt((2 * Math.max(0, p.y - FLOOR)) / g);
    if (u < hit) {
      dropMic.position.set(p.x, p.y - 0.5 * g * u * u, p.z);
      dropMic.quaternion.slerpQuaternions(q, qUp, u / Math.max(hit, 1e-3));
      return;
    }
    // on the boards: a little hop, then it topples over and rocks
    const v = u - hit;
    const s = Math.min(1, v / 0.32);
    let a = LIE * s * s;
    if (s >= 1) a = LIE - 0.16 * Math.exp(-(v - 0.32) * 7) * Math.abs(Math.sin((v - 0.32) * 18));
    dropMic.position.set(p.x, FLOOR + (v < 0.15 ? 0.05 * Math.sin((v / 0.15) * Math.PI) : 0), p.z);
    dropMic.quaternion.copy(qTip.setFromAxisAngle(zAxis, a));
  }

  // where the mic is at the release: pose the robot for that moment and read it off the scene graph
  apply(M.micDrop);
  micStart = {
    p: parent.worldToLocal(micHead.getWorldPosition(new THREE.Vector3())),
    q: parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(mic.getWorldQuaternion(new THREE.Quaternion())),
  };
  // the middle of the mic lying on the boards (stage coordinates) – the followspot finds it at the end
  const micRest = new THREE.Vector3(micStart.p.x - 0.15 * Math.sin(LIE), FLOOR, micStart.p.z);

  return {
    group: robot,
    head,
    micRest,
    update(t) {
      updateDropMic(t);
      apply(t);
    },
  };
}
