// Room of the Roast 2 club: the same brick club as Roast, richer. Back wall behind the stage (one big non-repeating
// brick texture: bevelled bricks, burnt and pale ones, chips, soot near the top, salt streaks low down), side walls
// with wall lamps and an exit door, back wall of the house with a raised bar (shelves of bottles, BAR neon), the stage
// (planks with staggered joints, scuffs and the ball tracks where the robot rolls, black apron, nosing, white edge
// tape, footlight sockets, side steps), wheat-pasted posters next to the stage and an electrical conduit.
// Built once; everything seeded, so snapshots and renders repeat exactly.
import { rng, FONT } from './wspolne.js';

export const ROOM = {
  wall: { w: 26, h: 12, z: -4 }, // back wall behind the stage
  side: 13, // side walls at x = ±side
  houseZ: 17.5, // back wall of the house
  stage: { w: 17, h: 1, front: 3.2, back: -4 },
  barY: 1.92, // raised standing area with the bar, level with the last row
};

const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

/** Bricks on a canvas. Tileable when wrap = true (bricks crossing an edge are drawn on both sides, same colour). */
export function paintBricks(g, w, h, cols, rows, R, { mortar = '#1a0d0a', base = [150, 60, 44], wrap = true } = {}) {
  const bw = w / cols;
  const bh = h / rows;
  const gap = Math.max(2, bh * 0.1);
  g.fillStyle = mortar;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 300; i++) {
    g.fillStyle = `rgba(255,235,220,${R() * 0.05})`;
    g.fillRect(R() * w, R() * h, 2, 2);
  }
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let c = wrap ? 0 : -1; c < cols; c++) {
      let s = 0.78 + R() * 0.34;
      let [cr, cg, cb] = base;
      const kind = R();
      if (kind < 0.07) s *= 0.55; // burnt
      else if (kind < 0.12) (cr *= 1.04), (cg *= 1.3), (cb *= 1.35); // pale
      else if (kind < 0.18) (cr *= 0.92), (cg *= 0.86), (cb *= 0.9); // purple-ish
      const fill = rgb(cr * s, cg * s, cb * s);
      const chip = R() < 0.12 ? [R() < 0.5 ? 0 : 1, R() < 0.5 ? 0 : 1, 0.12 + R() * 0.18] : null;
      const dots = Array.from({ length: 5 + ((R() * 6) | 0) }, () => [R(), R(), 1 + R() * 2.5, R() * 0.22]);
      const brick = (x0) => {
        const x = x0 + gap / 2;
        const y = r * bh + gap / 2;
        const bw2 = bw - gap;
        const bh2 = bh - gap;
        g.fillStyle = fill;
        g.fillRect(x, y, bw2, bh2);
        // bevel: light top edge, dark bottom and right edge
        g.fillStyle = 'rgba(255,240,225,.13)';
        g.fillRect(x, y, bw2, bh2 * 0.13);
        g.fillStyle = 'rgba(0,0,0,.24)';
        g.fillRect(x, y + bh2 * 0.82, bw2, bh2 * 0.18);
        g.fillStyle = 'rgba(0,0,0,.12)';
        g.fillRect(x + bw2 * 0.95, y, bw2 * 0.05, bh2);
        // the old Roast highlight stripe (keeps the look)
        g.fillStyle = 'rgba(255,255,255,.08)';
        g.fillRect(x + bw2 * 0.08, y + bh2 * 0.16, bw2 * 0.6, bh2 * 0.09);
        for (const [u, v, d, a] of dots) {
          g.fillStyle = `rgba(0,0,0,${a})`;
          g.fillRect(x + u * bw2, y + v * bh2, d, d);
        }
        if (chip) {
          const [cx, cy, k] = chip;
          const px = x + cx * bw2;
          const py = y + cy * bh2;
          const sx = cx ? -1 : 1;
          const sy = cy ? -1 : 1;
          g.fillStyle = mortar;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + sx * bw2 * k, py);
          g.lineTo(px + sx * bw2 * k * 0.4, py + sy * bh2 * k * 1.6);
          g.lineTo(px, py + sy * bh2 * k * 2.2);
          g.fill();
        }
      };
      const x0 = c * bw + off;
      brick(x0);
      if (wrap && x0 + bw > w) brick(x0 - w);
    }
  }
}

