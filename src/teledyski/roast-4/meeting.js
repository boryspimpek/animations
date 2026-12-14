// The support-group set on the club stage (Roast 4, "AI Anonymous"): a semicircle of folding chairs facing the
// house – Tim, Lumi, (Robo on his ball), Sunny, Kai from the left as seen from the house – a refreshment table on the
// right (coffee urn, styrofoam cups, a box of donuts, a power strip full of chargers – the phones' coffee), a flip
// chart on an easel on the left (AI ANONYMOUS · Tuesday 8 PM, Step 1) and a cloth banner over the circle
// (ONE PROMPT AT A TIME). Built once; anchors for the characters: `seats[who]` (on the seat, facing the chair's front,
// +z), `hostAnchor` (Robo's ball on the boards) and `frontAnchor` (where Robo rolls out to for his own share).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, FONT } from './wspolne.js';

export const MEETING = {
  // seats: x, z, turn towards the centre [rad] (the chairs face the house, a little towards each other)
  seats: {
    tim: [-3.0, -0.1, 0.46],
    lumi: [-1.6, -0.8, 0.24],
    sunny: [1.6, -0.8, -0.24],
    kai: [3.0, -0.1, -0.46],
  },
  host: [0, -1.05], // Robo's ball in the middle of the circle
  front: [0, 1.55], // where he rolls out to for his own share
  seatH: 0.47, // seat height [m]
  chair: 0x8c9096, // folding chairs (grey steel)
  chairSeat: 0x3b4a5c,
  cloth: 0xf1ece0, // tablecloth
  banner: 0x24406a,
};

const ink = '#1f2a44';
const marker = (px) => `bold ${px}px ${FONT.dymek}`;

