// Amerykański hydrant przy krawężniku (gag): podstawa z kołnierzem, korpus, górny kołnierz, kopułka z pięciokątną
// nakrętką, dwa boczne wyloty z zakrętkami na łańcuszkach i większy wylot przodem do ulicy (+z). Kolor z roli 'hydrant'.
// Narastanie: krople z bocznej zakrętki (coraz częściej) → ciurkanie → pryskanie spod zakrętek na beaty, hydrant się
// trzęsie → WYBUCH: kopułka wylatuje w niebo, bije fontanna (krople spadają też na dach budynku za hydrantem), kałuża.
// Każda kropla ma własny moment wylotu i leci po paraboli – stan liczony z czasu (przewijanie działa).
import { beat } from './muzyka.js';
import { createComicBurst } from './komiks.js';

export const HYDRANT = { label: 'Hydrant: przecieka i wybucha', window: [6.5, 16] }; // dokładne okno: gag.window

const G = 9.8;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
/** powtarzalny los 0…1 dla kropli k emitera s */
const rnd = (k, s) => {
  const x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * x, z – miejsce na chodniku; times – { kapie, cieknie, pryska, wybuch } [s];
 * roofs – dachy, na które może spaść woda: [{ x0, x1, z0, z1, h }]
 */
export function createHydrant(THREE, kit, { x, z, times, roofs = [] }) {
  const geos = [];
  const geo = (g) => (geos.push(g), g);
  const T = { ...times };
  const root = new THREE.Group(); // układ świata (krople, kałuża)
  const group = new THREE.Group(); // hydrant
  group.position.set(x, 0, z);
  root.add(group);
  const body = new THREE.Group(); // podskakuje i trzęsie się
  group.add(body);
  const SEG = 18; // ≥ 16 boków: kontury rysunku tylko na krawędziach kołnierzy, nie na każdej ściance
  const add = (g, role = 'hydrant', { outline = true, edges = true, parent = body } = {}) => {
    const m = kit.reg(new THREE.Mesh(g, null), role, { edges });
    if (outline) kit.outline(m);
    parent.add(m);
    return m;
  };
  // kontur komiksowy tylko na głównych bryłach (na drobnych częściach się szarpie)
  const cyl = (r0, r1, h, y, seg = SEG, outline = true, parent = body) => {
    const m = add(geo(new THREE.CylinderGeometry(r0, r1, h, seg)), 'hydrant', { outline, parent });
    m.position.y = y;
    return m;
  };

  // podstawa z kołnierzem i śrubami
  cyl(0.17, 0.175, 0.05, 0.025);
  const boltGeo = geo(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const bolt = add(boltGeo, 'hydrant', { outline: false, edges: false });
    bolt.position.set(Math.cos(a) * 0.145, 0.06, Math.sin(a) * 0.145);
  }
  // korpus i górny kołnierz
  cyl(0.118, 0.125, 0.46, 0.28);
  cyl(0.148, 0.148, 0.045, 0.52);
  // kopułka z nakrętką – przy wybuchu wylatuje w górę
  const TOP_Y = 0.5425;
  const bonnet = new THREE.Group();
  bonnet.position.y = TOP_Y;
  body.add(bonnet);
  const dome = add(geo(new THREE.SphereGeometry(0.128, SEG, 8, 0, Math.PI * 2, 0, Math.PI / 2)), 'hydrant', { parent: bonnet });
  dome.scale.y = 0.75;
  cyl(0.052, 0.06, 0.03, 0.1025, SEG, false, bonnet);
  cyl(0.034, 0.034, 0.055, 0.1425, 5, false, bonnet);

  // wyloty: rura z korpusu, zakrętka, nakrętka na zakrętce; dir – kierunek (oś w poziomie)
  const outlet = (dir, y, r, len) => {
    const g = new THREE.Group();
    g.position.y = y;
    g.rotation.y = Math.atan2(-dir.z, dir.x); // lokalne +x → dir
    body.add(g);
    const pipe = add(geo(new THREE.CylinderGeometry(r, r, len, SEG).rotateZ(Math.PI / 2)), 'hydrant', { outline: false, parent: g });
    pipe.position.x = 0.1 + len / 2;
    const cap = add(geo(new THREE.CylinderGeometry(r * 1.22, r * 1.22, 0.032, SEG).rotateZ(Math.PI / 2)), 'hydrant', { outline: false, parent: g });
    cap.position.x = 0.1 + len + 0.016;
    const nut = add(geo(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.028, 5).rotateZ(Math.PI / 2)), 'hydrant', { outline: false, parent: g });
    nut.position.x = 0.1 + len + 0.045;
    return { g, capX: 0.1 + len + 0.016, r };
  };
  const side = [outlet(new THREE.Vector3(1, 0, 0), 0.4, 0.042, 0.06), outlet(new THREE.Vector3(-1, 0, 0), 0.4, 0.042, 0.06)];
  outlet(new THREE.Vector3(0, 0, 1), 0.33, 0.06, 0.07); // wylot dla straży, przodem do ulicy

  // łańcuszki: od zakrętki bocznej do korpusu, zwisają łukiem
  for (const s of side) {
    const p0 = new THREE.Vector3(s.capX, -s.r * 0.9, 0.0);
    const p2 = new THREE.Vector3(0.12, -0.07, 0.03);
    const p1 = new THREE.Vector3((p0.x + p2.x) / 2, -0.15, 0.03);
    add(geo(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 12, 0.006, 4)), 'metal', { outline: false, edges: false, parent: s.g });
  }

  // cień pod hydrantem
  const blob = new THREE.Mesh(geo(new THREE.CircleGeometry(0.28, 20).rotateX(-Math.PI / 2)), null);
  blob.position.y = 0.014;
  group.add(kit.reg(blob, 'blob', { edges: false, cast: false }));

  // ---------------------------------------------------------------- woda
  // kałuża (elipsa wzdłuż chodnika; to, co wchodzi pod krawężnik, chowa się w nim)
  const puddle = new THREE.Mesh(geo(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2)), null);
  kit.reg(puddle, 'water', { edges: false, cast: false });
  root.add(puddle);
  // krople: instancje rozciągnięte wzdłuż prędkości (smugi)
  const MAX = 900;
  const drops = new THREE.InstancedMesh(geo(new THREE.SphereGeometry(0.03, 7, 5)), null, MAX);
  drops.frustumCulled = false;
  kit.reg(drops, 'water', { edges: false, cast: false });
  root.add(drops);
  // komiksowe FSSHH! przy wybuchu
  // (obok strumienia, w stronę bohatera, ale nad jego głową – nie zasłania ani strumienia, ani bohatera)
  const fx = createComicBurst(THREE, kit, { text: 'FSSHH!', size: 0.8, dur: 1.0, seed: 13, tilt: -0.12 });
  fx.group.position.set(x + 1.5, 3.1, z + 0.3);
  // rdzeń strumienia: przezroczysta, falująca kolumna (krople wokół niej dają ruch)
  const core = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.035, 0.065, 1, 14, 1, true).translate(0, 0.5, 0)), null);
  kit.reg(core, 'water', { edges: false, cast: false });
  root.add(core);
  root.add(fx.group);

  // źródła w układzie świata (bez trzęsienia – za małe, żeby było widać)
  const W = (lx, ly, lz) => new THREE.Vector3(x + lx, ly, z + lz);
  const SRC = {
    drip: W(0.19, 0.345, 0), // spód prawej zakrętki
    sideR: W(0.19, 0.4, 0),
    sideL: W(-0.19, 0.4, 0),
    pumper: W(0, 0.33, 0.25),
    top: W(0, TOP_Y + 0.02, 0),
  };
  // krople z prawej zakrętki: coraz częściej (od co 1,3 s do co 0,35 s)
  const dripTimes = [];
  for (let t = T.kapie; t < T.cieknie; t += 1.3 + (0.35 - 1.3) * ((t - T.kapie) / (T.cieknie - T.kapie))) dripTimes.push(t);
  const GROW = 0.45; // kropla nabrzmiewa przed oderwaniem
  // emitery o stałym tempie: [t0, t1), rate kropli/s, spawn(k, p, v) → wielkość; gate(te) – czy kropla wylatuje
  const pryskaGate = (te) => beat(te).frac < 0.3; // pryskanie zrywami na beaty
  const EM = [
    {
      t0: T.cieknie, t1: T.wybuch, rate: 45, life: 1, seed: 1,
      spawn(k, p, v) {
        p.copy(SRC.drip);
        v.set(0.15 + 0.25 * rnd(k, 1), -0.1 * rnd(k, 2), 0.1 * (rnd(k, 3) - 0.5));
        return 0.8 + 0.4 * smooth((this.t0 + k / this.rate - T.cieknie) / (T.pryska - T.cieknie));
      },
    },
    {
      t0: T.pryska, t1: T.wybuch, rate: 140, life: 1.2, seed: 2, gate: pryskaGate,
      spawn(k, p, v) {
        const s = rnd(k, 4);
        const sp = 1.2 + 1.6 * rnd(k, 5);
        if (s < 0.35) {
          p.copy(SRC.sideR);
          v.set(sp, 0.8 + 1.4 * rnd(k, 6), 0.6 * (rnd(k, 7) - 0.5));
        } else if (s < 0.6) {
          p.copy(SRC.sideL);
          v.set(-sp, 0.8 + 1.4 * rnd(k, 6), 0.6 * (rnd(k, 7) - 0.5));
        } else if (s < 0.8) {
          p.copy(SRC.pumper);
          v.set(0.6 * (rnd(k, 7) - 0.5), 0.6 + 1.2 * rnd(k, 6), sp * 0.8);
        } else {
          // spod kopułki – dookoła
          const a = rnd(k, 8) * Math.PI * 2;
          p.copy(SRC.top);
          v.set(Math.cos(a) * sp * 0.7, 1.5 + 1.5 * rnd(k, 6), Math.sin(a) * sp * 0.7);
        }
        return 0.7;
      },
    },
    {
      // wybuch: pierścień rozbryzgu
      t0: T.wybuch, t1: T.wybuch + 0.06, rate: 1500, life: 1.6, seed: 3,
      spawn(k, p, v) {
        const a = rnd(k, 9) * Math.PI * 2;
        const sp = 2 + 3 * rnd(k, 10);
        p.copy(SRC.top);
        v.set(Math.cos(a) * sp, 2 + 4 * rnd(k, 11), Math.sin(a) * sp);
        return 1.1;
      },
    },
    {
      // fontanna: większość kropli w wąskiej kolumnie, część rozlatuje się koroną (deszcz – także na dach)
      t0: T.wybuch, t1: Infinity, rate: 260, life: 2.6, seed: 4,
      spawn(k, p, v) {
        const a = rnd(k, 12) * Math.PI * 2;
        const crown = rnd(k, 13) < 0.35;
        const h = crown ? 0.5 + 1.3 * rnd(k, 14) : 0.1 + 0.3 * rnd(k, 14) ** 2;
        // start: pierwsze ułamki sekundy słabsze – strumień „rośnie”
        const age = this.t0 + k / this.rate - T.wybuch;
        const vy = (9.6 + 1.0 * rnd(k, 15)) * (0.75 + 0.25 * smooth(age / 0.3));
        p.copy(SRC.top);
        v.set(Math.cos(a) * h, vy, Math.sin(a) * h);
        return crown ? 1.0 : 1.25;
      },
    },
  ];
  /** czas do upadku: na dach (jeśli kropla nad nim spada) albo na chodnik */
  const landing = (p, v) => {
    const apex = p.y + (v.y * v.y) / (2 * G);
    for (const r of roofs) {
      if (apex <= r.h) continue;
      const t = (v.y + Math.sqrt(v.y * v.y + 2 * G * (p.y - r.h))) / G;
      const X = p.x + v.x * t;
      const Z = p.z + v.z * t;
      if (X > r.x0 && X < r.x1 && Z > r.z0 && Z < r.z1) return t;
    }
    return (v.y + Math.sqrt(v.y * v.y + 2 * G * (p.y - 0.02))) / G;
  };
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const m4 = new THREE.Matrix4();

  return {
    groups: [root],
    focus: new THREE.Vector3(x, 2.2, z - 0.8),
    window: [Math.max(HYDRANT.window[0], T.cieknie - 1.5), T.wybuch + 4.5],
    times: T,
    /** cały hydrant bez wycieku (gdy gag nie jest aktywny) */
    idle() {
      bonnet.visible = true;
      bonnet.position.set(0, TOP_Y, 0);
      bonnet.rotation.set(0, 0, 0);
      body.rotation.set(0, 0, 0);
      drops.count = 0;
      puddle.visible = core.visible = false;
      fx.update(-1);
    },
    update(st, b, Gr) {
      // podskok na beat (jak latarnie) i trzęsienie przed wybuchem
      body.position.y = Gr * 0.06 * b.pulse;
      const shake =
        st < T.wybuch
          ? 0.012 * smooth((st - T.cieknie) / (T.pryska - T.cieknie)) + 0.05 * smooth((st - T.pryska) / (T.wybuch - T.pryska)) ** 2
          : 0.012 + 0.04 * Math.exp(-(st - T.wybuch) * 3);
      body.rotation.set(shake * 0.7 * Math.sin(st * 37 + 1), 0, shake * Math.sin(st * 43));
      // kopułka: przed wybuchem podskakuje na beatach, potem wylatuje w niebo kręcąc się
      const tb = st - T.wybuch;
      if (tb < 0) {
        const rattle = smooth((st - T.pryska) / (T.wybuch - T.pryska));
        bonnet.position.set(0, TOP_Y + 0.03 * rattle * b.pulse, 0);
        bonnet.rotation.set(0, 0.3 * rattle * Math.sin(st * 29), 0);
        bonnet.visible = true;
      } else {
        bonnet.position.set(0.3 * tb, TOP_Y + 16 * tb - 0.5 * G * tb * tb, 0);
        bonnet.rotation.set(tb * 9, 0, tb * 13);
        bonnet.visible = tb < 1.3;
      }
      fx.update(tb);
      // rdzeń strumienia rośnie razem z czołem fontanny
      core.visible = tb > 0;
      if (core.visible) {
        const w = 1 + 0.18 * Math.sin(st * 31) + 0.1 * Math.sin(st * 47);
        core.position.copy(SRC.top);
        core.scale.set(w, 4.2 * smooth(tb / 0.5) + 0.001, w);
      }

      // kałuża: rośnie od kapania, po wybuchu szybko się rozlewa
      const r =
        0.35 * smooth((st - T.kapie - 0.5) / (T.cieknie - T.kapie)) +
        0.3 * smooth((st - T.cieknie) / (T.wybuch - T.cieknie)) +
        1.0 * smooth(tb / 3);
      puddle.visible = r > 0.01;
      const shift = 1 - smooth(tb / 1.5); // przed wybuchem pod prawą zakrętką
      puddle.position.set(x + 0.25 * shift, 0.012, z - 0.05);
      puddle.scale.set(r * 1.5 + 0.001, 1, r * 0.75 + 0.001);

      // krople
      let n = 0;
      const put = (size) => {
        const sp = vel.length();
        q.setFromUnitVectors(UP, sp > 1e-4 ? vel.multiplyScalar(1 / sp) : UP);
        sc.set(size * 0.85, size * (1 + sp * 0.16), size * 0.85);
        drops.setMatrixAt(n++, m4.compose(pos, q, sc));
      };
      // kapanie: nabrzmiewa na zakrętce, odrywa się i spada
      for (const te of dripTimes) {
        const a = st - te;
        if (a < -GROW || n >= MAX) continue;
        if (a < 0) {
          const g = smooth((a + GROW) / GROW);
          pos.copy(SRC.drip);
          pos.y -= 0.01 * g;
          sc.set(0.4 + 0.9 * g, (0.4 + 1.2 * g) * 1.0, 0.4 + 0.9 * g);
          drops.setMatrixAt(n++, m4.compose(pos, q.identity(), sc));
          continue;
        }
        const life = Math.sqrt((2 * (SRC.drip.y - 0.02)) / G);
        if (a > life) continue;
        pos.copy(SRC.drip);
        pos.y -= 0.5 * G * a * a;
        vel.set(0, -G * a, 0);
        put(1.3);
      }
      for (const e of EM) {
        if (st < e.t0) continue;
        const k0 = Math.max(0, Math.ceil((st - e.life - e.t0) * e.rate));
        const k1 = Math.min(Math.floor((st - e.t0) * e.rate), Number.isFinite(e.t1) ? Math.ceil((e.t1 - e.t0) * e.rate) - 1 : Infinity);
        for (let k = k0; k <= k1 && n < MAX; k++) {
          const te = e.t0 + k / e.rate;
          if (e.gate && !e.gate(te)) continue;
          const size = e.spawn(k, p, v);
          const a = st - te;
          if (a > landing(p, v)) continue;
          pos.copy(p).addScaledVector(v, a);
          pos.y -= 0.5 * G * a * a;
          vel.copy(v);
          vel.y -= G * a;
          put(size);
        }
      }
      drops.count = n;
      drops.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      fx.dispose();
    },
  };
}
