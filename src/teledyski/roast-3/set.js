// The talk-show set on the club stage (Roast 3, "Talk in Progress"): the host's desk on the right (seen from the
// house) angled towards the guest, the sofa on the left angled towards the desk, a round rug under both, a side table
// with a lamp and a plant by the sofa. Desk: walnut top, a front panel with the show logo (TALK IN PROGRESS and a
// progress bar), a mug, a pencil cup, a stack of cue cards and a retro desk mic. All built once; anchors for the
// host (behind the desk) and the guest (on the sofa) are exported as groups to put the characters in.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, FONT } from './wspolne.js';

export const SET = {
  desk: { x: 2.9, z: -0.35, ry: -0.38, w: 2.5, h: 1.1, d: 1.0 },
  sofa: { x: -1.35, z: 0.35, ry: 0.3, w: 2.7, seat: 0.5, d: 1.0 },
  host: { z: -0.98 }, // the robot's centre behind the desk (desk coordinates)
  guest: { x: 0.62 }, // the guest's place on the sofa (sofa coordinates, + = towards the desk)
  wood: 0x5a3220,
  panel: 0x1d2138,
  logo: 0x6fd3ff,
  velvet: 0x1f6b6a,
  rug: 0x6a1f2e,
};

export function createSet(THREE, kit, { parent, P = SET }) {
  const { mk, toon, canvasTex } = kit;
  const R = rng(41);
  const set = new THREE.Group();
  set.position.y = 1; // the boards
  parent.add(set);

  // ------------------------------------------------------------ rug
  const rugTex = canvasTex(1024, 1024, (g, w, h) => {
    const c = new THREE.Color(P.rug);
    const css = (k) => `#${c.clone().multiplyScalar(k).getHexString()}`;
    g.fillStyle = css(1);
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    const ring = (r, lw, col) => {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    };
    ring(490, 28, '#d6b46a');
    ring(452, 8, css(0.55));
    ring(420, 4, '#d6b46a');
    // a ring of fans (Art Deco) and dots
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * Math.PI * 2);
      g.fillStyle = i % 2 ? '#d6b46a' : css(0.6);
      g.beginPath();
      g.moveTo(0, -300);
      g.arc(0, -300, 70, -Math.PI * 0.75, -Math.PI * 0.25);
      g.closePath();
      g.fill();
      g.fillStyle = '#d6b46a';
      g.beginPath();
      g.arc(0, -395, 7, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    ring(220, 6, '#d6b46a');
    // wear: lighter speckles
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(255,230,200,${R() * 0.05})`;
      g.fillRect(R() * w - w / 2, R() * h - h / 2, 2, 2);
    }
  });
  const rug = mk(new THREE.CircleGeometry(1, 72), toon(0xffffff, rugTex), set, [0.75, 0.006, 0.05], 0);
  rug.rotation.x = -Math.PI / 2;
  rug.scale.set(4.1, 2.75, 1);
  rug.castShadow = false;

  // ------------------------------------------------------------ desk
  const D = P.desk;
  const desk = new THREE.Group();
  desk.position.set(D.x, 0, D.z);
  desk.rotation.y = D.ry;
  set.add(desk);
  const wood = toon(P.wood);
  const woodDark = toon(new THREE.Color(P.wood).multiplyScalar(0.62));
  const panel = toon(P.panel);
  const brass = toon(0xc9a24a);
  // top with a rounded front edge, the body (front + sides; open at the back for the host)
  mk(new RoundedBoxGeometry(D.w + 0.12, 0.07, D.d + 0.1, 3, 0.03), wood, desk, [0, D.h - 0.035, 0], 0.015);
  mk(new THREE.BoxGeometry(D.w, D.h - 0.07, 0.06), woodDark, desk, [0, (D.h - 0.07) / 2, D.d / 2 - 0.03], 0.015);
  for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.06, D.h - 0.07, D.d), woodDark, desk, [s * (D.w / 2 - 0.03), (D.h - 0.07) / 2, 0], 0.015);
  mk(new THREE.BoxGeometry(D.w + 0.06, 0.08, D.d + 0.04), toon(0x15131a), desk, [0, 0.04, 0], 0.01); // plinth
  // front panel with the show logo: TALK IN PROGRESS + a progress bar, lit from inside; the bar stands at 87 % until
  // the end of the show, then fills to 100 % (progress) and turns gold
  function drawLogo(g, w, h, pct) {
    const bg = new THREE.Color(P.panel);
    g.shadowBlur = 0;
    g.fillStyle = `#${bg.getHexString()}`;
    g.fillRect(0, 0, w, h);
    // deco frame
    g.strokeStyle = '#c9a24a';
    g.lineWidth = 8;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.lineWidth = 3;
    g.strokeRect(40, 40, w - 80, h - 80);
    const col = pct >= 100 ? '#ffd35a' : `#${new THREE.Color(P.logo).getHexString()}`;
    g.shadowColor = col;
    g.shadowBlur = 24;
    g.fillStyle = '#f4f1e8';
    g.textAlign = 'center';
    g.font = `118px ${FONT.komiks}`;
    g.fillText('TALK IN PROGRESS', w / 2, 178);
    // progress bar
    g.shadowBlur = 18;
    g.strokeStyle = col;
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(190, 230, w - 380, 56, 28);
    g.stroke();
    g.fillStyle = col;
    g.beginPath();
    g.roundRect(202, 242, (w - 404) * (pct / 100), 32, 16);
    g.fill();
    g.shadowBlur = 0;
    g.font = `bold 34px ${FONT.dymek}`;
    g.fillStyle = col;
    g.fillText(`${pct}%`, w / 2, 334);
  }
  let shownPct = 87;
  const logoTex = canvasTex(1024, 384, (g, w, h) => drawLogo(g, w, h, shownPct));
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(D.w * 0.82, D.w * 0.82 * (384 / 1024)), new THREE.MeshBasicMaterial({ map: logoTex, color: new THREE.Color(1.15, 1.15, 1.15) }));
  logo.position.set(0, D.h * 0.52, D.d / 2 + 0.002);
  desk.add(logo);
  // brass trim under the top and along the plinth
  mk(new THREE.BoxGeometry(D.w + 0.02, 0.025, 0.02), brass, desk, [0, D.h - 0.085, D.d / 2 + 0.005], 0);
  mk(new THREE.BoxGeometry(D.w + 0.08, 0.02, 0.02), brass, desk, [0, 0.085, D.d / 2 + 0.025], 0);

  // props on the desk (desk coordinates, y = top)
  const top = D.h;
  // mug
  const mug = new THREE.Group();
  mug.position.set(-0.85, top, 0.12);
  desk.add(mug);
  const mugTex = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#f2efe6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c0182b';
    g.font = `42px ${FONT.komiks}`;
    g.textAlign = 'center';
    g.fillText('#1 HOST', w * 0.3, 62);
  });
  mk(new THREE.CylinderGeometry(0.075, 0.068, 0.17, 20), toon(0xffffff, mugTex), mug, [0, 0.085, 0], 0.012).rotation.y = Math.PI * 0.35;
  mk(new THREE.TorusGeometry(0.045, 0.014, 8, 16), toon(0xf2efe6), mug, [0.08, 0.09, 0], 0.008).rotation.y = 0.6;
  mk(new THREE.CircleGeometry(0.066, 20), toon(0x2a160c), mug, [0, 0.16, 0], 0).rotation.x = -Math.PI / 2;
  // pencil cup
  const cup = new THREE.Group();
  cup.position.set(0.92, top, -0.15);
  desk.add(cup);
  mk(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 16, 1, true), toon(0x2b2f3a), cup, [0, 0.075, 0], 0.01).material.side = THREE.DoubleSide;
  for (let i = 0; i < 5; i++) {
    const p = mk(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), toon([0xf2b632, 0xf2b632, 0xc0182b, 0x2d7fd0, 0xf2b632][i]), cup, [(R() - 0.5) * 0.06, 0.16, (R() - 0.5) * 0.06], 0);
    p.rotation.set((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4);
  }
  // spare cue cards
  for (let i = 0; i < 4; i++) {
    const c = mk(new THREE.BoxGeometry(0.3, 0.006, 0.2), toon(i % 2 ? 0x9cc3e8 : 0xb4d2ef), desk, [0.55 + (R() - 0.5) * 0.03, top + 0.004 + i * 0.006, 0.2 + (R() - 0.5) * 0.03], 0);
    c.rotation.y = 0.2 + (R() - 0.5) * 0.15;
  }
  // retro desk mic: round base, short neck, a pill-shaped grille
  const mic = new THREE.Group();
  mic.position.set(-0.35, top, 0.26);
  mic.rotation.y = 0.5;
  desk.add(mic);
  const chrome = toon(0xc9ccd6);
  mk(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 20), chrome, mic, [0, 0.015, 0], 0.008);
  mk(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), chrome, mic, [0, 0.1, 0], 0.006);
  const capsule = mk(new THREE.CapsuleGeometry(0.045, 0.07, 6, 14), toon(0x8a8e9c), mic, [0, 0.22, 0], 0.008);
  capsule.rotation.x = -0.35;

  // the host's place: behind the desk
  const hostAnchor = new THREE.Group();
  hostAnchor.position.set(0, 0, P.host.z);
  desk.add(hostAnchor);

  // ------------------------------------------------------------ sofa
  const S = P.sofa;
  const sofa = new THREE.Group();
  sofa.position.set(S.x, 0, S.z);
  sofa.rotation.y = S.ry;
  set.add(sofa);
  const velvet = toon(P.velvet);
  const velvetDark = toon(new THREE.Color(P.velvet).multiplyScalar(0.7));
  const legMat = toon(0x2a1810);
  const armW = 0.26;
  const inner = S.w - 2 * armW;
  // base, legs
  mk(new RoundedBoxGeometry(S.w, 0.24, S.d, 3, 0.05), velvetDark, sofa, [0, 0.24, 0], 0.015);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) mk(new THREE.CylinderGeometry(0.035, 0.022, 0.12, 8), legMat, sofa, [sx * (S.w / 2 - 0.1), 0.06, sz * (S.d / 2 - 0.1)], 0.008);
  // seat cushions (two), back, back cushions, rolled arms
  const seatH = 0.16;
  for (const s of [-1, 1]) mk(new RoundedBoxGeometry(inner / 2 - 0.01, seatH, S.d - 0.26, 4, 0.06), velvet, sofa, [s * (inner / 4), S.seat - seatH / 2, 0.1], 0.015);
  mk(new RoundedBoxGeometry(S.w, 0.62, 0.24, 4, 0.08), velvetDark, sofa, [0, 0.36 + 0.31, -S.d / 2 + 0.12], 0.015);
  for (const s of [-1, 1]) {
    const c = mk(new RoundedBoxGeometry(inner / 2 - 0.03, 0.46, 0.18, 4, 0.08), velvet, sofa, [s * (inner / 4), S.seat + 0.26, -S.d / 2 + 0.3], 0.015);
    c.rotation.x = -0.14;
  }
  for (const s of [-1, 1]) {
    mk(new RoundedBoxGeometry(armW, 0.3, S.d, 4, 0.06), velvetDark, sofa, [s * (S.w / 2 - armW / 2), 0.36 + 0.15, 0], 0.015);
    const roll = mk(new THREE.CylinderGeometry(armW * 0.62, armW * 0.62, S.d, 20), velvet, sofa, [s * (S.w / 2 - armW / 2), 0.66, 0], 0.015);
    roll.rotation.x = Math.PI / 2;
  }
  // brass buttons on the back
  for (let i = 0; i < 6; i++) mk(new THREE.SphereGeometry(0.018, 8, 6), brass, sofa, [-S.w / 2 + 0.42 + i * ((S.w - 0.84) / 5), 0.86, -S.d / 2 + 0.245], 0);

  const guestAnchor = new THREE.Group();
  guestAnchor.position.set(P.guest.x, S.seat - 0.03, 0.05); // sitting a little into the cushion
  sofa.add(guestAnchor);

  // ------------------------------------------------------------ side table with a lamp and a plant (by the sofa's far end)
  const side = new THREE.Group();
  side.position.set(S.x - Math.cos(S.ry) * (S.w / 2 + 0.45), 0, S.z + Math.sin(S.ry) * (S.w / 2 + 0.45) - 0.15);
  set.add(side);
  mk(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 24), wood, side, [0, 0.62, 0], 0.012);
  mk(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 10), brass, side, [0, 0.31, 0], 0.008);
  mk(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 20), brass, side, [0, 0.015, 0], 0.008);
  // lamp: brass stem, pleated shade glowing warm
  mk(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), brass, side, [0.08, 0.85, -0.05], 0.006);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd79a).multiplyScalar(1.25), side: THREE.DoubleSide }));
  shade.position.set(0.08, 1.1, -0.05);
  side.add(shade);
  const lampLight = new THREE.PointLight(0xffc27a, 0.8, 2.2, 0);
  lampLight.position.set(0.08, 1.06, -0.05);
  side.add(lampLight);
  // a plant in a pot
  mk(new THREE.CylinderGeometry(0.09, 0.07, 0.15, 14), toon(0xb8562e), side, [-0.12, 0.715, 0.08], 0.01);
  const leaf = toon(0x2f7a3a);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const l = mk(new THREE.SphereGeometry(0.06, 10, 8), leaf, side, [-0.12 + Math.cos(a) * 0.06, 0.86 + R() * 0.08, 0.08 + Math.sin(a) * 0.06], 0.008);
    l.scale.set(0.6, 1.6, 0.35);
    l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  }

  // ------------------------------------------------------------ a low table in front of the sofa: a glass of water nobody can drink
  const table = new THREE.Group();
  table.position.set(S.x - 0.75, 0, S.z + 1.15);
  table.rotation.y = S.ry;
  set.add(table);
  mk(new RoundedBoxGeometry(0.9, 0.05, 0.5, 2, 0.02), wood, table, [0, 0.36, 0], 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), brass, table, [sx * 0.38, 0.17, sz * 0.19], 0.006);
  mk(new THREE.CylinderGeometry(0.04, 0.034, 0.12, 12), toon(0xbfe6ff), table, [0.18, 0.445, 0.02], 0.008);
  mk(new THREE.CylinderGeometry(0.036, 0.034, 0.07, 12), toon(0x7fc4ee), table, [0.18, 0.42, 0.02], 0);

  // where the characters go and where to aim lights / bubbles
  const world = (g, v) => g.getWorldPosition(v);
  return {
    set,
    desk,
    sofa,
    hostAnchor,
    guestAnchor,
    /** the bar on the desk front: k 0 → 87 %, 1 → 100 % (redrawn only when the number changes) */
    progress(k) {
      const pct = Math.round(87 + 13 * Math.min(1, Math.max(0, k)));
      if (pct === shownPct) return;
      shownPct = pct;
      const c = logoTex.image;
      drawLogo(c.getContext('2d'), c.width, c.height, pct);
      logoTex.needsUpdate = true;
    },
    /** stage coordinates (the club group) of the middle between host and guest */
    centre: new THREE.Vector3((D.x + S.x) / 2, 1, (D.z + S.z) / 2),
    world,
  };
}
