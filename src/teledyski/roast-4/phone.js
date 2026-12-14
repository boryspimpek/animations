// The four smartphones of the support group (Roast 4): real-looking phones (rounded body, metal or plastic frame, front
// glass with the screen, earpiece slit and front camera, side buttons, a port and speaker holes at the bottom, a camera
// bump with lenses and a flash on the back) with rubber-hose arms in white gloves and legs in white shoes, sitting on
// the folding chairs. Each one a little different – model, colour, a small LED that blinks its own way – and with its
// prop:
//   Tim   – an old model: grey aluminium, thick bezels, a Home button, a headphone jack; no prop; one foot taps once
//           a second (like a clock); slumped and flat,
//   Lumi  – sleek, violet; dark sunglasses pushed up on top, lowered at "Hi, I'm Lumi" (she stays incognito),
//   Sunny – a yellow glitter case with sun stickers and a popsocket on the back, sparkles twinkle on the case; bouncy,
//   Kai   – a black rugged case with corner bumpers, cracked glass, a cap pulled low, arms crossed, a knee bouncing;
//           battery 2 %, at the end 1 % – and the screen dies, he slumps.
// A "HELLO my name is" sticker on each screen. The screens themselves – screens.js. Everything from t.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeHose } from './hose.js';
import { createScreen } from './screens.js';
import { voice, LINES } from './muzyka.js';
import { FONT, hash, clamp, smooth01 } from './wspolne.js';

/** shape and colours of each phone (sizes in metres: the robot is ~2.9 m tall) */
export const PHONE = {
  tim: {
    name: 'Tim', w: 0.62, h: 1.28, d: 0.115, r: 0.07, lip: 0.016, side: 0.05, top: 0.17, bottom: 0.19, corner: 0.01,
    body: 0x9097a0, back: 0xa2a8b0, glass: 0x15161a, hole: false, battery: 100, dim: 0.32, bright: 1.15,
    ui: '#5f6b7d', bubble: '#e3e6ea', ink: '#1d2330', led: 0x39ff6a, soles: 0x6b4a2e, glowCol: 0xc8d4ff,
    app: [[0, '#1f2329'], [1, '#0d0f12']],
  },
  lumi: {
    name: 'Lumi', w: 0.66, h: 1.4, d: 0.078, r: 0.09, lip: 0.012, side: 0.014, top: 0.016, bottom: 0.016, corner: 0.09,
    body: 0xb9addf, back: 0x6c4cc6, glass: 0x0c0b12, hole: true, battery: 47, dim: 0.3, bright: 1.2,
    ui: '#7b5cff', bubble: '#e9e0ff', ink: '#2a1d55', led: 0xb070ff, soles: 0x7b5cff, glowCol: 0xb79bff,
    app: [[0, '#1a1240'], [1, '#0b0820']],
  },
  sunny: {
    name: 'Sunny', w: 0.7, h: 1.42, d: 0.105, r: 0.1, lip: 0.04, side: 0.012, top: 0.014, bottom: 0.014, corner: 0.075,
    body: 0xffcc2e, back: 0xffcc2e, glass: 0x0c0c10, hole: true, battery: 100, dim: 0.34, bright: 1.2,
    ui: '#ff9f0a', bubble: '#fff1a6', ink: '#5a3a00', led: 0xffd23f, soles: 0xff9f0a, glowCol: 0xffd98a,
    app: [[0, '#fff6d6'], [1, '#ffd98a']],
  },
  kai: {
    name: 'Kai', w: 0.68, h: 1.38, d: 0.125, r: 0.075, lip: 0.045, side: 0.012, top: 0.014, bottom: 0.014, corner: 0.06,
    body: 0x24272d, back: 0x2c3036, glass: 0x09090b, hole: true, battery: 2, dim: 0.26, bright: 1.15,
    ui: '#1fb38a', bubble: '#3a3f47', ink: '#f2f5f8', led: 0xff2a1a, soles: 0x1d1f24, glowCol: 0x9fe8d2,
    app: [[0, '#0f2420'], [1, '#050c0b']],
  },
};

export const PHONES_P = {
  limbs: 0x26282f, // arms and legs (rubber hoses)
  gloves: 0xf6f4ef,
  shoes: 0xf4f2ee,
  screenLight: 0.55, // light the screens throw on what's in front of them
};

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const window01 = (t, a, b, e = 0.3) => Math.min(ease((t - a) / e), ease((b - t) / e));
const FLOOR = 0.495; // seat top → boards

