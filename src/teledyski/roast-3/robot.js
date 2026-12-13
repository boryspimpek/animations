// The host (Roast 3): the same robot comic as in Roast / Roast 2 – ball with beach-ball stripes, yellow body with LEDs,
// cream head with a face on its screen, antenna – now behind the talk-show desk (the ball hidden by it). Left hand
// holds the blue cue cards, the right one gestures. Turns to the guest (or to the house on his lines to the house),
// listens with his forearms on the desk, slaps the desk when the house laughs, laughs himself where the script says
// so, leans in for the deep questions, presents the guest ("Helpy, everybody!") and waves to the house at the end.
// Pose = average of the targets over the last moments (smoothed), still computed from t alone.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { voice } from './muzyka.js';
import { clamp } from './wspolne.js';

export const ROBOT = {
  r: 0.42, // ball radius [m]
  gesty: 1, // gesture strength of the free hand
  twarz: 0x5ff2ff, // face colour on the screen
};

export function createRobot(THREE, kit, { anchor, talk, guestAnchor, P = ROBOT }) {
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
  mk(new THREE.SphereGeometry(R, 32, 20), toon(0xffffff, ballTex), robot, [0, R, 0]);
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
  /** expr: neutral | smug | happy | serious */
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
      } else if (expr === 'serious') {
        // level, narrowed eyes under straight brows sloping in
        fx.beginPath();
        fx.moveTo(x + lo - 24, i === 0 ? 34 : 40);
        fx.lineTo(x + lo + 24, i === 0 ? 40 : 34);
        fx.stroke();
        rr(x + lo, 62, 34, blink ? 5 : 16, 6);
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
  const cardArm = arm(-1), // towards the guest: holds the cue cards
    freeArm = arm(1);
  // cue cards in the left hand (a little fanned)
  const cards = new THREE.Group();
  cards.position.set(0, -0.1, 0.06);
  cards.rotation.set(-1.2, 0, 0);
  cardArm.hand.add(cards);
  for (let i = 0; i < 3; i++) {
    const c = mk(new THREE.BoxGeometry(0.3, 0.2, 0.006), toon(i % 2 ? 0x9cc3e8 : 0xb4d2ef), cards, [i * 0.012, i * 0.006, i * 0.007], 0.006);
    c.rotation.z = (i - 1) * 0.06;
  }

  // the angle to turn towards the guest (in the anchor's frame)
  anchor.updateWorldMatrix(true, false);
  const gp = guestAnchor.getWorldPosition(new THREE.Vector3());
  anchor.worldToLocal(gp);
  const TO_GUEST = Math.atan2(gp.x, gp.z);

  // pose target at t (numbers – averaged over time)
  const KEYS = ['yaw', 'ux', 'uz', 'hy', 'hz', 'hx', 'csx', 'csz', 'cex', 'fsx', 'fsz', 'fex', 'look', 'slap'];
  const DESK = { sx: -0.72, ex: -0.72 }; // forearms on the desk
  function target(t) {
    const st = talk.at(t);
    const G = P.gesty;
    const host = st.speaker === 'host';
    const g = 0.5 + 0.5 * Math.sin(t * 3.1);
    // to the guest – unless the line is for the house, the woman speaks or everyone stares at her, or the applause at the end
    const toGuest = !st.toHouse && st.speaker !== 'woman' && !(st.stare > 0.5 && !host) && st.outro < 0.5;
    const ownLaugh = st.sound?.who === 'host' && st.sound.kind === 'laugh';
    // turn: towards the guest when talking with him or listening, towards the house on house lines / applause / the woman
    let yaw = toGuest ? TO_GUEST * 0.3 : 0.12;
    if (st.clap > 0.3 && !host) yaw = 0.05;
    let ux = 0,
      uz = 0,
      hy = toGuest ? TO_GUEST * 0.22 : 0,
      hz = 0,
      hx = 0;
    // free (right) arm: on the desk, gesturing while talking
    let fsx = DESK.sx,
      fsz = -0.12,
      fex = DESK.ex,
      slap = 0;
    // card arm: on the desk holding the cards, lifted to read them at the start of a question
    let csx = DESK.sx,
      csz = 0.16,
      cex = DESK.ex;
    if (host) {
      fsx = -0.55 - 0.55 * g * G;
      fsz = 0.2 + 0.4 * G * (0.5 + 0.5 * Math.sin(t * 2.3));
      fex = -0.9 - 0.6 * g * G;
      hx = Math.sin(t * 6) * 0.04;
      hy += Math.sin(t * 0.9) * 0.18;
      if (st.toHouse) {
        // open arm to the house
        fsx = -0.9 - 0.3 * g;
        fsz = 0.7;
        fex = -0.5;
      }
      if (st.punch) {
        fsx = -1.2;
        fsz = 0.45;
        fex = -0.2;
      }
      if (st.present) {
        // "Helpy, everybody!" – the card hand opens towards the guest
        csx = -1.15;
        csz = -0.55;
        cex = -0.25;
        hy = TO_GUEST * 0.12;
      }
    } else if (st.laughing || ownLaugh) {
      // slaps the desk, head back
      slap = 1;
      ux = -0.08;
      hx = -0.18;
      hz = Math.sin(t * 14) * 0.08;
    } else {
      // listening: head tilted, a slow nod while the guest talks
      hz = 0.1;
      hx = st.speaker === 'guest' ? Math.sin(t * 2.2) * 0.05 + 0.04 : 0;
    }
    if (st.outro > 0 && !host) {
      // the applause at the end: waves to the house with the free hand
      const k = st.outro;
      const wv = Math.sin(t * 8);
      yaw = yaw * (1 - k) + 0.1 * k;
      hy = hy * (1 - k) + Math.sin(t * 0.8) * 0.15 * k;
      hx = hx * (1 - k) - 0.05 * k;
      fsx = fsx * (1 - k) + -2.5 * k;
      fsz = fsz * (1 - k) + (0.35 + 0.22 * wv) * k;
      fex = fex * (1 - k) + (-0.35 + 0.25 * wv) * k;
      slap *= 1 - k;
    }
    if (st.lean > 0) {
      // the serious question: leans over the desk towards the guest
      const k = st.lean;
      ux = ux * (1 - k) + 0.3 * k;
      yaw = yaw * (1 - k) + TO_GUEST * 0.45 * k;
      hy = hy * (1 - k) + TO_GUEST * 0.2 * k;
      hx = hx * (1 - k) + 0.12 * k;
      fsx = fsx * (1 - k) + -0.95 * k;
      fsz = fsz * (1 - k) + -0.05 * k;
      fex = fex * (1 - k) + -0.55 * k;
      csx = csx * (1 - k) + -0.95 * k;
      cex = cex * (1 - k) + -0.55 * k;
    }
    return {
      yaw,
      ux,
      uz,
      hy,
      hz,
      hx,
      csx,
      csz,
      cex,
      fsx,
      fsz,
      fex,
      look: toGuest ? -0.7 : 0,
      slap,
    };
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
    robot.rotation.y = p.yaw;
    upper.rotation.set(p.ux, 0, p.uz);
    // his own laugh between the lines (from the script) – bounces like with the house
    const ownLaugh = st.sound?.who === 'host' && st.sound.kind === 'laugh' && voice('host', t) > 0.1;
    const laughing = st.laughing || ownLaugh;
    upper.position.y = 2 * R - 0.02 + Math.sin(t * 9) * 0.006 + (laughing ? Math.abs(Math.sin(t * 11)) * 0.04 : 0);
    head.rotation.set(p.hx, p.hy, p.hz);
    cardArm.sh.rotation.set(p.csx, 0, p.csz);
    cardArm.el.rotation.x = p.cex;
    // slapping the desk: the forearm goes up and down fast
    const slap = p.slap * Math.abs(Math.sin(t * 13));
    freeArm.sh.rotation.set(p.fsx + slap * -0.25, 0, p.fsz);
    freeArm.el.rotation.x = p.fex - slap * 0.6;

    const talking = st.speaker === 'host';
    const mouth = talking ? clamp(voice('host', t) * 1.25, 0, 1) : 0;
    const expr = laughing || st.outro > 0.5 ? 'happy' : st.lean > 0.5 ? 'serious' : talking ? 'neutral' : st.speaker ? 'neutral' : 'smug';
    drawFace(expr, Math.round(mouth * 20) / 20, Math.round(p.look * 20) / 20, st.blink);
    const blinkTip = 1.4 + Math.sin(t * (laughing ? 20 : 4)) * 0.9;
    tip.material.color.setRGB(blinkTip, 0.15, 0.15);
    leds.forEach((l, i) => l.material.color.setHSL((i * 0.3 + t * 0.1) % 1, 1, 0.5 + 0.35 * Math.sin(t * 5 + i * 2)));
  }

  return {
    group: robot,
    head,
    update: apply,
  };
}