export function createRoom(THREE, kit, { parent }) {
  const { mk, toon, canvasTex } = kit;
  const R = rng(11);
  const room = new THREE.Group();
  parent.add(room);
  const W = ROOM.wall;

  // ------------------------------------------------------------ back wall behind the stage (one big texture)
  const wallTex = canvasTex(4096, 2048, (g, w, h) => {
    paintBricks(g, w, h, 24, 24, R, { wrap: false });
    // soot towards the ceiling, darker corners
    let gr = g.createLinearGradient(0, 0, 0, h * 0.45);
    gr.addColorStop(0, 'rgba(6,3,4,.62)');
    gr.addColorStop(1, 'rgba(6,3,4,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h * 0.45);
    for (const x of [0, w]) {
      gr = g.createRadialGradient(x, h * 0.5, 0, x, h * 0.5, w * 0.28);
      gr.addColorStop(0, 'rgba(6,3,4,.45)');
      gr.addColorStop(1, 'rgba(6,3,4,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
    // salt streaks low on the wall (just above the stage)
    const stageTop = h * (1 - ROOM.stage.h / W.h);
    for (let i = 0; i < 26; i++) {
      const x = R() * w;
      const len = 40 + R() * 160;
      gr = g.createLinearGradient(0, stageTop - len, 0, stageTop);
      gr.addColorStop(0, 'rgba(230,220,205,0)');
      gr.addColorStop(1, `rgba(230,220,205,${0.05 + R() * 0.08})`);
      g.fillStyle = gr;
      g.fillRect(x, stageTop - len, 10 + R() * 50, len);
    }
    // old wall anchors and a few rusty bolts
    for (let i = 0; i < 18; i++) {
      const x = R() * w;
      const y = h * 0.1 + R() * h * 0.6;
      g.fillStyle = 'rgba(20,12,10,.8)';
      g.beginPath();
      g.arc(x, y, 5 + R() * 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(120,60,30,.25)';
      g.fillRect(x - 2, y + 4, 4, 20 + R() * 40);
    }
  });
  const wall = mk(new THREE.PlaneGeometry(W.w, W.h), toon(0xffffff, wallTex), room, [0, W.h / 2, W.z], 0);
  wall.castShadow = false;

  // ------------------------------------------------------------ side walls and the back wall of the house
  const tile = canvasTex(1024, 512, (g, w, h) => paintBricks(g, w, h, 8, 8, R), [1, 1]);
  const sideLen = ROOM.houseZ - W.z;
  for (const s of [-1, 1]) {
    const t = tile.clone();
    t.repeat.set(sideLen / 8.8, W.h / 4);
    t.needsUpdate = true;
    const m = mk(new THREE.PlaneGeometry(sideLen, W.h), toon(0x8c8c8c, t), room, [s * ROOM.side, W.h / 2, (W.z + ROOM.houseZ) / 2], 0);
    m.rotation.y = -s * Math.PI / 2;
    m.castShadow = false;
  }
  {
    const t = tile.clone();
    t.repeat.set((2 * ROOM.side) / 8.8, W.h / 4);
    t.needsUpdate = true;
    const m = mk(new THREE.PlaneGeometry(2 * ROOM.side, W.h), toon(0x7a7a7a, t), room, [0, W.h / 2, ROOM.houseZ], 0);
    m.rotation.y = Math.PI;
    m.castShadow = false;
  }

  // ------------------------------------------------------------ stage: planks, apron, nosing, edge tape, steps
  const S = ROOM.stage;
  const depth = S.front - S.back;
  const planks = canvasTex(2048, 1024, (g, w, h) => {
    const rows = 16;
    const ph = h / rows;
    for (let i = 0; i < rows; i++) {
      // planks run along x; joints staggered per row
      let x = -R() * 600;
      while (x < w) {
        const len = 420 + R() * 700;
        const s = 0.78 + R() * 0.3;
        g.fillStyle = rgb(122 * s, 76 * s, 44 * s);
        g.fillRect(x, i * ph, len, ph);
        // grain
        for (let k = 0; k < 7; k++) {
          g.strokeStyle = `rgba(40,20,8,${0.08 + R() * 0.12})`;
          g.lineWidth = 1 + R() * 1.5;
          const y = i * ph + 4 + R() * (ph - 8);
          g.beginPath();
          g.moveTo(x, y);
          g.bezierCurveTo(x + len * 0.3, y + (R() - 0.5) * 8, x + len * 0.7, y + (R() - 0.5) * 8, x + len, y + (R() - 0.5) * 6);
          g.stroke();
        }
        if (R() < 0.3) {
          g.fillStyle = 'rgba(40,20,8,.35)';
          g.beginPath();
          g.ellipse(x + R() * len, i * ph + ph / 2, 7 + R() * 6, 4, 0, 0, Math.PI * 2);
          g.fill();
        }
        // joint and nails
        g.fillStyle = '#1b0f08';
        g.fillRect(x, i * ph, 4, ph);
        g.fillStyle = 'rgba(15,10,8,.7)';
        g.fillRect(x + 10, i * ph + 8, 4, 4);
        g.fillRect(x + 10, i * ph + ph - 12, 4, 4);
        x += len;
      }
      g.fillStyle = '#1b0f08';
      g.fillRect(0, i * ph, w, 4);
    }
    // wear: lighter scuffs in the middle and ball tracks where the robot rolls (z ≈ 0.4)
    const zy = (z) => ((z - S.back) / depth) * h;
    for (let i = 0; i < 260; i++) {
      const x = w * (0.25 + R() * 0.5);
      const y = zy(-1.5 + R() * 4);
      g.strokeStyle = `rgba(255,225,180,${0.03 + R() * 0.06})`;
      g.lineWidth = 1 + R() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 12);
      g.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const y = zy(0.4 + (R() - 0.5) * 0.5);
      g.strokeStyle = `rgba(20,10,6,${0.06 + R() * 0.06})`;
      g.lineWidth = 8 + R() * 10;
      g.beginPath();
      g.moveTo(w * 0.02, y + (R() - 0.5) * 20);
      g.bezierCurveTo(w * 0.3, y + (R() - 0.5) * 60, w * 0.6, y + (R() - 0.5) * 60, w * 0.72, y + (R() - 0.5) * 30);
      g.stroke();
    }
  });
  const dark = toon(0x2a1712);
  const apron = toon(0x16100e);
  const stage = mk(
    new THREE.BoxGeometry(S.w, S.h, depth),
    [dark, dark, toon(0xffffff, planks), dark, apron, dark],
    room,
    [0, S.h / 2, (S.front + S.back) / 2],
    0,
  );
  stage.castShadow = false;
  // wings: the platform goes on under the curtains to the side walls (the robot rolls on and off from there)
  const wingW = ROOM.side - S.w / 2;
  for (const sgn of [-1, 1]) {
    const wt = planks.clone();
    wt.repeat.set(wingW / S.w, 1);
    wt.offset.set(sgn < 0 ? 0 : 1 - wingW / S.w, 0);
    wt.needsUpdate = true;
    const wing = mk(
      new THREE.BoxGeometry(wingW, S.h, depth),
      [dark, dark, toon(0xb0a8a0, wt), dark, apron, dark],
      room,
      [sgn * (S.w / 2 + wingW / 2), S.h / 2, (S.front + S.back) / 2],
      0,
    );
    wing.castShadow = false;
  }
  // nosing along the front edge, white tape just behind it (in pieces, a few worn gaps)
  mk(new THREE.BoxGeometry(2 * ROOM.side, 0.07, 0.1), toon(0x241510), room, [0, S.h - 0.02, S.front + 0.03], 0.012);
  const tape = toon(0xe9e4d2);
  for (let x = -S.w / 2 + 0.1; x < S.w / 2 - 0.1; ) {
    const len = 0.6 + R() * 1.6;
    const l = Math.min(len, S.w / 2 - 0.1 - x);
    mk(new THREE.BoxGeometry(l, 0.004, 0.05), tape, room, [x + l / 2, S.h + 0.002, S.front - 0.1], 0).castShadow = false;
    x += l + (R() < 0.35 ? 0.05 + R() * 0.25 : 0.01);
  }
  // footlight sockets (bulbs themselves stay in klub.js)
  const socket = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 12), toon(0x15151a), 16);
  for (let i = 0; i < 16; i++) socket.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-7.5 + i, S.h + 0.012, S.front - 0.03));
  room.add(socket);
  // steps on the right, down to the house
  const stepMat = toon(0x24140e);
  for (let i = 0; i < 3; i++) {
    const hgt = S.h - (i + 1) * (S.h / 3);
    if (hgt <= 0) continue;
    mk(new THREE.BoxGeometry(1.1, hgt, 0.42), stepMat, room, [7.3, hgt / 2, S.front + 0.21 + i * 0.42], 0.015);
  }
  for (let i = 0; i < 2; i++) mk(new THREE.BoxGeometry(1.1, 0.03, 0.04), tape, room, [7.3, S.h - (i + 1) * (S.h / 3) + 0.003, S.front + 0.42 + i * 0.42 - 0.04], 0);

  // ------------------------------------------------------------ house floor
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#100b10';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '255,240,230' : '0,0,0'},${R() * 0.05})`;
      g.beginPath();
      g.arc(R() * w, R() * h, 2 + R() * 18, 0, Math.PI * 2);
      g.fill();
    }
  }, [6, 5]);
  mk(new THREE.PlaneGeometry(2 * ROOM.side, ROOM.houseZ - S.front + 1), toon(0xffffff, floorTex), room, [0, 0.001, (ROOM.houseZ + S.front - 1) / 2], 0).rotation.x = -Math.PI / 2;

  // ------------------------------------------------------------ wall lamps (side walls): brass cups, bulb, glow on the bricks
  const glowTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const glowMat = (c, k) =>
    new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(c).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const brass = toon(0xb8893a);
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(2.2) });
  const lampGlow = glowMat(0xffa850, 0.5);
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc27a).multiplyScalar(1.15) });
  for (const s of [-1, 1]) {
    for (const z of [0.5, 5, 9.5, 14]) {
      const lamp = new THREE.Group();
      lamp.position.set(s * (ROOM.side - 0.02), 4.4, z);
      lamp.rotation.y = -s * Math.PI / 2;
      room.add(lamp);
      mk(new THREE.BoxGeometry(0.16, 0.3, 0.04), brass, lamp, [0, 0, 0.02], 0.01);
      mk(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), brass, lamp, [0, 0, 0.12], 0).rotation.x = Math.PI / 2;
      mk(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), brass, lamp, [0, 0.0, 0.24], 0.008);
      mk(new THREE.CylinderGeometry(0.15, 0.06, 0.24, 16, 1, true), glass, lamp, [0, 0.14, 0.24], 0).material.side = THREE.DoubleSide;
      mk(new THREE.SphereGeometry(0.055, 10, 8), bulb, lamp, [0, 0.1, 0.24], 0);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), lampGlow);
      gl.position.set(0, 0.35, 0.03);
      lamp.add(gl);
    }
  }

  // ------------------------------------------------------------ exit doors on the side walls (the signs move onto them)
  const exitTex = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#0d7a3a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8ffe8';
    g.font = 'bold 58px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('EXIT', w / 2, h / 2 + 3);
  });
  const doorMat = toon(0x1e1a22);
  const frameMat = toon(0x0e0c10);
  const exitMat = new THREE.MeshBasicMaterial({ map: exitTex, color: new THREE.Color(1.4, 1.4, 1.4) });
  for (const s of [-1, 1]) {
    const d = new THREE.Group();
    d.position.set(s * (ROOM.side - 0.02), 0, 7.2);
    d.rotation.y = -s * Math.PI / 2;
    room.add(d);
    mk(new THREE.BoxGeometry(1.5, 2.5, 0.06), frameMat, d, [0, 1.25, 0.03], 0.012);
    mk(new THREE.BoxGeometry(1.3, 2.35, 0.05), doorMat, d, [0, 1.2, 0.07], 0);
    mk(new THREE.BoxGeometry(0.9, 0.06, 0.06), toon(0x8a8f99), d, [0, 1.1, 0.12], 0.008); // push bar
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.41), exitMat);
    sign.position.set(0, 2.85, 0.04);
    d.add(sign);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), glowMat(0x2aff7a, 0.22));
    gl.position.set(0, 2.85, 0.035);
    d.add(gl);
  }

  // ------------------------------------------------------------ bar at the back of the house (raised, level with the last row)
  const bar = new THREE.Group();
  bar.position.set(0, ROOM.barY, ROOM.houseZ);
  room.add(bar);
  mk(new THREE.BoxGeometry(2 * ROOM.side, ROOM.barY, ROOM.houseZ - 14.1), toon(0x120c14), room, [0, ROOM.barY / 2, (ROOM.houseZ + 14.1) / 2], 0);
  const wood = toon(0x3a2116);
  mk(new THREE.BoxGeometry(9, 1.05, 0.6), wood, bar, [3.5, 0.525, -1.6], 0.02);
  mk(new THREE.BoxGeometry(9.2, 0.06, 0.75), toon(0x2a160e), bar, [3.5, 1.08, -1.6], 0.012);
  // back bar: two shelves of bottles with a warm strip light under each
  const bottleCols = [0x2f6b3a, 0x7a3b1a, 0xc9a24a, 0x3a5a8a, 0x8a2a3a, 0xd8d0b0, 0x5a3a1a];
  const bottles = [];
  for (const y of [1.25, 1.85]) {
    mk(new THREE.BoxGeometry(8.4, 0.05, 0.3), wood, bar, [3.5, y, -0.18], 0.01);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb060).multiplyScalar(1.8) }));
    strip.position.set(3.5, y + 0.6, -0.1);
    bar.add(strip);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.9), glowMat(0xff9a40, 0.35));
    gl.position.set(3.5, y + 0.32, -0.02);
    gl.rotation.y = Math.PI;
    bar.add(gl);
    for (let x = -0.6; x < 7.6; x += 0.17 + R() * 0.1) bottles.push([x, y + 0.025, -0.2 + (R() - 0.5) * 0.08, 0.8 + R() * 0.45, bottleCols[(R() * bottleCols.length) | 0]]);
  }
  const bottleGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.26, 10).translate(0, 0.13, 0);
  const neckGeo = new THREE.CylinderGeometry(0.014, 0.03, 0.12, 8).translate(0, 0.32, 0);
  const bMesh = new THREE.InstancedMesh(bottleGeo, toon(0xffffff), bottles.length);
  const nMesh = new THREE.InstancedMesh(neckGeo, toon(0xffffff), bottles.length);
  const m4 = new THREE.Matrix4();
  const c = new THREE.Color();
  bottles.forEach(([x, y, z, sc, col], i) => {
    m4.makeScale(1, sc, 1).setPosition(x, y, z);
    bMesh.setMatrixAt(i, m4);
    nMesh.setMatrixAt(i, m4);
    bMesh.setColorAt(i, c.set(col));
    nMesh.setColorAt(i, c.set(col).multiplyScalar(0.8));
  });
  bar.add(bMesh, nMesh);
  // BAR neon above the shelves
  const barTex = canvasTex(512, 200, (g, w, h) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `140px ${FONT.komiks}`;
    g.shadowColor = '#ffb030';
    g.shadowBlur = 30;
    g.strokeStyle = '#ffb030';
    g.lineWidth = 10;
    g.strokeText('BAR', w / 2, h / 2 + 6);
    g.shadowBlur = 8;
    g.fillStyle = '#fff0c8';
    g.fillText('BAR', w / 2, h / 2 + 6);
  });
  const barSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.86),
    new THREE.MeshBasicMaterial({ map: barTex, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.05, 1.05, 1.05) }),
  );
  barSign.position.set(3.5, ROOM.barY + 2.75, ROOM.houseZ - 0.03);
  barSign.rotation.y = Math.PI;
  room.add(barSign);

  // ------------------------------------------------------------ posters next to the stage (wheat-pasted, layered, torn)
  const poster = (draw, w, h, x, y, rot, layer) => {
    const tex = canvasTex(256, Math.round((256 * h) / w), (g, cw, ch) => {
      g.fillStyle = '#e9dfc6';
      g.fillRect(0, 0, cw, ch);
      draw(g, cw, ch);
      // age: yellowing, a crease, torn corner
      g.fillStyle = 'rgba(120,90,40,.16)';
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(0,0,0,.18)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, ch * 0.52);
      g.lineTo(cw, ch * 0.48);
      g.stroke();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.moveTo(cw, ch);
      g.lineTo(cw - 50, ch);
      g.lineTo(cw - 18, ch - 34);
      g.lineTo(cw, ch - 60);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    });
    const m = mk(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, gradientMap: kit.grad, transparent: true, alphaTest: 0.5 }), room, [x, y, W.z + 0.015 + layer * 0.008], 0);
    m.rotation.z = rot;
    m.castShadow = false;
    return m;
  };
  const center = (g, txt, y, size, col, font = FONT.komiks) => {
    g.fillStyle = col;
    g.font = `${size}px ${font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, 128, y);
  };
  // left: OPEN MIC with a big microphone; under it an older, half-covered one
  poster((g, w, h) => {
    g.fillStyle = '#b3162b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9dfc6';
    g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#2a1c14';
    g.fillRect(14, h - 70, w - 28, 56);
    center(g, 'THURSDAYS', h - 42, 34, '#e9dfc6');
  }, 1.2, 1.7, -10.7, 4.15, 0.05, 0);
  poster((g, w, h) => {
    g.fillStyle = '#1f2a44';
    g.fillRect(0, 0, w, h);
    center(g, 'OPEN', 70, 82, '#ffd23f');
    center(g, 'MIC', 150, 82, '#ffd23f');
    g.fillStyle = '#e9dfc6';
    g.beginPath();
    g.roundRect(104, 190, 48, 80, 24);
    g.fill();
    g.fillRect(124, 270, 8, 70);
    g.fillRect(96, 336, 64, 10);
    center(g, 'NO HECKLING', h - 26, 26, '#e9dfc6');
  }, 1.1, 1.65, -11.2, 5.05, -0.06, 1);
  // right: an older COMEDY NIGHT and ROBO · LIVE with a robot head
  poster((g, w, h) => {
    g.fillStyle = '#2b2f3a';
    g.fillRect(0, 0, w, h);
    center(g, 'COMEDY', 60, 60, '#f2b632');
    center(g, 'NIGHT', 120, 60, '#f2b632');
  }, 1.0, 1.4, 10.6, 3.45, -0.08, 0);
  poster((g, w, h) => {
    g.fillStyle = '#f2b632';
    g.fillRect(0, 0, w, h);
    center(g, 'ROBO', 64, 86, '#1d2330');
    g.fillStyle = '#e8e4da';
    g.beginPath();
    g.roundRect(58, 120, 140, 100, 22);
    g.fill();
    g.fillStyle = '#1d2330';
    g.beginPath();
    g.roundRect(72, 134, 112, 72, 10);
    g.fill();
    g.fillStyle = '#5ff2ff';
    g.fillRect(98, 156, 16, 16);
    g.fillRect(142, 156, 16, 16);
    g.fillRect(106, 186, 44, 6);
    center(g, 'LIVE · TONIGHT', 268, 30, '#1d2330');
    center(g, 'HUMANS WELCOME', 312, 22, '#1d2330', FONT.dymek);
  }, 1.15, 1.6, 11.25, 4.75, 0.04, 1);

  // ------------------------------------------------------------ conduit up the wall corners, junction boxes
  const steel = toon(0x3b3d44);
  for (const s of [-1, 1]) {
    mk(new THREE.CylinderGeometry(0.035, 0.035, W.h, 8), steel, room, [s * 12.4, W.h / 2, W.z + 0.06], 0.01);
    mk(new THREE.BoxGeometry(0.32, 0.4, 0.12), steel, room, [s * 12.4, 2.2, W.z + 0.08], 0.012);
    for (let y = 0.8; y < W.h; y += 1.6) mk(new THREE.BoxGeometry(0.1, 0.04, 0.1), steel, room, [s * 12.4, y, W.z + 0.05], 0);
  }

  return { room, glowMat, glowTex };
}