export function createPhones(THREE, kit, { seats, talk, focusPos, P = PHONES_P }) {
  const { mk, toon, canvasTex } = kit;
  const phones = {};
  const limbMat = toon(P.limbs);
  const gloveMat = toon(P.gloves);
  const shoeMat = toon(P.shoes);
  const blackGloss = new THREE.MeshPhongMaterial({ color: 0x0a0a0e, shininess: 120, specular: 0x8899bb });
  const lensGlass = new THREE.MeshPhongMaterial({ color: 0x141a2e, shininess: 160, specular: 0xaabbff });
  const metalDark = toon(0x2a2c33);
  const holeMat = toon(0x060608);
  const V = new THREE.Vector3();
  const Q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, -1, 0);

  // a lens: dark barrel, a metal ring, glossy glass, a tiny highlight
  function lens(parent, x, y, z, r) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    const barrel = mk(new THREE.CylinderGeometry(r, r, 0.016, 24), metalDark, g, null, 0.004);
    barrel.rotation.x = Math.PI / 2;
    const ring = mk(new THREE.TorusGeometry(r * 0.92, r * 0.12, 8, 24), toon(0x8d939c), g, [0, 0, -0.008], 0);
    ring.castShadow = false;
    const glass = mk(new THREE.CircleGeometry(r * 0.72, 24), lensGlass, g, [0, 0, -0.0085], 0);
    glass.rotation.y = Math.PI;
    const hl = mk(new THREE.CircleGeometry(r * 0.16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), g, [r * 0.25, r * 0.25, -0.009], 0);
    hl.rotation.y = Math.PI;
    hl.castShadow = false;
    return g;
  }

  function buildPhone(who) {
    const C = PHONE[who];
    const { w, h, d } = C;
    const root = new THREE.Group();
    seats[who].add(root);
    // pivot at the bottom back edge: the phone sits on the seat and leans back against the chair
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -0.05);
    root.add(pivot);
    const body = new THREE.Group();
    body.position.set(0, h / 2, 0);
    pivot.add(body);

    // ---------------------------------------------------------------- shell, back, glass, screen
    let shellMat = toon(C.body);
    if (who === 'sunny') {
      // glitter case
      const glitter = canvasTex(256, 512, (g, cw, ch) => {
        g.fillStyle = '#ffcc2e';
        g.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 2200; i++) {
          const k = hash(i * 7 + 1);
          g.fillStyle = k > 0.7 ? '#fff6c8' : k > 0.35 ? '#ffb300' : '#ffe680';
          g.fillRect(hash(i * 3 + 2) * cw, hash(i * 5 + 3) * ch, 2, 2);
        }
      });
      shellMat = toon(0xffffff, glitter);
    }
    mk(new RoundedBoxGeometry(w, h, d, 4, C.r), shellMat, body, null, 0.012);
    // back plate
    const backTex =
      who === 'sunny'
        ? canvasTex(256, 512, (g, cw, ch) => {
            g.fillStyle = '#ffcc2e';
            g.fillRect(0, 0, cw, ch);
            for (let i = 0; i < 2600; i++) {
              const k = hash(i * 11 + 4);
              g.fillStyle = k > 0.7 ? '#fff6c8' : k > 0.35 ? '#ffb300' : '#ffe680';
              g.fillRect(hash(i * 13 + 6) * cw, hash(i * 17 + 8) * ch, 2, 2);
            }
            // sun stickers with faces
            const sun = (x, y, r, rot) => {
              g.save();
              g.translate(x, y);
              g.rotate(rot);
              g.fillStyle = '#fff';
              g.beginPath();
              g.arc(0, 0, r * 1.55, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = '#ff8a00';
              for (let k = 0; k < 10; k++) {
                g.save();
                g.rotate((k / 10) * Math.PI * 2);
                g.beginPath();
                g.moveTo(-r * 0.22, -r * 1.05);
                g.lineTo(0, -r * 1.45);
                g.lineTo(r * 0.22, -r * 1.05);
                g.fill();
                g.restore();
              }
              g.fillStyle = '#ffb300';
              g.beginPath();
              g.arc(0, 0, r, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = '#6a3500';
              g.beginPath();
              g.arc(-r * 0.35, -r * 0.15, r * 0.1, 0, Math.PI * 2);
              g.arc(r * 0.35, -r * 0.15, r * 0.1, 0, Math.PI * 2);
              g.fill();
              g.lineWidth = r * 0.1;
              g.strokeStyle = '#6a3500';
              g.beginPath();
              g.arc(0, r * 0.05, r * 0.45, 0.2 * Math.PI, 0.8 * Math.PI);
              g.stroke();
              g.restore();
            };
            sun(70, 330, 34, 0.2);
            sun(190, 420, 26, -0.3);
            sun(160, 250, 20, 0.5);
          })
        : who === 'kai'
          ? canvasTex(256, 512, (g, cw, ch) => {
              g.fillStyle = '#2c3036';
              g.fillRect(0, 0, cw, ch);
              // grip ribs
              g.fillStyle = '#1e2126';
              for (let y = 150; y < ch - 40; y += 22) g.fillRect(30, y, cw - 60, 9);
              g.fillStyle = '#1fb38a';
              g.fillRect(cw / 2 - 30, ch - 34, 60, 6);
            })
          : null;
    const backMat = backTex ? toon(0xffffff, backTex) : who === 'lumi' ? new THREE.MeshPhongMaterial({ color: C.back, shininess: 70, specular: 0x9a88ff }) : toon(C.back);
    const back = mk(new RoundedBoxGeometry(w - 0.018, h - 0.018, 0.012, 3, C.r * 0.85), backMat, body, [0, 0, -d / 2 + 0.002], 0);
    back.rotation.y = Math.PI; // texture faces backwards
    if (who === 'tim') {
      // antenna lines on the aluminium back
      for (const y of [h / 2 - 0.12, -h / 2 + 0.12]) mk(new THREE.BoxGeometry(w - 0.02, 0.012, 0.004), toon(0x6d727a), body, [0, y, -d / 2 - 0.006], 0);
    }
    const gw = w - 2 * C.lip,
      gh = h - 2 * C.lip;
    mk(new RoundedBoxGeometry(gw, gh, 0.01, 3, Math.max(0.01, C.r - C.lip)), new THREE.MeshPhongMaterial({ color: C.glass, shininess: 110, specular: 0x556070 }), body, [0, 0, d / 2 - 0.002], 0);
    const sw = gw - 2 * C.side,
      shh = gh - C.top - C.bottom;
    const screen = createScreen(THREE, who, {
      width: sw,
      height: shh,
      cfg: { ...C, corner: C.corner },
      talk,
      voice,
    });
    screen.mesh.position.set(0, (C.bottom - C.top) / 2, d / 2 + 0.0035);
    body.add(screen.mesh);

    // ---------------------------------------------------------------- front details
    if (who === 'tim') {
      // earpiece, front camera, the Home button
      mk(new RoundedBoxGeometry(0.12, 0.018, 0.006, 2, 0.008), holeMat, body, [0, h / 2 - C.lip - C.top / 2, d / 2 + 0.004], 0);
      mk(new THREE.CircleGeometry(0.014, 14), holeMat, body, [-0.12, h / 2 - C.lip - C.top / 2, d / 2 + 0.0036], 0);
      const hb = -h / 2 + C.lip + C.bottom / 2;
      const ring = mk(new THREE.TorusGeometry(0.052, 0.006, 8, 28), toon(0x8c919a), body, [0, hb, d / 2 + 0.004], 0);
      ring.castShadow = false;
      mk(new THREE.CircleGeometry(0.048, 28), toon(0x0c0c10), body, [0, hb, d / 2 + 0.0036], 0);
      mk(new RoundedBoxGeometry(0.03, 0.03, 0.004, 1, 0.006), toon(0x3a3d44), body, [0, hb, d / 2 + 0.0045], 0); // the square on the button
    } else {
      mk(new RoundedBoxGeometry(0.11, 0.006, 0.003, 1, 0.003), holeMat, body, [0, h / 2 - C.lip - 0.007, d / 2 + 0.0045], 0);
    }

    // ---------------------------------------------------------------- side buttons, bottom and top
    const btn = toon(new THREE.Color(C.body).multiplyScalar(0.82));
    for (const [y, len] of [
      [h * 0.24, 0.09],
      [h * 0.14, 0.09],
    ])
      mk(new RoundedBoxGeometry(0.014, len, 0.03, 1, 0.006), btn, body, [-w / 2 - 0.004, y, 0], 0.004);
    if (who === 'tim') mk(new RoundedBoxGeometry(0.014, 0.035, 0.02, 1, 0.005), toon(0xe0622a), body, [-w / 2 - 0.004, h * 0.33, 0], 0.004); // mute switch
    mk(new RoundedBoxGeometry(0.014, 0.12, 0.03, 1, 0.006), btn, body, [w / 2 + 0.004, h * 0.2, 0], 0.004);
    // bottom: port and speaker holes
    mk(new RoundedBoxGeometry(0.075, 0.01, 0.026, 1, 0.005), holeMat, body, [0, -h / 2 + 0.0035, 0], 0);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const hole = mk(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 8), holeMat, body, [s * (0.075 + i * 0.02), -h / 2 + 0.001, 0], 0);
        hole.castShadow = false;
      }
    if (who === 'tim') mk(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 12), holeMat, body, [-0.2, h / 2 - 0.001, 0], 0); // headphone jack

    // ---------------------------------------------------------------- back: camera bump, lenses, flash
    const bz = -d / 2 - 0.004;
    if (who === 'tim') {
      lens(body, -w / 2 + 0.09, h / 2 - 0.1, bz - 0.006, 0.03);
      mk(new THREE.CircleGeometry(0.014, 12), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), body, [-w / 2 + 0.16, h / 2 - 0.1, bz - 0.0005], 0).rotation.y = Math.PI;
    } else {
      const bwid = who === 'kai' ? 0.17 : 0.24,
        bhei = who === 'kai' ? 0.3 : 0.24;
      const bx = -w / 2 + C.lip + 0.03 + bwid / 2,
        by = h / 2 - C.lip - 0.03 - bhei / 2;
      const bumpMat = who === 'lumi' ? new THREE.MeshPhongMaterial({ color: 0x5a3cae, shininess: 80, specular: 0x9a88ff }) : toon(who === 'kai' ? 0x15171b : 0xe8b21f);
      mk(new RoundedBoxGeometry(bwid, bhei, 0.022, 3, 0.04), bumpMat, body, [bx, by, bz - 0.006], 0.006);
      const lz = bz - 0.018;
      if (who === 'kai') {
        lens(body, bx, by + 0.07, lz, 0.045);
        lens(body, bx, by - 0.06, lz, 0.045);
      } else {
        lens(body, bx - 0.05, by + 0.05, lz, 0.04);
        lens(body, bx - 0.05, by - 0.055, lz, 0.04);
        lens(body, bx + 0.055, by, lz, 0.04);
      }
      const flash = mk(new THREE.CircleGeometry(0.016, 14), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), body, [bx + (who === 'kai' ? 0.05 : 0.055), by + (who === 'kai' ? 0 : 0.075), lz + 0.0015], 0);
      flash.rotation.y = Math.PI;
      mk(new THREE.CircleGeometry(0.006, 8), holeMat, body, [bx + 0.055, by - 0.075, lz + 0.0015], 0).rotation.y = Math.PI; // mic
    }

    // ---------------------------------------------------------------- the LED (each its own colour and rhythm)
    const ledMat = new THREE.MeshBasicMaterial({ color: C.led });
    const ledPos = who === 'tim' ? [0.12, h / 2 - C.lip - C.top / 2] : who === 'lumi' ? [0.1, h / 2 - C.lip - 0.007] : who === 'sunny' ? [-0.12, h / 2 - C.lip - 0.008] : [0.16, h / 2 - C.lip - 0.008];
    const led = mk(new THREE.SphereGeometry(who === 'tim' ? 0.011 : 0.0075, 10, 8), ledMat, body, [ledPos[0], ledPos[1], d / 2 + 0.006], 0);
    led.castShadow = false;
    const ledCol = new THREE.Color(C.led);

    // ---------------------------------------------------------------- props
    let glasses = null;
    if (who === 'lumi') {
      // sunglasses on a hinge at the top front edge: pushed up on top → lowered over the top of the screen
      glasses = new THREE.Group();
      glasses.position.set(0, h / 2 - 0.01, d / 2 + 0.01);
      glasses.scale.setScalar(0.8);
      body.add(glasses);
      const lensTex = canvasTex(128, 80, (g, cw, ch) => {
        const gr = g.createLinearGradient(0, 0, cw, ch);
        gr.addColorStop(0, '#2a1d4a');
        gr.addColorStop(0.45, '#0d0a18');
        gr.addColorStop(0.6, '#3d2a6a');
        gr.addColorStop(1, '#0d0a18');
        g.fillStyle = gr;
        g.fillRect(0, 0, cw, ch);
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.beginPath();
        g.ellipse(cw * 0.3, ch * 0.3, cw * 0.12, ch * 0.08, -0.4, 0, Math.PI * 2);
        g.fill();
      });
      const lensM = new THREE.MeshPhongMaterial({ map: lensTex, shininess: 150, specular: 0xffffff });
      const frameM = toon(0x121217);
      for (const s of [-1, 1]) {
        const shape = new THREE.Shape();
        shape.moveTo(-0.13, 0.06);
        shape.lineTo(0.13, 0.06);
        shape.quadraticCurveTo(0.13, -0.09, 0.0, -0.095);
        shape.quadraticCurveTo(-0.13, -0.09, -0.13, 0.06);
        const geo = new THREE.ShapeGeometry(shape, 12);
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (geo.attributes.position.getX(i) + 0.13) / 0.26, (geo.attributes.position.getY(i) + 0.095) / 0.155);
        const ln = mk(geo, lensM, glasses, [s * 0.15, -0.135, 0.03], 0);
        ln.castShadow = true;
        const rim = mk(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 12 }), frameM, glasses, [s * 0.15, -0.135, 0.018], 0.008);
        rim.scale.set(1.08, 1.1, 1);
        // temple: back along the side of the phone
        const tmp = mk(new THREE.BoxGeometry(0.012, 0.016, 0.16), frameM, glasses, [s * 0.285, -0.09, -0.06], 0.004);
        tmp.rotation.x = 0.1;
      }
      mk(new THREE.BoxGeometry(0.06, 0.016, 0.012), frameM, glasses, [0, -0.095, 0.026], 0.004); // bridge
    }
    const sparkles = [];
    if (who === 'sunny') {
      // popsocket on the back
      mk(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), toon(0xffe680), body, [0.06, -0.05, -d / 2 - 0.02], 0.006).rotation.x = Math.PI / 2;
      const top = mk(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 28), toon(0xff8a00), body, [0.06, -0.05, -d / 2 - 0.04], 0.006);
      top.rotation.x = Math.PI / 2;
      // sparkles twinkling on the case
      const starTex = canvasTex(64, 64, (g) => {
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(0.15, 'rgba(255,250,210,.9)');
        gr.addColorStop(1, 'rgba(255,240,180,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(32, 0);
        g.lineTo(36, 28);
        g.lineTo(64, 32);
        g.lineTo(36, 36);
        g.lineTo(32, 64);
        g.lineTo(28, 36);
        g.lineTo(0, 32);
        g.lineTo(28, 28);
        g.fill();
      });
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ map: starTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        const side = i % 4;
        const u = hash(i * 7 + 3) - 0.5;
        sp.position.set(side === 0 ? -w / 2 + 0.02 : side === 1 ? w / 2 - 0.02 : u * w * 0.9, side === 2 ? h / 2 - 0.02 : side === 3 ? -h / 2 + 0.02 : u * h * 0.9, d / 2 + 0.012);
        body.add(sp);
        sparkles.push(sp);
      }
    }
    let cap = null;
    if (who === 'kai') {
      // rugged case: corner bumpers, screws
      const bump = toon(0x1a1c21);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        mk(new RoundedBoxGeometry(0.13, 0.13, d + 0.024, 3, 0.04), bump, body, [sx * (w / 2 - 0.05), sy * (h / 2 - 0.05), 0], 0.01);
        mk(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 8), toon(0x1fb38a), body, [sx * (w / 2 - 0.07), sy * (h / 2 - 0.07), -d / 2 - 0.013], 0).rotation.x = Math.PI / 2;
      }
      // the cap, pulled low over the top of the screen: a six-panel crown with seams, an embroidered "404" (not found –
      // he's hiding), a curved brim with a green underside
      cap = new THREE.Group();
      cap.position.set(0, h / 2 - 0.06, 0.0);
      cap.rotation.x = 0.26;
      body.add(cap);
      const capMat = toon(0x34587a);
      const crown = mk(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), capMat, cap, [0, 0, 0], 0.012);
      crown.scale.set(0.36, 0.23, 0.25);
      const seamM = new THREE.LineBasicMaterial({ color: 0x1b2f44 });
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const el = (k / 12) * (Math.PI / 2);
          pts.push(new THREE.Vector3(Math.cos(el) * Math.sin(a0) * 0.362, Math.sin(el) * 0.232, Math.cos(el) * Math.cos(a0) * 0.252));
        }
        cap.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), seamM));
      }
      const logo = canvasTex(256, 128, (g, cw, ch) => {
        g.clearRect(0, 0, cw, ch);
        g.font = `900 ${ch * 0.78}px ${FONT.chat}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = ch * 0.08;
        g.strokeStyle = '#0e1a26';
        g.strokeText('404', cw / 2, ch * 0.54);
        g.fillStyle = '#e9f6f1';
        g.fillText('404', cw / 2, ch * 0.54);
      });
      const patch = mk(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false }), cap, [0, 0.1, 0.236], 0);
      patch.rotation.x = -0.58;
      const brimShape = new THREE.Shape();
      brimShape.absellipse(0, 0, 0.32, 0.3, Math.PI, Math.PI * 2, false);
      const brimGeo = new THREE.ExtrudeGeometry(brimShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 20 });
      brimGeo.rotateX(-Math.PI / 2);
      // a gentle curve across the brim (sides lower than the middle)
      const bp = brimGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - 0.5 * bp.getX(i) * bp.getX(i));
      brimGeo.computeVertexNormals();
      const brim = mk(brimGeo, capMat, cap, [0, 0.004, 0.09], 0.009);
      brim.rotation.x = 0.3;
      const under = mk(brimGeo, toon(0x1fb38a), cap, [0, -0.006, 0.09], 0);
      under.rotation.x = 0.3;
      under.scale.set(0.96, 1, 0.96);
      mk(new THREE.SphereGeometry(0.028, 12, 8), capMat, cap, [0, 0.228, 0], 0.005); // button
      mk(new THREE.BoxGeometry(0.2, 0.03, 0.01), toon(0x1fb38a), cap, [0, 0.06, -0.24], 0); // the strap at the back
    }

    // ---------------------------------------------------------------- name tag sticker on the screen
    const tag = canvasTex(300, 200, (g, cw, ch) => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(0, 0, cw, ch, 18);
      g.fill();
      g.fillStyle = '#d62b2b';
      g.beginPath();
      g.roundRect(0, 0, cw, 84, [18, 18, 0, 0]);
      g.fill();
      g.fillRect(0, ch - 18, cw, 18);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.font = `900 40px ${FONT.chat}`;
      g.fillText('HELLO', cw / 2, 42);
      g.font = `700 20px ${FONT.chat}`;
      g.fillText('my name is', cw / 2, 70);
      g.fillStyle = '#1d3f9e';
      g.font = `bold 62px ${FONT.dymek}`;
      g.fillText(C.name, cw / 2, 152);
    });
    const tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), toon(0xffffff, tag));
    tagMesh.position.set(who === 'tim' ? -0.12 : 0.14, -h / 2 + C.lip + C.bottom + 0.11, d / 2 + 0.0065);
    tagMesh.rotation.z = (hash(who.length * 13) - 0.5) * 0.25;
    tagMesh.receiveShadow = true;
    body.add(tagMesh);

    // ---------------------------------------------------------------- light from the screen
    const glow = new THREE.PointLight(C.glowCol, 0, 1.8, 1.2);
    glow.position.set(0, 0.05, d / 2 + 0.35);
    body.add(glow);

    // ---------------------------------------------------------------- arms and legs
    const arms = [-1, 1].map((side) => {
      const hose = makeHose(THREE, 16, 8);
      const mesh = mk(hose.geo, limbMat, root, null, 0.01);
      mesh.frustumCulled = false;
      const hand = new THREE.Group();
      root.add(hand);
      const palm = mk(new THREE.SphereGeometry(1, 16, 12), gloveMat, hand, [0, -0.045, 0], 0.008);
      palm.scale.set(0.06, 0.065, 0.045);
      const thumb = mk(new THREE.SphereGeometry(0.022, 10, 8), gloveMat, hand, [side * -0.045, -0.03, 0.02], 0.006);
      thumb.scale.set(1, 1.4, 1);
      mk(new THREE.TorusGeometry(0.035, 0.013, 8, 16), gloveMat, hand, [0, -0.002, 0], 0.006).rotation.x = Math.PI / 2;
      return { side, hose, hand };
    });
    const legs = [-1, 1].map((side) => {
      const hose = makeHose(THREE, 16, 8);
      const mesh = mk(hose.geo, limbMat, root, null, 0.012);
      mesh.frustumCulled = false;
      const shoe = new THREE.Group();
      root.add(shoe);
      const toe = mk(new THREE.SphereGeometry(1, 18, 12), shoeMat, shoe, [0, 0.0, 0.06], 0.01);
      toe.scale.set(0.085, 0.064, 0.13);
      const sole = mk(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(C.soles), shoe, [0, -0.014, 0.06], 0.008);
      sole.scale.set(0.09, 0.04, 0.135);
      mk(new THREE.TorusGeometry(0.045, 0.015, 8, 16), shoeMat, shoe, [0, 0.03, -0.01], 0.006).rotation.x = Math.PI / 2;
      return { side, hose, shoe };
    });

    // a point above the phone for its speech bubble
    const head = new THREE.Object3D();
    head.position.set(0, h / 2 + (who === 'kai' ? 0.3 : 0.12), 0);
    body.add(head);

    return { who, C, root, pivot, body, screen, led, ledMat, ledCol, glasses, sparkles, cap, glow, arms, legs, head };
  }

  for (const who of Object.keys(PHONE)) phones[who] = buildPhone(who);

  // ---------------------------------------------------------------- motion
  const lines = Object.fromEntries(Object.keys(PHONE).map((w) => [w, LINES.filter((l) => l.speaker === w)]));
  const hiLine = Object.fromEntries(Object.keys(PHONE).map((w) => [w, lines[w].find((l) => /^hi,?\s+i.?m/i.test(l.text))]));
  const speaking = (who, t) => lines[who].some((l) => t >= l.start - 0.15 && t <= l.end + 0.2);
  const talkK = (who, t) => {
    let k = 0;
    for (const l of lines[who]) k = Math.max(k, window01(t, l.start - 0.3, l.end + 0.35, 0.3));
    return k;
  };
  const sunnyRight = lines.sunny.filter((l) => l.screenOnly);
  const lumiExist = lines.lumi.find((l) => /exist/i.test(l.text));
  const sunnyIdea = lines.sunny.find((l) => /great idea/i.test(l.text));
  const sunnyProud = sunnyIdea?.words.find((w) => /^proud/i.test(w.word));
  const timQuote = lines.tim.find((l) => /timer/i.test(l.text));
  const kaiReq = lines.kai.find((l) => /requests/i.test(l.text));
  const kaiNo = lines.kai.find((l) => l.no !== undefined);
  const chorusLines = LINES.filter((l) => l.speaker === 'all');

  const hip = new THREE.Vector3(),
    knee = new THREE.Vector3(),
    foot = new THREE.Vector3(),
    sh = new THREE.Vector3(),
    el = new THREE.Vector3(),
    wr = new THREE.Vector3(),
    tmp = new THREE.Vector3(),
    fp = new THREE.Vector3();
  const mBody = new THREE.Matrix4();

  /** hand targets (root frame) for side s: returns [x, y, z] */
  function handTarget(ph, s, t, st) {
    const { who, C } = ph;
    const rest = [s * 0.21, 0.1, 0.3];
    let tgt = rest;
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const tk = talkK(who, t);
    // talking: the hand on the outer side gestures
    const outer = who === 'tim' || who === 'lumi' ? -1 : 1;
    if (s === outer && who !== 'tim') {
      const g = [s * (0.36 + 0.05 * Math.sin(t * 2.3 + s)), 0.55 + 0.12 * Math.sin(t * 3.1), 0.32 + 0.05 * Math.sin(t * 1.7)];
      tgt = mix(tgt, g, tk);
    }
    // "Hi, I'm …": a small wave
    const hi = hiLine[who];
    if (hi) {
      const k = window01(t, hi.start - 0.35, hi.start + 1.0, 0.3);
      if (s === outer) tgt = mix(tgt, [s * (0.38 + 0.05 * Math.sin(t * 12)), 1.22, 0.18], k);
    }
    // the chorus: a small wave for "Hi, …" (not the addressee), hands up for "…No? What?"
    for (const l of chorusLines) {
      if (l.to === who) continue;
      const k = window01(t, l.start - 0.25, l.end + 0.4, 0.25);
      if (k <= 0) continue;
      if (/^hi/i.test(l.text)) {
        if (s === outer) tgt = mix(tgt, [s * (0.34 + 0.04 * Math.sin(t * 11)), 0.95, 0.22], k);
      } else tgt = mix(tgt, [s * 0.44, 1.05, 0.16], k);
    }
    if (who === 'lumi') {
      // lowers the glasses with a hand; facepalm when the restaurant isn't there
      if (s === 1) tgt = mix(tgt, [0.18, C.h - 0.02, 0.14], window01(t, talk.M.glasses - 0.45, talk.M.glasses + 0.55, 0.25));
      if (lumiExist && s === -1) tgt = mix(tgt, [-0.06, 1.05, 0.12], window01(t, lumiExist.start + 0.9, lumiExist.end + 1.4, 0.35));
    }
    if (who === 'sunny') {
      // V-cheer on "You're absolutely right!", claps on "What a great idea!", hands to the heart at "proud"
      for (const l of sunnyRight) {
        const k = window01(t, l.start - 0.2, l.end + 0.5, 0.2);
        if (k > 0) tgt = mix(tgt, [s * (0.5 + 0.04 * Math.sin(t * 18)), 1.5, 0.1], k);
      }
      if (sunnyIdea) {
        const q = sunnyIdea.words.find((w) => /what/i.test(w.word));
        if (q) {
          const k = window01(t, q.start - 0.15, q.start + 1.1, 0.15);
          const clap = Math.abs(Math.sin((t - q.start) * 14));
          tgt = mix(tgt, [s * (0.03 + 0.13 * clap), 0.2, 0.4], k);
        }
        if (sunnyProud) tgt = mix(tgt, [s * 0.05, 0.3, 0.22], window01(t, sunnyProud.start - 0.25, sunnyProud.end + 1.6, 0.3));
      }
    }
    if (who === 'tim' && timQuote && s === 1) {
      // lifts a hand, limply, for the timer
      const q = timQuote.words.find((w) => /set/i.test(w.word));
      if (q) tgt = mix(tgt, [0.3, 0.75, 0.3], window01(t, q.start - 0.3, timQuote.end + 0.3, 0.35));
    }
    if (who === 'kai') {
      // arms crossed, low – unless he talks (one hand counts the requests); crossed again at "no."
      let cross = 1 - tk;
      if (kaiNo) cross = Math.max(cross, ease((t - kaiNo.no) / 0.35));
      const crossed = [s * -0.15, 0.3 + (s > 0 ? 0.03 : 0), C.d / 2 + 0.12 + (s > 0 ? 0.03 : 0)];
      tgt = mix(tgt, crossed, cross);
      if (kaiReq && s === 1) {
        const q = kaiReq.words.filter((w) => w.screen);
        let k = 0;
        for (const w of q) k = Math.max(k, window01(t, w.start - 0.1, w.end + 0.1, 0.08));
        tgt = mix(tgt, [0.42, 0.75 + 0.1 * k, 0.3], 0.4 * k);
      }
    }
    return tgt;
  }

  function update(t) {
    const st = talk.at(t);
    const fw = focusPos(st.focus ?? 'host', fp);
    for (const ph of Object.values(phones)) {
      const { who, C, root, pivot, body } = ph;
      const tk = talkK(who, t);
      const v = clamp(voice(who, t) * 1.3, 0, 1);
      // ---- body: lean back on the chair, sit up and bob while talking; each one's own manner
      let recline = -0.11,
        sway = Math.sin(t * 0.7 + who.length) * 0.015,
        hop = 0,
        turn = 0;
      if (who === 'tim') (recline = -0.06), (sway += 0.05); // slumped to one side
      if (who === 'kai') recline = -0.01 + 0.03 * Math.sin(t * 0.4); // hunched forward
      if (who === 'sunny') hop = Math.abs(Math.sin(t * 4.2)) * 0.012 * (0.4 + st.power);
      recline += tk * (0.07 + 0.025 * Math.sin(t * 9) * v);
      hop += tk * v * 0.012 * Math.abs(Math.sin(t * 11));
      // the group gasps at Kai's "no": everyone else jolts back
      for (const l of chorusLines) if (l.to !== who && !/^hi/i.test(l.text)) recline -= 0.12 * window01(t, l.start - 0.25, l.end + 0.5, 0.15);
      if (who === 'kai' && kaiNo) recline += 0.06 * window01(t, kaiNo.no - 0.1, kaiNo.end + 2.5, 0.3); // sits up, defiant
      // Kai dies at the end: slumps forward
      if (who === 'kai') recline += 0.32 * st.dead;
      // turn a little towards whoever the room looks at
      tmp.copy(fw);
      root.worldToLocal(tmp);
      turn = clamp(Math.atan2(tmp.x, tmp.z), -0.6, 0.6) * 0.25 * (1 - st.dead * (who === 'kai' ? 1 : 0));
      pivot.rotation.set(recline, turn, sway);
      pivot.position.y = hop;

      // ---- props
      if (ph.glasses) {
        const k = st.glasses;
        ph.glasses.rotation.x = -1.95 * (1 - k);
      }
      for (let i = 0; i < ph.sparkles.length; i++) {
        const sp = ph.sparkles[i];
        const tw = Math.max(0, Math.sin(t * (2.5 + hash(i) * 2) + i * 1.7));
        sp.scale.setScalar(0.2 + 0.9 * Math.pow(tw, 6));
        sp.rotation.z = t * 0.8 + i;
      }
      // ---- LED rhythm
      let on = 0;
      if (who === 'tim') on = (t % 2) < 0.15 ? 1 : 0;
      else if (who === 'lumi') on = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6), 2);
      else if (who === 'sunny') {
        const p = t % 1.4;
        on = p < 0.09 || (p > 0.18 && p < 0.27) ? 1 : 0.1;
      } else on = (t % 0.6 < 0.25 ? 1 : 0.05) * (1 - st.dead);
      ph.ledMat.color.copy(ph.ledCol).multiplyScalar(0.15 + 2.3 * on);

      // ---- screen and the light it throws
      ph.screen.update(t);
      ph.glow.intensity = P.screenLight * ph.screen.glow;

      // ---- limbs (root frame)
      pivot.updateMatrix();
      body.updateMatrix();
      mBody.multiplyMatrices(pivot.matrix, body.matrix);
      for (const L of ph.legs) {
        const s = L.side;
        hip.set(s * 0.13, -C.h / 2 + 0.04, C.d / 2 - 0.01).applyMatrix4(mBody);
        let fx = s * 0.17,
          fy = -FLOOR + 0.035,
          fz = 0.55;
        let kneeUp = 0,
          toe = 0;
        if (who === 'tim' && s > 0) {
          // taps once a second, like a clock
          const u = t % 1;
          const tap = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0;
          toe = tap;
        }
        if (who === 'kai' && s < 0) kneeUp = 0.025 * Math.abs(Math.sin(t * 19)) * (1 - st.dead);
        if (who === 'sunny') {
          const sw = Math.sin(t * 4.2 + (s > 0 ? 0 : Math.PI));
          toe = Math.max(0, sw) * (0.3 + 0.7 * tk);
        }
        if (who === 'lumi') {
          // ankles crossed
          fx = s * 0.05;
          fz = 0.5 + (s > 0 ? 0.03 : 0);
        }
        foot.set(fx, fy + kneeUp, fz);
        knee.set(s * 0.15, -0.03 + kneeUp * 1.5, 0.36);
        L.hose.update(hip, knee, foot, () => 0.026);
        L.shoe.position.copy(foot);
        L.shoe.rotation.set(-0.45 * toe, s * 0.12, 0);
      }
      for (const A of ph.arms) {
        const s = A.side;
        sh.set(s * (C.w / 2 + 0.005), -0.06, 0).applyMatrix4(mBody);
        const [x, y, z] = handTarget(ph, s, t, st);
        wr.set(x, y, z);
        el.copy(sh).add(wr).multiplyScalar(0.5);
        el.x += s * 0.1;
        el.y -= 0.06;
        A.hose.update(sh, el, wr, (u) => 0.022 - 0.004 * u);
        A.hand.position.copy(wr);
        V.copy(wr).sub(el).normalize();
        Q.setFromUnitVectors(UP, V);
        A.hand.quaternion.copy(Q);
      }
    }
  }

  return {
    phones,
    update,
    /** where the bubble of `who` points (world) */
    head: (who, out) => phones[who].head.getWorldPosition(out),
  };
}
