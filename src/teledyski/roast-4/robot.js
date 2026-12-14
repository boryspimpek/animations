// The host (Roast 4, "AI Anonymous"): the same robot comic as in the earlier Roasts – ball with beach-ball stripes,
// yellow body with LEDs, cream head with a face on its screen, antenna – sitting on his ball in the middle of the circle
// of phones. The left hand holds the meeting's clipboard, the right one gestures. Turns to whoever the room looks at
// (the speaker; "Sunny." and "Kai?" – to them; his own lines – to the house), nods while he listens, smiles when the
// house laughs, is shocked when Kai says no. His own share: rolls out in front of the group (the ball rolls), "Hi, I'm
// Robo!" with a hand up, sweeps his whole arm over the house at "humans" leaning back, shrugs at "NOT sorry" – smug.
// Pose = average of the targets over the last moments (smoothed), still computed from t alone.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { voice, LINES } from './muzyka.js';
import { clamp } from './wspolne.js';

export const ROBOT = {
  r: 0.42, // ball radius [m]
  gesty: 1, // gesture strength of the free hand
  twarz: 0x5ff2ff, // face colour on the screen
};

export function createRobot(THREE, kit, { anchor, talk, focusPos, front, P = ROBOT }) {
  const { mk, toon, canvasTex } = kit;
  const R = P.r;
  const robot = new THREE.Group();
  anchor.add(robot);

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
  mk(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), steel, head, [0.3, 1.0, 0], 0).castShadow = false;
  const tip = mk(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 }), head, [0.3, 1.23, 0], 0.012);
  tip.castShadow = false;

  // face on the screen (canvas redrawn only when it changes)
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
  /** expr: neutral | smug | happy | serious | shock */
  function drawFace(expr, mouth, look, blink) {
    const key = `${P.twarz}|${expr}|${mouth.toFixed(2)}|${look.toFixed(2)}|${blink}`;
    if (key === lastFace) return;
    lastFace = key;
    const col = '#' + P.twarz.toString(16).padStart(6, '0');
    fx.fillStyle = '#071820';
    fx.fillRect(0, 0, 256, 160);
    fx.fillStyle = fx.strokeStyle = col;
    fx.shadowColor = col;
    fx.shadowBlur = 14;
    fx.lineWidth = 12;
    fx.lineCap = 'round';
    const lo = look * 18;
    for (const [x, i] of [
      [84, 0],
      [172, 1],
    ]) {
      if (expr === 'happy') {
        fx.beginPath();
        fx.arc(x + lo, 72, 22, Math.PI * 1.15, Math.PI * 1.85);
        fx.stroke();
      } else if (expr === 'shock') {
        // wide round eyes, brows up
        fx.beginPath();
        fx.arc(x + lo, 60, blink ? 4 : 24, 0, Math.PI * 2);
        fx.stroke();
        fx.beginPath();
        fx.moveTo(x + lo - 22, 18);
        fx.quadraticCurveTo(x + lo, 8, x + lo + 22, 18);
        fx.stroke();
      } else if (expr === 'serious') {
        // level, narrowed eyes under straight brows sloping in
        fx.beginPath();
        fx.moveTo(x + lo - 24, i === 0 ? 34 : 40);
        fx.lineTo(x + lo + 24, i === 0 ? 40 : 34);
        fx.stroke();
        rr(x + lo, 62, 34, blink ? 5 : 16, 6);
      } else if (blink) rr(x + lo, 60, 38, 7, 3);
      else if (expr === 'smug' && i === 0) rr(x + lo, 66, 38, 14, 6);
      else if (expr === 'smug') {
        // the other eye open under a cocky raised brow
        rr(x + lo, 60, 34, 40, 12);
        fx.beginPath();
        fx.moveTo(x + lo - 20, 24);
        fx.quadraticCurveTo(x + lo + 2, 6, x + lo + 22, 16);
        fx.stroke();
      }
      else rr(x + lo, 58, 34, 44, 12);
    }
    if (expr === 'shock' && mouth < 0.05) {
      fx.beginPath();
      fx.ellipse(128 + lo * 0.5, 120, 16, 20, 0, 0, Math.PI * 2);
      fx.stroke();
    } else if (expr === 'happy') {
      fx.beginPath();
      fx.arc(128 + lo * 0.5, 108, 36, 0, Math.PI);
      fx.closePath();
      fx.fill();
    } else if (expr === 'smug' && mouth < 0.05) {
      fx.beginPath();
      fx.moveTo(98, 122);
      fx.quadraticCurveTo(140, 132, 162, 110);
      fx.stroke();
    } else if (expr === 'smug') {
      // talking with a smirk: a lopsided grin that opens with the voice
      fx.beginPath();
      fx.moveTo(94, 116);
      fx.quadraticCurveTo(134, 124 + mouth * 30, 166, 102);
      fx.quadraticCurveTo(136, 114, 94, 116);
      fx.closePath();
      fx.fill();
      fx.stroke();
    } else if (expr === 'serious' && mouth < 0.05) rr(128 + lo * 0.5, 120, 44, 8, 4);
    else rr(128 + lo * 0.5, 120, 70 - mouth * 18, 8 + mouth * 30, 8);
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
  const cardArm = arm(-1), // holds the meeting's clipboard
    freeArm = arm(1);
  // the clipboard: hardboard, a metal clip, the sign-in sheet
  const clip = new THREE.Group();
  clip.position.set(0, -0.12, 0.08);
  clip.rotation.set(-1.15, 0, 0.1);
  cardArm.hand.add(clip);
  mk(new RoundedBoxGeometry(0.34, 0.46, 0.014, 2, 0.02), toon(0x9a6b3c), clip, null, 0.008);
  const sheet = canvasTex(160, 210, (g, w, h) => {
    g.fillStyle = '#fbfaf4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d2330';
    g.font = 'bold 18px sans-serif';
    g.fillText('SIGN-IN', 12, 28);
    g.strokeStyle = 'rgba(60,80,140,.5)';
    for (let y = 44; y < h - 8; y += 20) {
      g.beginPath();
      g.moveTo(10, y);
      g.lineTo(w - 10, y);
      g.stroke();
    }
    g.strokeStyle = '#1e4fa8';
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(14, 58 + i * 20);
      for (let x = 14; x < 70 + i * 9; x += 6) g.lineTo(x, 58 + i * 20 - 4 * Math.sin(x * 0.5 + i));
      g.stroke();
    }
  });
  mk(new THREE.PlaneGeometry(0.3, 0.39), toon(0xffffff, sheet), clip, [0, -0.02, 0.009], 0).castShadow = false;
  mk(new RoundedBoxGeometry(0.14, 0.05, 0.03, 2, 0.01), toon(0xb8bec8), clip, [0, 0.2, 0.012], 0.005);

  // whom his own lines are for: "Sunny." / "Kai?" – that phone, and so are his next lines in a row ("Sunny. … That's
  // why you're here."); the rest – the house
  const PHONE_NAMES = ['tim', 'lumi', 'sunny', 'kai'];
  const addressee = (li) => {
    for (let i = li; i >= 0 && LINES[i].speaker === 'host'; i--) {
      const m = /^(\w+)[.?!]/.exec(LINES[i].text);
      const n = m ? m[1].toLowerCase() : null;
      if (PHONE_NAMES.includes(n)) return n;
    }
    return null;
  };
  // the yaw (anchor frame) towards a point
  const W = new THREE.Vector3();
  const yawTo = (p, z0) => {
    W.copy(p);
    anchor.worldToLocal(W);
    return Math.atan2(W.x, W.z - z0);
  };
  const DIST = front; // how far he rolls out [m]

  // pose target at t (numbers – averaged over time)
  const KEYS = ['yaw', 'ux', 'uz', 'hy', 'hz', 'hx', 'csx', 'csz', 'cex', 'fsx', 'fsz', 'fex', 'look', 'lift'];
  const FP = new THREE.Vector3();
  function target(t) {
    const st = talk.at(t);
    const G = P.gesty;
    const host = st.speaker === 'host';
    const g = 0.5 + 0.5 * Math.sin(t * 3.1);
    const z0 = st.roll * DIST;
    // whom he faces: the addressee of his line, the speaking phone, the one the chorus answers; the house otherwise
    // (in the pause after his own line – still its addressee)
    const own = host ? st.line : st.speaker === null && st.last >= 0 && LINES[st.last].speaker === 'host' ? st.last : -1;
    let who = own >= 0 ? addressee(own) : st.focus && st.focus !== 'host' ? st.focus : null;
    if (st.roll > 0.05) who = null; // out in front – the house
    let yaw = 0,
      look = 0;
    if (who) {
      const a = yawTo(focusPos(who, FP), z0);
      yaw = a * 0.55;
      look = clamp(a * 0.9, -1, 1);
    }
    let ux = 0,
      uz = 0,
      hy = who ? yaw * 0.6 : Math.sin(t * 0.5) * 0.12,
      hz = 0,
      hx = 0,
      lift = 0;
    // clipboard arm: holds it in front of the chest
    let csx = -0.75,
      csz = 0.12,
      cex = -1.0;
    // free arm: hand resting on the ball's rim
    let fsx = -0.25,
      fsz = 0.18,
      fex = -0.55;
    if (host) {
      fsx = -0.55 - 0.5 * g * G;
      fsz = 0.25 + 0.35 * G * (0.5 + 0.5 * Math.sin(t * 2.3));
      fex = -0.9 - 0.55 * g * G;
      hx = Math.sin(t * 6) * 0.04;
      if (who) {
        // "Sunny." / "Kai?" – an open hand towards them
        fsx = -1.15;
        fsz = 0.55;
        fex = -0.3;
      }
    } else if (st.laughing) {
      // the house laughs: he enjoys it (a little bounce, the happy face)
      hx = -0.08;
      hz = Math.sin(t * 9) * 0.05;
      lift = 0.03 * Math.abs(Math.sin(t * 10));
    } else if (st.speaker) {
      // listening: head tilted, a slow nod
      hz = 0.1;
      hx = Math.sin(t * 2.2) * 0.05 + 0.04;
    }
    if (st.no > 0) {
      // Kai said no: shocked, leans back
      const k = st.no;
      ux = ux * (1 - k) - 0.1 * k;
      hx = hx * (1 - k) - 0.12 * k;
    }
    if (st.roll > 0) {
      // his own share: out in front, to the house
      const k = st.roll;
      ux *= 1 - k;
      hz *= 1 - k;
    }
    if (st.hand > 0) {
      // "Hi, I'm Robo!" – the free hand up
      const k = st.hand;
      const wv = Math.sin(t * 9);
      fsx = fsx * (1 - k) + -2.6 * k;
      fsz = fsz * (1 - k) + (0.3 + 0.08 * wv) * k;
      fex = fex * (1 - k) + (-0.25 + 0.15 * wv) * k;
      hx = hx * (1 - k) - 0.06 * k;
    }
    if (st.sweepK > 0) {
      // "I roast humans…": the whole arm, straight, sweeps the house from one side to the other, leaning back
      const k = st.sweepK;
      const u = st.sweep;
      fsx = fsx * (1 - k) + -1.45 * k;
      fsz = fsz * (1 - k) + (-0.55 + 1.5 * u) * k;
      fex = fex * (1 - k) + -0.08 * k;
      ux = ux * (1 - k) - 0.14 * k;
      yaw = yaw * (1 - k) + (-0.25 + 0.5 * u) * k;
      hy = hy * (1 - k) + (-0.2 + 0.4 * u) * k;
      hx = hx * (1 - k) - 0.1 * k;
    }
    if (st.shrug > 0) {
      // "And I'm NOT sorry." – both forearms up, palms out, a shrug
      const k = st.shrug;
      fsx = fsx * (1 - k) + -0.35 * k;
      fsz = fsz * (1 - k) + 0.75 * k;
      fex = fex * (1 - k) + -1.55 * k;
      csx = csx * (1 - k) + -0.35 * k;
      csz = csz * (1 - k) + -0.55 * k;
      cex = cex * (1 - k) + -1.45 * k;
      hz = hz * (1 - k) + 0.16 * k;
      lift = lift * (1 - k) + 0.06 * k;
      ux = ux * (1 - k) - 0.05 * k;
    }
    if (st.outro > 0 && st.shrug < 0.5) {
      // the house laughs at the end: he basks in it
      const k = st.outro;
      hx = hx * (1 - k) - 0.1 * k;
      lift = Math.max(lift, 0.03 * k * Math.abs(Math.sin(t * 9)));
    }
    return { yaw, ux, uz, hy, hz, hx, csx, csz, cex, fsx, fsz, fex, look, lift };
  }
  function pose(t) {
    const tau = 0.14,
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

  function apply(t) {
    const st = talk.at(t);
    const p = pose(t);
    // rolling out: the ball turns as it goes
    const z = st.roll * DIST;
    robot.position.set(0, 0, z);
    ball.rotation.x = z / R;
    robot.rotation.y = p.yaw;
    upper.rotation.set(p.ux, 0, p.uz);
    upper.position.y = 2 * R - 0.02 + Math.sin(t * 9) * 0.006 + p.lift;
    head.rotation.set(p.hx, p.hy, p.hz);
    cardArm.sh.rotation.set(p.csx, 0, p.csz);
    cardArm.el.rotation.x = p.cex;
    freeArm.sh.rotation.set(p.fsx, 0, p.fsz);
    freeArm.el.rotation.x = p.fex;
    // the clipboard goes under the arm for his own share (hidden by the body – it simply stays in the hand)

    const talking = st.speaker === 'host' || (st.speaker === 'all' && st.chorus?.to !== 'host');
    const mouth = talking ? clamp(voice('host', t) * 1.25, 0, 1) : 0;
    const expr =
      st.no > 0.3
        ? 'shock'
        : st.shrug > 0.3 || st.sweepK > 0.3 || st.outro > 0.5
          ? 'smug'
          : st.laughing
            ? 'happy'
            : st.hand > 0.3
              ? 'happy'
              : talking
                ? 'neutral'
                : st.speaker
                  ? 'neutral'
                  : 'smug';
    drawFace(expr, Math.round(mouth * 20) / 20, Math.round(p.look * 20) / 20, st.blink);
    const blinkTip = 1.4 + Math.sin(t * (st.laughing ? 20 : 4)) * 0.9;
    tip.material.color.setRGB(blinkTip, 0.15, 0.15);
    leds.forEach((l, i) => l.material.color.setHSL((i * 0.3 + t * 0.1) % 1, 1, 0.5 + 0.35 * Math.sin(t * 5 + i * 2)));
  }

  return {
    group: robot,
    head,
    update: apply,
  };
}
