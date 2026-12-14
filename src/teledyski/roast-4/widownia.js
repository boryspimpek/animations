// Roast 4: as in Roast 3, but nobody from the house speaks – Sarah's state stays at rest (no hand, no stare, no rash;
// she is one of the audience); the standing ovation at the end is gone (the house just laughs).
// Roast 3: applause (everyone claps, crowd.clap) and Sarah from seat twelve (row 2, red top, long hair): raises her
// hand, stands up in a spot and asks; "Nice try, Sarah from seat twelve" – she freezes (hands to her chest) and the
// house turns to look at her; "that rash doesn't look normal" – she blushes, hides her face and sinks into her seat,
// her neighbours lean away from her. The six-seven gag is gone.
// Audience of Roast 2: 7 rows on risers, red seats with cushions, people from capsules and spheres (InstancedMesh)
// with outlines – as in Roast, plus: faces towards the stage (eyes squint and mouths open when they laugh), hair
// (short / long / bald / cap with a brim), glasses, arms with hands (rest on the lap, clap while laughing, go up on a
// roar for those who stand up), phones held up to film (lit screens towards the back of the house), drinks on a rail
// behind each row of seats, and step lights in the side aisles.
// Motion from the crowd power (crowd.power – the "😂 crowd" track), everyone in their own rhythm; all from t.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp } from './wspolne.js';
import { WIDOWNIA } from './publicznosc.js';
import { SONG, voice } from './muzyka.js';

const ROWS = 7;
const rowZ = (r) => 5.3 + r * 1.35;
const rowY = (r) => r * 0.32;