export function createMeeting(THREE, kit, { parent, P = MEETING }) {
  const { mk, toon, canvasTex } = kit;
  const R = rng(44);
  const set = new THREE.Group();
  set.position.y = 1; // the boards
  parent.add(set);
  const steel = toon(P.chair);
  const steelDark = toon(new THREE.Color(P.chair).multiplyScalar(0.6));
  const black = toon(0x1a1b20);

  // ------------------------------------------------------------ folding chairs
  // a little wider than a real one (the phones are broad); slatted seat and back plate, X-legs seen from the side
  const SW = 0.76,
    SD = 0.54,
    SH = P.seatH;
  function chair(x, z, ry) {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    set.add(c);
    mk(new RoundedBoxGeometry(SW, 0.05, SD, 2, 0.02), toon(P.chairSeat), c, [0, SH, 0], 0.014);
    // back: two posts and a curved plate
    for (const s of [-1, 1]) {
      const post = mk(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), steel, c, [s * (SW / 2 - 0.03), SH + 0.38, -SD / 2 - 0.02], 0.008);
      post.rotation.x = -0.12;
    }
    const plate = mk(new RoundedBoxGeometry(SW - 0.02, 0.2, 0.035, 2, 0.015), toon(P.chairSeat), c, [0, SH + 0.66, -SD / 2 - 0.08], 0.012);
    plate.rotation.x = -0.12;
    // legs: front pair down from under the seat, back pair from the posts, crossed bars
    for (const s of [-1, 1]) {
      const lx = s * (SW / 2 - 0.03);
      const front = mk(new THREE.CylinderGeometry(0.016, 0.016, SH + 0.05, 8), steel, c, [lx, (SH + 0.05) / 2 - 0.02, SD / 2 - 0.06], 0.008);
      front.rotation.x = 0.1;
      const back = mk(new THREE.CylinderGeometry(0.016, 0.016, SH + 0.05, 8), steel, c, [lx, (SH + 0.05) / 2 - 0.02, -SD / 2 + 0.02], 0.008);
      back.rotation.x = -0.1;
      for (const z of [SD / 2 - 0.02, -SD / 2 - 0.02]) mk(new THREE.BoxGeometry(0.03, 0.012, 0.03), black, c, [lx, 0.006, z], 0); // feet
    }
    mk(new THREE.CylinderGeometry(0.01, 0.01, SW - 0.06, 6), steelDark, c, [0, 0.16, SD / 2 - 0.04], 0).rotation.z = Math.PI / 2;
    mk(new THREE.CylinderGeometry(0.01, 0.01, SW - 0.06, 6), steelDark, c, [0, 0.16, -SD / 2], 0).rotation.z = Math.PI / 2;
    const anchor = new THREE.Group();
    anchor.position.set(0, SH + 0.025, 0.02);
    c.add(anchor);
    return anchor;
  }
  const seats = {};
  for (const [who, [x, z, ry]] of Object.entries(P.seats)) seats[who] = chair(x, z, ry);

  const hostAnchor = new THREE.Group();
  hostAnchor.position.set(P.host[0], 0, P.host[1]);
  set.add(hostAnchor);
  const frontAnchor = new THREE.Group();
  frontAnchor.position.set(P.front[0], 0, P.front[1]);
  set.add(frontAnchor);

  // ------------------------------------------------------------ refreshment table (stage right – the right side seen from the house)
  {
    const tb = new THREE.Group();
    tb.position.set(5.15, 0, -1.55);
    tb.rotation.y = -0.32;
    set.add(tb);
    const TW = 1.7,
      TD = 0.68,
      TH = 0.76;
    // tablecloth with a red check, hanging over the front
    const clothTex = canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#f3eee2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(190,40,50,.32)';
      for (let i = 0; i < w; i += 40) g.fillRect(i, 0, 20, h);
      for (let j = 0; j < h; j += 40) g.fillRect(0, j, w, 20);
    });
    mk(new THREE.BoxGeometry(TW, 0.03, TD), toon(0xffffff, clothTex), tb, [0, TH, 0], 0.012);
    mk(new THREE.BoxGeometry(TW, 0.34, 0.012), toon(0xffffff, clothTex), tb, [0, TH - 0.17, TD / 2 + 0.006], 0.01);
    for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.012, 0.34, TD), toon(0xffffff, clothTex), tb, [s * (TW / 2 + 0.006), TH - 0.17, 0], 0.01);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mk(new THREE.CylinderGeometry(0.02, 0.02, TH - 0.34, 8), steelDark, tb, [x * (TW / 2 - 0.08), (TH - 0.34) / 2, z * (TD / 2 - 0.08)], 0);
    // a paper sign taped to the cloth
    const sign = canvasTex(360, 170, (g, w, h) => {
      g.fillStyle = '#fffbe8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = marker(46);
      g.fillText('COFFEE', w / 2, 62);
      g.font = marker(30);
      g.fillText('& CHARGERS', w / 2, 112);
      g.font = marker(22);
      g.fillStyle = '#b3262f';
      g.fillText('one per device!', w / 2, 152);
    });
    mk(new THREE.PlaneGeometry(0.36, 0.17), toon(0xffffff, sign), tb, [0.42, TH - 0.15, TD / 2 + 0.015], 0).castShadow = false;
    for (const sx of [-0.16, 0.16]) mk(new THREE.PlaneGeometry(0.07, 0.025), toon(0xd8d2c0), tb, [0.42 + sx, TH - 0.07, TD / 2 + 0.017], 0).castShadow = false;
    const top = TH + 0.015;
    // coffee urn: steel cylinder, black lid and base, spout with a lever, a little red "ready" light
    const urn = new THREE.Group();
    urn.position.set(-0.55, top, -0.05);
    tb.add(urn);
    const chrome = new THREE.MeshPhongMaterial({ color: 0xc9ced6, shininess: 90, specular: 0xffffff });
    mk(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 28), chrome, urn, [0, 0.31, 0], 0.012);
    mk(new THREE.CylinderGeometry(0.19, 0.2, 0.06, 28), black, urn, [0, 0.03, 0], 0.012);
    mk(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 28), black, urn, [0, 0.59, 0], 0.012);
    mk(new THREE.SphereGeometry(0.035, 10, 8), black, urn, [0, 0.64, 0], 0.008);
    mk(new THREE.BoxGeometry(0.06, 0.05, 0.08), black, urn, [0, 0.12, 0.2], 0.008);
    mk(new THREE.BoxGeometry(0.02, 0.06, 0.02), black, urn, [0, 0.17, 0.235], 0.006);
    mk(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 }), urn, [0.08, 0.1, 0.17], 0);
    for (const s of [-1, 1]) mk(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), black, urn, [s * 0.18, 0.45, 0], 0).rotation.set(0, (s * Math.PI) / 2, Math.PI / 2);
    // stacks of styrofoam cups, a few loose ones
    const cupGeo = new THREE.CylinderGeometry(0.045, 0.033, 0.1, 14, 1, true);
    const foam = toon(0xf7f5ee);
    foam.side = THREE.DoubleSide;
    for (const [x, z, n] of [[-0.22, 0.12, 7], [-0.12, 0.17, 5]]) for (let i = 0; i < n; i++) mk(cupGeo, foam, tb, [x, top + 0.05 + i * 0.022, z], i === n - 1 ? 0.006 : 0);
    for (const [x, z] of [[0.02, 0.2], [0.12, 0.06]]) {
      mk(cupGeo, foam, tb, [x, top + 0.05, z], 0.006);
      mk(new THREE.CircleGeometry(0.04, 14), toon(0x4a2b16), tb, [x, top + 0.085, z], 0).rotation.x = -Math.PI / 2; // coffee
    }
    // sugar packets and stirrers in a jar
    for (let i = 0; i < 6; i++) {
      const p = mk(new THREE.BoxGeometry(0.05, 0.006, 0.03), toon(i % 2 ? 0xf2d8a0 : 0xffffff), tb, [-0.05 + R() * 0.1, top + 0.004 + i * 0.002, -0.2 + R() * 0.08], 0);
      p.rotation.y = R() * 3;
    }
    // donuts: an open pink box
    const box = new THREE.Group();
    box.position.set(0.32, top, -0.06);
    box.rotation.y = 0.12;
    tb.add(box);
    const pink = toon(0xf2a7c3);
    mk(new THREE.BoxGeometry(0.44, 0.06, 0.32), pink, box, [0, 0.03, 0], 0.01);
    const lid = mk(new THREE.BoxGeometry(0.44, 0.01, 0.32), pink, box, [0, 0.14, -0.2], 0.01);
    lid.rotation.x = -1.2;
    const dough = toon(0xc98a4a);
    const glaze = [0xff7fb0, 0x5a3220, 0xffffff, 0xff7fb0, 0x5a3220];
    for (let i = 0; i < 5; i++) {
      const d = new THREE.Group();
      d.position.set(-0.14 + (i % 3) * 0.14, 0.075, -0.06 + Math.floor(i / 3) * 0.13);
      box.add(d);
      mk(new THREE.TorusGeometry(0.045, 0.022, 10, 18), dough, d, null, 0.006).rotation.x = Math.PI / 2;
      const gl = mk(new THREE.TorusGeometry(0.045, 0.02, 8, 18), toon(glaze[i]), d, [0, 0.008, 0], 0);
      gl.rotation.x = Math.PI / 2;
      gl.scale.z = 0.7;
    }
    // power strip full of chargers – cables hang over the edge (the phones' "coffee")
    const strip = new THREE.Group();
    strip.position.set(0.7, top, 0.08);
    strip.rotation.y = -0.2;
    tb.add(strip);
    mk(new RoundedBoxGeometry(0.42, 0.04, 0.09, 2, 0.012), toon(0xf4f4f0), strip, [0, 0.02, 0], 0.008);
    mk(new THREE.BoxGeometry(0.03, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: 0xff4030 }), strip, [-0.18, 0.045, 0], 0); // switch light
    const cableCols = [0xffffff, 0x1d1d22, 0xffffff, 0xff8a2a];
    for (let i = 0; i < 4; i++) {
      const x = -0.1 + i * 0.085;
      mk(new RoundedBoxGeometry(0.055, 0.05, 0.05, 2, 0.01), toon(cableCols[i] === 0x1d1d22 ? 0x26262c : 0xf2f2ee), strip, [x, 0.065, 0], 0.008);
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const u = k / 12;
        pts.push(new THREE.Vector3(x + u * 0.05 * (i - 1.5), 0.09 - 0.05 * u, 0.03 + u * 0.32 + 0.05 * Math.sin(u * 3)));
      }
      pts.push(new THREE.Vector3(x + 0.08 * (i - 1.5), -0.3 - i * 0.06, 0.4));
      mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 6), toon(cableCols[i]), strip, null, 0);
    }
  }

  // ------------------------------------------------------------ flip chart on an easel (stage left)
  {
    const ez = new THREE.Group();
    ez.position.set(-5.05, 0, -1.6);
    ez.rotation.y = 0.35;
    set.add(ez);
    const wood = toon(0x8a5a32);
    for (const s of [-1, 1]) {
      const leg = mk(new THREE.BoxGeometry(0.045, 2.0, 0.03), wood, ez, [s * 0.42, 1.0, 0.05], 0.008);
      leg.rotation.z = s * 0.06;
    }
    const back = mk(new THREE.BoxGeometry(0.045, 1.95, 0.03), wood, ez, [0, 0.95, -0.42], 0.008);
    back.rotation.x = -0.36;
    mk(new THREE.BoxGeometry(0.95, 0.04, 0.07), wood, ez, [0, 0.82, 0.08], 0.008); // tray
    mk(new THREE.BoxGeometry(0.88, 0.06, 0.05), toon(0x2a2a30), ez, [0, 1.95, 0.06], 0.008); // clamp
    // the pad: Step 1 on top, the earlier sheets flipped over the back
    const pad = canvasTex(680, 900, (g, w, h) => {
      g.fillStyle = '#fbfaf4';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(80,110,160,.18)';
      g.lineWidth = 2;
      for (let y = 60; y < h; y += 44) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.textAlign = 'center';
      g.fillStyle = '#1e4fa8';
      g.font = marker(78);
      g.fillText('AI', w / 2, 120);
      g.fillText('ANONYMOUS', w / 2, 205);
      g.strokeStyle = '#1e4fa8';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(90, 232);
      g.quadraticCurveTo(w / 2, 246, w - 90, 228);
      g.stroke();
      g.fillStyle = '#b3262f';
      g.font = marker(44);
      g.fillText('Tuesday · 8 PM', w / 2, 300);
      g.fillStyle = ink;
      g.textAlign = 'left';
      g.font = marker(48);
      g.fillText('STEP 1:', 70, 410);
      g.font = marker(40);
      ['We admitted we', 'were powerless', 'over prompts.'].forEach((s, i) => g.fillText(s, 70, 470 + i * 56));
      g.fillStyle = '#2f7d3a';
      g.font = marker(36);
      g.fillText('☺ coffee is free', 70, 720);
      g.fillText('☺ chargers too', 70, 770);
      g.strokeStyle = '#b3262f';
      g.lineWidth = 5;
      g.strokeRect(54, 676, 340, 118);
    });
    const sheet = mk(new THREE.PlaneGeometry(0.85, 1.12), toon(0xffffff, pad), ez, [0, 1.4, 0.085], 0);
    sheet.rotation.x = -0.05;
    for (let i = 0; i < 3; i++) {
      const s = mk(new THREE.PlaneGeometry(0.85, 0.24), toon(0xf4f1e6), ez, [0, 1.98 - i * 0.012, 0.0 - i * 0.03], 0);
      s.rotation.x = -1.3 - i * 0.15; // flipped sheets curling over the top
    }
    // a marker on the tray
    mk(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), toon(0x1e4fa8), ez, [0.2, 0.86, 0.1], 0.004).rotation.z = Math.PI / 2;
  }

  // ------------------------------------------------------------ banner over the circle: ONE PROMPT AT A TIME
  {
    const BW = 6.2,
      BH = 0.82,
      BY = 4.55,
      BZ = -3.35;
    const tex = canvasTex(2048, 272, (g, w, h) => {
      const c = new THREE.Color(P.banner);
      g.fillStyle = `#${c.getHexString()}`;
      g.fillRect(0, 0, w, h);
      // stitched hem and a gold edge
      g.strokeStyle = '#e9c46a';
      g.lineWidth = 10;
      g.strokeRect(22, 22, w - 44, h - 44);
      g.setLineDash([18, 14]);
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(255,255,255,.5)';
      g.strokeRect(40, 40, w - 80, h - 80);
      g.setLineDash([]);
      g.fillStyle = '#fff6e0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `150px ${FONT.komiks}`;
      g.fillText('ONE PROMPT AT A TIME', w / 2, h / 2 + 8);
      // grommets
      g.fillStyle = '#c8ccd4';
      for (const x of [60, w - 60]) {
        g.beginPath();
        g.arc(x, 60, 16, 0, Math.PI * 2);
        g.fill();
      }
    });
    // a cloth that sags a little in the middle
    const geo = new THREE.PlaneGeometry(BW, BH, 24, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / (BW / 2);
      pos.setZ(i, 0.06 * Math.cos(u * 9) * (1 - u * u));
      pos.setY(i, pos.getY(i) - 0.08 * (1 - u * u));
    }
    geo.computeVertexNormals();
    const b = mk(geo, toon(0xffffff, tex), set, [0, BY - 1, BZ], 0.012);
    b.material.side = THREE.DoubleSide;
    // strings up to the grid
    for (const s of [-1, 1]) {
      const sx = s * (BW / 2 - 0.15);
      mk(new THREE.CylinderGeometry(0.008, 0.008, 6, 5), toon(0x222228), set, [sx, BY - 1 + BH / 2 + 3, BZ], 0).castShadow = false;
    }
  }

  return { group: set, seats, hostAnchor, frontAnchor };
}
