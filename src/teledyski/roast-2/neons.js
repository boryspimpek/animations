// Neons on the brick wall of the Roast 2 club. From Roast: "Stand-up" (pink script) and "ROBO" (cyan, flickers now
// and then). New: a microphone (amber, its sparkle rays blink in turn), a laughing face (lime) and a LAUGH light box
// that lights up while the house laughs and blinks when it roars (crowd.power) – the comic's own applause sign.
// Every sign has its cable: down to a small transformer box on the wall, or up into the flies.
// Neons are canvas planes (tube = blurred stroke + bright core), glow on the bricks = additive decals.
import { rng, FONT, hash } from './wspolne.js';
import { SONG } from './muzyka.js';

const css = (THREE, hex) => '#' + new THREE.Color(hex).getHexString();
const core = (THREE, hex) => '#' + new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.82).getHexString();

/** Glass tube look: wide blurred stroke, narrower stroke, bright core. `draw(g)` builds the path(s) and strokes/fills. */
function tubeStyle(g, col, coreCol, pass, wk = 1) {
  g.lineJoin = g.lineCap = 'round';
  g.shadowColor = col;
  if (pass === 0) {
    g.shadowBlur = 36;
    g.strokeStyle = col;
    g.lineWidth = 14 * wk;
  } else if (pass === 1) {
    g.shadowBlur = 14;
    g.strokeStyle = col;
    g.lineWidth = 7 * wk;
  } else {
    g.shadowBlur = 8;
    g.strokeStyle = coreCol;
    g.fillStyle = coreCol;
    g.lineWidth = 3.5 * wk;
  }
}