export function createAudience(THREE, kit, { parent, crowd, talk }) {
  const sixSeven = -1;
  const { mk, toon, olMat } = kit;
  const R = rng(7);
  const people = [];
  const seats = [];
  const palette = [0x5b6c8f, 0x8f5b6c, 0x6c8f5b, 0x7a6a9a, 0x9a8a6a, 0x4f7f8f, 0x8a4f4f, 0x3a3a44, 0xc9c2b0, 0xb8893a, 0x2f5f5a, 0x6a3a5a];
  const skins = [0xe0b090, 0xc08a68, 0x8a5a3c, 0xf0c8a8, 0x6a4630];
  const hairs = [0x2a1c14, 0x4a3020, 0x8a7050, 0x15110f, 0xb08a50, 0x9a9a9a, 0x7a2a14];
  const caps = [0xb3162b, 0x1f2a44, 0x2f6b3a, 0xf2b632, 0x15151a];
  for (let r = 0; r < ROWS; r++) {
    const z = rowZ(r);
    const y0 = rowY(r);
    const n = 17 + (r % 2);
    if (y0 > 0) mk(new THREE.BoxGeometry(24, y0, 1.35), toon(0x120c14), parent, [0, y0 / 2, z], 0);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.95;
      seats.push([x, y0, z]);
      if (R() < 0.12) continue;
      const style = R();
      const k = people.length;
      // phone windows: a few people film for a while, now and then
      const phone = [];
      if (R() < 0.13) for (let t = 2 + R() * 20; t < SONG; t += 14 + R() * 30) phone.push([t, t + 4 + R() * 7]);
      people.push({
        x: x + (R() - 0.5) * 0.1,
        y0,
        z,
        row: r,
        s: 0.85 + R() * 0.3,
        ph: R() * 6.28,
        f: 7 + R() * 5,
        amp: 0.4 + R() * 0.9,
        lean: (R() - 0.5) * 0.16,
        late: R() * 0.25, // reaction delay [s]
        wstaje: R() < 0.35, // stands up on a roar
        fala: 0.9 + R() * 1.4, // [rad/s] laughter comes in waves
        clap: R() < 0.6, // claps while laughing (others hold their belly)
        cf: 9 + R() * 5, // clapping speed [rad/s]
        hair: style < 0.42 ? 'short' : style < 0.7 ? 'long' : style < 0.84 ? 'bald' : 'cap',
        glasses: R() < 0.22,
        body: palette[(R() * palette.length) | 0],
        skin: skins[k % skins.length],
        hairCol: hairs[(R() * hairs.length) | 0],
        capCol: caps[(R() * caps.length) | 0],
        phone,
      });
    }
  }

  // the woman, Sarah (row 2, left of the centre aisle line)
  const row1 = people.map((o, k) => [o, k]).filter(([o]) => o.row === 1);
  const [, WOMAN] = row1.reduce((b, c) => (Math.abs(c[0].x + 1.4) < Math.abs(b[0].x + 1.4) ? c : b));
  Object.assign(people[WOMAN], { hair: 'long', hairCol: 0x6a2a14, body: 0xc0283a, glasses: false, wstaje: false, clap: true, phone: [], s: 0.95, lean: 0 });
  // everyone else: where she is (to turn their heads to her) and how close (the neighbours lean away)
  {
    const W0 = people[WOMAN];
    for (const o of people) {
      const dx = W0.x - o.x,
        dz = W0.z - o.z;
      o.toW = Math.atan2(-dx, -dz); // head yaw that faces her
      o.nearW = Math.hypot(dx, dz * 0.8);
      o.awayX = Math.sign(-dx) || 1;
      o.stareLate = 0.15 + R() * 0.7; // turn one after another
      if (o.nearW < 1.7 && o !== W0) o.phone = []; // her neighbours keep their hands free
    }
  }
  const N = people.length;
  // six-seven: some of the front rows copy the robot's hands (own seed – everyone else stays as they were)
  const R6 = rng(67);
  for (const o of people) {
    o.six = R6() < (o.row <= 2 ? 1 : o.row === 3 ? 0.6 : 0);
    o.sixAt = sixSeven + R6() * 0.5;
    o.sixRate = 2.3 + R6() * 0.8;
  }
  const SIX_LEN = 2.4; // [s]
  const M4 = new THREE.Matrix4();
  const M5 = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Q2 = new THREE.Quaternion();
  const E = new THREE.Euler();
  const S3 = new THREE.Vector3();
  const P = new THREE.Vector3();
  const H = new THREE.Vector3();
  const V = new THREE.Vector3();
  const V2 = new THREE.Vector3();
  const ONE = new THREE.Vector3(1, 1, 1);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const DOWN = new THREE.Vector3(0, -1, 0);
  const c = new THREE.Color();

  // ------------------------------------------------------------ seats: backrests (as in Roast) and cushions
  const seatMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.82, 0.95, 0.12), toon(0x4a1220), seats.length);
  const cushions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.78, 0.12, 0.5), toon(0x5a1626), seats.length);
  seats.forEach(([x, y, z], k) => {
    seatMesh.setMatrixAt(k, M4.makeTranslation(x, y + 0.75, z + 0.38));
    cushions.setMatrixAt(k, M4.makeTranslation(x, y + 0.45, z + 0.08));
  });
  parent.add(seatMesh, cushions);

  // drink rail on the back of each row of seats (for the row behind), glasses on it
  const glasses = [];
  const glassCols = [0xd9952a, 0xd9952a, 0x7a1530, 0x3a1a10, 0xa8e0ff, 0xf2b632];
  for (let r = 0; r < ROWS - 1; r++) {
    const z = rowZ(r) + 0.38 + 0.13;
    const y = rowY(r) + 1.0;
    mk(new THREE.BoxGeometry(17.6, 0.04, 0.16), toon(0x24140e), parent, [0, y, z], 0.01);
    for (let x = -8.2; x < 8.2; x += 0.35 + R() * 0.9) if (R() < 0.55) glasses.push([x, y + 0.02, z + (R() - 0.5) * 0.06, glassCols[(R() * glassCols.length) | 0], R() < 0.5]);
  }
  const glassMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.036, 0.15, 10).translate(0, 0.075, 0), toon(0xffffff), glasses.length);
  const foam = glasses.filter((g) => g[3] === 0xd9952a);
  const foamMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 10).translate(0, 0.165, 0), toon(0xf4eedc), foam.length);
  glasses.forEach(([x, y, z, col, tall], i) => {
    M4.makeScale(1, tall ? 1.15 : 0.8, 1).setPosition(x, y, z);
    glassMesh.setMatrixAt(i, M4);
    glassMesh.setColorAt(i, c.set(col));
  });
  foam.forEach(([x, y, z, , tall], i) => foamMesh.setMatrixAt(i, M4.makeScale(1, tall ? 1.15 : 0.8, 1).setPosition(x, y, z)));
  parent.add(glassMesh, foamMesh);

  // step lights in the side aisles (risers beyond the seats), facing the stage
  const steps = [];
  for (let r = 1; r < ROWS; r++) for (const x of [-10.6, -9.2, 9.2, 10.6]) steps.push([x, rowY(r) - 0.07, rowZ(r) - 0.68]);
  const stepMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc070).multiplyScalar(1.8) }), steps.length);
  steps.forEach(([x, y, z], i) => stepMesh.setMatrixAt(i, M4.makeTranslation(x, y, z)));
  parent.add(stepMesh);

  // ------------------------------------------------------------ people
  const inst = (geo, mat, n, ol) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    parent.add(im);
    if (ol) {
      const o = new THREE.InstancedMesh(geo, olMat(ol), n);
      o.instanceMatrix = im.instanceMatrix;
      o.frustumCulled = false;
      parent.add(o);
    }
    return im;
  };
  const bodies = inst(new THREE.CapsuleGeometry(0.27, 0.45, 4, 12), toon(0xffffff), N, 0.03);
  const heads = inst(new THREE.SphereGeometry(0.21, 16, 12), toon(0xffffff), N, 0.03);
  const hair = inst(new THREE.SphereGeometry(0.225, 16, 12), toon(0xffffff), N, 0.022);
  const brims = inst(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16), toon(0xffffff), N, 0);
  const eyes = inst(new THREE.SphereGeometry(0.028, 8, 6), toon(0x17100c), 2 * N, 0);
  const mouths = inst(new THREE.SphereGeometry(1, 10, 8), toon(0x3a0f10), N, 0);
  // glasses: two rims joined by a bridge (one geometry)
  const rim = (x) => new THREE.TorusGeometry(0.042, 0.009, 6, 16).translate(x, 0, 0);
  const specsGeo = mergeGeometries([rim(-0.075), rim(0.075), new THREE.BoxGeometry(0.06, 0.012, 0.012)]);
  const specs = inst(specsGeo, toon(0x101014), N, 0);
  const arms = inst(new THREE.CapsuleGeometry(0.068, 0.36, 4, 8).translate(0, -0.25, 0), toon(0xffffff), 2 * N, 0.022);
  const hands = inst(new THREE.SphereGeometry(0.065, 10, 8), toon(0xffffff), 2 * N, 0);
  const phones = inst(new THREE.BoxGeometry(0.08, 0.15, 0.014), toon(0x15151a), N, 0);
  const screens = inst(new THREE.PlaneGeometry(0.068, 0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xcfe6ff).multiplyScalar(1.7) }), N, 0);
  people.forEach((o, k) => {
    bodies.setColorAt(k, c.set(o.body));
    heads.setColorAt(k, c.set(o.skin));
    hair.setColorAt(k, c.set(o.hair === 'cap' ? o.capCol : o.hairCol));
    brims.setColorAt(k, c.set(o.capCol));
    for (const j of [0, 1]) {
      arms.setColorAt(2 * k + j, c.set(o.body).multiplyScalar(0.88));
      hands.setColorAt(2 * k + j, c.set(o.skin));
    }
  });

  // hair shapes in head space (forward = -z, towards the stage)
  const HAIR = {
    short: { pos: [0, 0.07, 0.04], scale: [1.05, 0.78, 1.04] },
    long: { pos: [0, -0.01, 0.06], scale: [1.1, 1.1, 1.06] },
    cap: { pos: [0, 0.1, 0.01], scale: [1.04, 0.6, 1.04] },
  };
  const local = (pos, scale, rx = 0) => {
    Q2.setFromEuler(E.set(rx, 0, 0));
    return M5.compose(V.set(...pos), Q2, S3.set(...scale));
  };
  const hairM = Object.fromEntries(Object.entries(HAIR).map(([k, h]) => [k, local(h.pos, h.scale).clone()]));
  const brimM = local([0, 0.07, -0.2], [1, 1, 1.05], -0.12).clone();
  const specsM = local([0, 0.035, -0.205], [1, 1, 1]).clone();

  // a spot on the woman while she stands and while everyone stares at her
  const houseSpot = new THREE.SpotLight(0xfff0dc, 0, 0, 0.15, 0.5, 0);
  houseSpot.position.set(0.5, 9, 2.5);
  parent.add(houseSpot, houseSpot.target);
  const W = people[WOMAN];
  const skinW = new THREE.Color();
  const blush = new THREE.Color(0xe0454a);
  const smoothstep = (a, b, x) => {
    const k = clamp((x - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  };
  /** 0..1 how much person o holds a phone up at t (0.4 s in and out) */
  const phoneAt = (o, t) => {
    for (const [a, b] of o.phone) if (t > a - 0.4 && t < b + 0.4) return smoothstep(a - 0.4, a, t) * (1 - smoothstep(b, b + 0.4, t));
    return 0;
  };

  const headM = new THREE.Matrix4();
  const shoulder = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const bodyQ = new THREE.Quaternion();
  // Roast 4: nobody from the house speaks – her moments far beyond the end
  const M = { named: 1e9, rash: 1e9, womanDown: 1e9, wave: 1e9 };
  const REST = { hand: 0, woman: 0, stare: 0, rash: 0, speaker: null };
  return {
    people,
    WOMAN,
    /** pozycja nad głową widza k (do „HA!”) – the head as last posed */
    headTop(k, out) {
      const o = people[k];
      return o.head ? out.copy(o.head).setY(o.head.y + 0.4) : out.set(o.x, o.y0 + 2.1, o.z);
    },
    /** the woman's head (for her speech bubble and the spot) */
    womanHead: (out) => out.copy(W.head ?? new THREE.Vector3(W.x, W.y0 + 1.6, W.z)),
    update(t) {
      const lvl = Math.max(0.05, WIDOWNIA.smiech);
      const st = REST;
      const raise = st.hand;
      const wTalk = st.speaker === 'woman' ? clamp(voice('woman', t) * 1.4, 0, 1) : 0;
      // she freezes when named (hands to her chest), then hides her face once the rash comes up
      const frozen = st.stare * (1 - st.rash);
      const hide = st.rash;
      const sink = smoothstep(M.womanDown - 0.3, M.womanDown + 0.4, t) * st.rash; // slumped in her seat
      people.forEach((o, k) => {
        const clapK = crowd.clap(t - o.late);
        const pw = crowd.power(t - o.late) * (1 - clapK);
        // everyone laughs in waves in their own rhythm (not in step like a machine)
        const L = Math.min(2, pw + 0.2 * clapK) * (0.7 + 0.3 * Math.sin(t * o.fala + o.ph * 3));
        const laugh = clamp(pw / lvl, 0, 2.5); // 1 ≈ the "laugh" level
        // standing up: smoothly, as the power goes from laugh to roar
        const six = o.six && t > o.sixAt - 0.3 && t < o.sixAt + SIX_LEN + 0.3; // copying the robot: they stay seated
        const upR = o.wstaje && !six ? clamp((pw - WIDOWNIA.smiech) / Math.max(0.05, WIDOWNIA.ryk - WIDOWNIA.smiech), 0, 1) : 0;
        // the applause at the end: those who stand up on a roar give a standing ovation, one after another
        const ov = o.wstaje && k !== WOMAN ? smoothstep(0, 0.8, t - M.wave - 1.2 - o.late * 6) : 0;
        const up = Math.max(upR, ov);
        const shake = Math.max(0, L - 0.6) * 0.05;
        const bob = L * o.amp * Math.abs(Math.sin(t * o.f + o.ph)) * 0.12 + Math.sin(t * 0.7 + o.ph) * 0.01;
        const back = L * o.amp * 0.22 * (0.6 + 0.4 * Math.sin(t * o.f * 0.5 + o.ph));
        P.set(o.x + Math.sin(t * 31 + o.ph * 7) * shake * 0.6, o.y0 + 0.95 + bob + up * 0.45 * o.s, o.z);
        E.set(back * 0.6, 0, o.lean + Math.sin(t * 27 + o.ph) * shake);
        // staring at her: heads (and a little the bodies) turn to her, one after another
        const look = k === WOMAN ? 0 : smoothstep(0, 0.35, t - M.named - o.stareLate * 0.5) * st.stare;
        const twist = clamp(o.toW * 0.3, -0.5, 0.5) * look;
        // her neighbours lean away from her ("that rash")
        const away = k === WOMAN ? 0 : st.rash * clamp((1.7 - o.nearW) / 0.8, 0, 1) * smoothstep(0, 0.3, t - M.rash - o.late);
        if (k === WOMAN) {
          P.y += st.woman * 0.45 * o.s - sink * 0.1;
          E.set(back * 0.6 * (1 - Math.max(st.woman, hide)) - 0.25 * sink, 0, 0);
        } else {
          E.y += twist;
          if (away > 0) {
            P.x += o.awayX * 0.2 * away;
            E.z -= o.awayX * 0.32 * away;
          }
        }
        Q.setFromEuler(E);
        S3.set(o.s * 1.15, o.s, o.s * 0.9);
        M4.compose(P, Q, S3);
        bodies.setMatrixAt(k, M4);
        bodyQ.copy(Q);

        // head, then everything that sits on it (hair, brim, glasses, eyes, mouth)
        H.set(0, 0.6 * o.s, 0).applyQuaternion(Q).add(P);
        const ph = phoneAt(o, t);
        const u6 = t - o.sixAt;
        const w6 = o.six && u6 > 0 && u6 < SIX_LEN ? clamp(Math.min(u6 / 0.25, (SIX_LEN - u6) / 0.35), 0, 1) : 0;
        const osc6 = Math.sin(u6 * Math.PI * 2 * o.sixRate);
        E.set(back * 1.4 - 0.05 + ph * 0.12, Math.sin(t * 0.3 + o.ph) * 0.2 * (1 - ph), o.lean * 1.5 + Math.sin(t * 23 + o.ph * 5) * shake * 2);
        if (k === WOMAN) E.set(-0.08 * st.woman + 0.05 * wTalk * Math.sin(t * 9) + 0.12 * frozen - 0.4 * hide, 0, 0);
        else if (look > 0) {
          // the head turns the rest of the way (over the shoulder for the rows in front of her), tilted, frowning at her
          const yawH = clamp(o.toW, -1.75, 1.75); // the head is posed in world space (not on the body)
          E.set(E.x * (1 - look), E.y * (1 - look) + yawH * look, E.z * (1 - look) - 0.12 * o.awayX * look);
          E.z -= o.awayX * 0.25 * away;
        }
        Q.setFromEuler(E);
        (o.head ??= new THREE.Vector3()).copy(H);
        headM.compose(H, Q, S3.setScalar(o.s));
        heads.setMatrixAt(k, headM);
        hair.setMatrixAt(k, o.hair === 'bald' ? ZERO : M4.multiplyMatrices(headM, hairM[o.hair]));
        brims.setMatrixAt(k, o.hair === 'cap' ? M4.multiplyMatrices(headM, brimM) : ZERO);
        specs.setMatrixAt(k, o.glasses ? M4.multiplyMatrices(headM, specsM) : ZERO);
        let open = Math.max(clamp(laugh, 0, 1.3), 0.6 * w6, 0.35 * clapK) * (0.55 + 0.45 * Math.abs(Math.sin(t * o.f * 0.9 + o.ph)));
        if (k === WOMAN) open = Math.max(open * (1 - Math.max(st.woman, hide)), wTalk * 1.2, frozen * 0.9);
        else if (look > 0.5) open *= 0.4; // staring, not laughing
        const squint = 1 - 0.65 * smoothstep(0.4, 1, laugh);
        for (const j of [0, 1]) {
          M5.compose(V.set((j ? 1 : -1) * 0.075, 0.035, -0.188), Q2.identity(), S3.set(1, squint, 0.6));
          eyes.setMatrixAt(2 * k + j, M4.multiplyMatrices(headM, M5));
        }
        M5.compose(V.set(0, -0.08 - open * 0.012, -0.19), Q2.identity(), S3.set(0.055 + open * 0.012, 0.01 + open * 0.042, 0.03));
        mouths.setMatrixAt(k, M4.multiplyMatrices(headM, M5));

        // arms: rest on the lap → clap (or hold the belly) while laughing → up on a roar (those who stand)
        const wLaugh = smoothstep(0.35, 0.85, laugh);
        const wClap = smoothstep(0.1, 0.6, clapK);
        const wUp = o.wstaje ? smoothstep(0.5, 1, upR) : 0; // hands up on a roar (in the ovation they clap)
        for (const j of [0, 1]) {
          const sx = j ? 1 : -1;
          shoulder.set(sx * 0.29 * o.s, 0.27 * o.s, 0).applyQuaternion(bodyQ).add(P);
          // directions in body space (forward = -z)
          const rest = tmp.set(-sx * 0.15, -0.75, -0.65);
          dir.copy(rest);
          if (o.clap) {
            const gap = 0.02 + 0.11 * Math.abs(Math.sin(t * o.cf + o.ph));
            V2.set(sx * gap, 0.07, -0.4).sub(V.set(sx * 0.29, 0.27, 0)).normalize();
          } else {
            V2.set(-sx * 0.55, -0.5, -0.45 + Math.sin(t * o.f + o.ph) * 0.12); // hands on the belly, shaking
          }
          dir.lerp(V2.normalize(), wLaugh);
          // applause: everyone claps, hands up in front of the chest
          if (wClap > 0) {
            const gap = 0.02 + 0.1 * Math.abs(Math.sin(t * o.cf * 1.1 + o.ph));
            V2.set(sx * gap, 0.2, -0.42).sub(V.set(sx * 0.29, 0.27, 0)).normalize();
            dir.normalize().lerp(V2, wClap);
          }
          if (k === WOMAN) {
            // hand up to ask; named – both hands to her chest; the rash – hands over her face
            if (j === 1 && raise > 0) dir.normalize().lerp(V2.set(0.15, 1, -0.2).normalize(), raise);
            if (frozen > 0) dir.normalize().lerp(V2.set(-sx * 0.62, 0.05, -0.55).normalize(), frozen);
            if (hide > 0) dir.normalize().lerp(V2.set(-sx * 0.32, 0.92, -0.5).normalize(), hide);
          }
          V2.set(sx * (0.35 + 0.15 * Math.sin(t * 5 + o.ph + j)), 1, -0.15);
          dir.normalize().lerp(V2.normalize(), wUp);
          // six-seven: both hands out front, see-sawing in turn
          if (w6 > 0) dir.normalize().lerp(V2.set(sx * 0.6, 0.15 + 0.85 * osc6 * sx, -0.5).normalize(), w6);
          // right hand: phone up in front of the face
          if (j === 1 && ph > 0) dir.normalize().lerp(V2.set(-0.12, 0.55, -0.85).normalize(), ph);
          dir.normalize().applyQuaternion(bodyQ);
          Q2.setFromUnitVectors(DOWN, dir);
          arms.setMatrixAt(2 * k + j, M4.compose(shoulder, Q2, S3.setScalar(o.s)));
          V.copy(dir).multiplyScalar(0.5 * o.s).add(shoulder);
          hands.setMatrixAt(2 * k + j, M4.compose(V, Q2, S3.setScalar(o.s)));
          if (j === 1) {
            if (ph > 0.02) {
              // phone upright in the hand, screen to the holder (and to the back of the house)
              V.y += 0.06 * o.s;
              Q2.setFromEuler(E.set(-0.15, 0, 0));
              phones.setMatrixAt(k, M4.compose(V, Q2, S3.setScalar(ph)));
              screens.setMatrixAt(k, M4.multiply(M5.makeTranslation(0, 0, 0.0075)));
            } else {
              phones.setMatrixAt(k, ZERO);
              screens.setMatrixAt(k, ZERO);
            }
          }
        }
      });
      // finds her when her hand goes up, on her while she stands and while everyone stares at her
      houseSpot.intensity = 3.2 * Math.max(0.55 * st.hand, st.woman, st.stare);
      houseSpot.target.position.set(W.x, W.y0 + 1.2, W.z);
      // she blushes
      heads.setColorAt(WOMAN, skinW.set(W.skin).lerp(blush, 0.5 * hide));
      heads.instanceColor.needsUpdate = true;
      for (const im of [bodies, heads, hair, brims, eyes, mouths, specs, arms, hands, phones, screens]) im.instanceMatrix.needsUpdate = true;
    },
  };
}