export function createNeons(THREE, kit, { parent, P, crowd, crowdLevels, glowMat }) {
  const { mk, toon, canvasTex } = kit;
  const R = rng(17);
  const group = new THREE.Group();
  parent.add(group);
  const WZ = -3.93; // just in front of the bricks
  const C = (hex) => css(THREE, hex);
  const K = (hex) => core(THREE, hex);
  const neonMat = (tex, k = 1.8) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(k, k, k) });
  const plane = (tex, w, h, x, y, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), neonMat(tex, k));
    m.position.set(x, y, WZ);
    group.add(m);
    return m;
  };
  const decal = (col, k, w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat(col, k));
    m.position.set(x, y, WZ - 0.015);
    group.add(m);
    return m;
  };
  /** neon from paths: strokes(g) draws the strokes of one pass (called 3×); icons use a thicker tube (wk) */
  const neonTex = (w, h, col, strokes, wk = 1.5) =>
    canvasTex(w, h, (g) => {
      for (let pass = 0; pass < 3; pass++) {
        tubeStyle(g, C(col), K(col), pass, wk);
        strokes(g, pass);
      }
    });

  // ------------------------------------------------------------ "Stand-up" and "ROBO" (as in Roast)
  const textTube = (g, text, x, y, col) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let pass = 0; pass < 3; pass++) {
      tubeStyle(g, C(col), K(col), pass);
      if (pass < 2) g.strokeText(text, x, y);
      else g.fillText(text, x, y);
    }
  };
  const standTex = canvasTex(1024, 340, (g, w, h) => {
    g.font = `150px ${FONT.neon}`;
    textTube(g, 'Stand-up', w / 2, h / 2 + 4, P.neon);
  });
  const roboTex = canvasTex(512, 200, (g, w, h) => {
    g.font = `124px ${FONT.komiks}`;
    textTube(g, 'ROBO', w / 2, h / 2 + 6, P.neon2);
  });
  const standSign = plane(standTex, 7.4, 2.46, 0.3, 6.6, 1.8);
  const roboSign = plane(roboTex, 3.0, 1.17, 3.3, 8.05, 1.8);
  roboSign.position.z = WZ + 0.01;
  roboSign.rotation.z = -0.1;
  const neonPink = new THREE.PointLight(P.neon, 2.4, 7.5, 1.2);
  neonPink.position.set(0.3, 6.6, -3.1);
  const neonCyan = new THREE.PointLight(P.neon2, 1.6, 5, 1.2);
  neonCyan.position.set(3.3, 8.0, -3.2);
  group.add(neonPink, neonCyan);
  // ROBO flickers now and then: windows every few to a dozen seconds
  const flicks = [];
  for (let t = 3 + R() * 6; t < SONG; t += 5 + R() * 12) flicks.push([t, t + 0.35 + R() * 0.5]);

  // ------------------------------------------------------------ microphone (amber), sparkle rays blink in turn
  const MIC = { x: -5.85, y: 5.25, w: 1.35, h: 1.7 };
  const micTex = neonTex(400, 504, P.neonMic, (g) => {
    g.beginPath();
    g.roundRect(150, 40, 100, 170, 50); // capsule
    g.stroke();
    for (const y of [95, 130, 165]) {
      g.beginPath();
      g.moveTo(162, y);
      g.lineTo(238, y);
      g.stroke();
    }
    g.beginPath();
    g.arc(200, 175, 78, 0.05 * Math.PI, 0.95 * Math.PI); // holder
    g.moveTo(200, 253);
    g.lineTo(200, 420); // stand
    g.moveTo(130, 440);
    g.quadraticCurveTo(200, 412, 270, 440); // base
    g.stroke();
  });
  plane(micTex, MIC.w, MIC.h, MIC.x, MIC.y, 1.7);
  const rays = [];
  // rays from the capsule centre (same px per metre as the microphone, so the tube is as thick)
  const PXM = 400 / MIC.w;
  const RS = 1.4; // ray plane size [m]
  const capY = MIC.y + (0.5 - 125 / 504) * MIC.h;
  for (let i = 0; i < 3; i++) {
    const a = -0.3 - i * 0.5; // fan to the upper right
    const n = Math.round(RS * PXM);
    const tex = neonTex(n, n, P.neonMic, (g) => {
      g.beginPath();
      g.moveTo(n / 2 + Math.cos(a) * 0.34 * PXM, n / 2 + Math.sin(a) * 0.34 * PXM);
      g.lineTo(n / 2 + Math.cos(a) * 0.52 * PXM, n / 2 + Math.sin(a) * 0.52 * PXM);
      g.stroke();
    });
    const m = plane(tex, RS, RS, MIC.x, capY, 1.7);
    m.position.z = WZ + 0.004 + i * 0.001;
    rays.push(m);
  }
  decal(P.neonMic, 0.32, 3.2, 3.4, MIC.x, MIC.y);

  // ------------------------------------------------------------ laughing face (lime), right of "Stand-up"
  const FACE = { x: 5.75, y: 4.95, s: 1.45 };
  const faceTex = neonTex(420, 420, P.neonFace, (g) => {
    g.beginPath();
    g.arc(210, 210, 170, 0, Math.PI * 2);
    g.stroke();
    // squinting eyes ^ ^
    for (const x of [145, 275]) {
      g.beginPath();
      g.moveTo(x - 38, 175);
      g.lineTo(x, 140);
      g.lineTo(x + 38, 175);
      g.stroke();
    }
    // open D mouth
    g.beginPath();
    g.moveTo(108, 225);
    g.lineTo(312, 225);
    g.arc(210, 225, 102, 0, Math.PI);
    g.closePath();
    g.stroke();
  });
  // dimmer than the others and a tighter glow: in close-ups it sat right behind the robot's head (Roast 2)
  const faceSign = plane(faceTex, FACE.s, FACE.s, FACE.x, FACE.y, 1.3);
  faceSign.rotation.z = 0.12;
  decal(P.neonFace, 0.16, 2.6, 2.6, FACE.x, FACE.y);

  // ------------------------------------------------------------ LAUGH light box (upper left)
  const BOX = { x: -4.55, y: 8.55, w: 1.9, h: 0.62 };
  const boxTex = canvasTex(512, 168, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#e01b2f');
    gr.addColorStop(1, '#a8101f');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,220,220,.5)';
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#fff4ea';
    g.font = `112px ${FONT.komiks}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('LAUGH', w / 2, h / 2 + 6);
  });
  const housing = toon(0x16161c);
  mk(new THREE.BoxGeometry(BOX.w + 0.12, BOX.h + 0.12, 0.2), housing, group, [BOX.x, BOX.y, WZ + 0.1], 0.02);
  const boxFace = new THREE.Mesh(new THREE.PlaneGeometry(BOX.w, BOX.h), new THREE.MeshBasicMaterial({ map: boxTex, fog: false }));
  boxFace.position.set(BOX.x, BOX.y, WZ + 0.201);
  group.add(boxFace);
  const boxGlow = decal(0xff2a3a, 0.5, 4.2, 2.4, BOX.x, BOX.y);
  for (const sx of [-0.6, 0.6]) mk(new THREE.CylinderGeometry(0.015, 0.015, 12 - BOX.y - BOX.h / 2, 5), toon(0x2b2c33), group, [BOX.x + sx, (12 + BOX.y + BOX.h / 2) / 2, WZ + 0.1], 0); // hangers

  // ------------------------------------------------------------ cables and transformer boxes
  const cableMat = toon(0x0c0c10);
  const boxMat = toon(0x4a4c55);
  const cable = (pts) => {
    const m = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, WZ + 0.02))), 40, 0.014, 5), cableMat, group, null, 0);
    m.castShadow = false;
  };
  const transformer = (x, y) => {
    mk(new THREE.BoxGeometry(0.34, 0.24, 0.13), boxMat, group, [x, y, WZ + 0.065], 0.012);
    mk(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff4040 }), group, [x + 0.11, y + 0.06, WZ + 0.135], 0);
  };
  // microphone → box low on the wall → down behind the stage
  transformer(-6.35, 3.3);
  cable([
    [MIC.x, MIC.y - MIC.h / 2 + 0.12],
    [MIC.x - 0.05, 3.9],
    [-6.25, 3.42],
  ]);
  cable([
    [-6.45, 3.18],
    [-6.6, 2.2],
    [-6.62, 1.0],
  ]);
  // face → box → down
  transformer(6.55, 3.25);
  cable([
    [FACE.x + 0.2, FACE.y - FACE.s / 2 + 0.05],
    [6.3, 3.9],
    [6.48, 3.37],
  ]);
  cable([
    [6.62, 3.13],
    [6.75, 2.1],
    [6.8, 1.0],
  ]);
  // "Stand-up" and ROBO → up into the flies
  cable([
    [-3.1, 7.3],
    [-3.25, 8.6],
    [-3.2, 10.2],
    [-3.3, 12],
  ]);
  cable([
    [4.55, 8.35],
    [4.75, 9.4],
    [4.7, 12],
  ]);

  return {
    group,
    update(t) {
      const fl = flicks.some(([a, b]) => t >= a && t < b);
      const on = fl && hash(Math.floor(t * 30)) < 0.55 ? 0.12 : 1;
      roboSign.material.color.setScalar(1.4 * on);
      neonCyan.intensity = 1.6 * on;
      standSign.material.color.setScalar(1.78 + Math.sin(t * 47) * 0.03);
      // rays: one after another, then all three, then a pause (period 2.4 s)
      const ph = (t % 2.4) / 0.4;
      rays.forEach((r, i) => (r.visible = ph < 3 ? ph >= i : ph < 4));
      // LAUGH: dark when quiet, lit while laughing, blinks on a roar
      const pw = crowd.power(t);
      const lit = P.laughSign && pw > crowdLevels.smiech * 0.5;
      const roar = pw > (crowdLevels.smiech + crowdLevels.ryk) / 2;
      const k = !lit ? 0.16 : roar && Math.floor(t * 4) % 2 ? 0.55 : 1.55;
      boxFace.material.color.setScalar(k);
      boxGlow.visible = lit && k > 1;
    },
  };
}
