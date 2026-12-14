// Marble Run – automatic follow camera. Follows the race: every marble gets a progress along the course
// (run A → funnel → run B), the camera looks at the leaders (marbles close behind the leader weigh more, finished
// ones fade out), backs off when the group spreads, looks from the side of the direction of travel and climbs
// over the vortex funnel to look into it. Precomputed from the baked recording and smoothed in time (Gaussian),
// so it is a pure function of t.
import { N, FPS, FRAMES, FINISH, framePos } from './playback.js';
import { buildCourse, funnelShape } from './track.js';

const RATE = 30; // camera samples per second

export function createAutoCam(THREE, P) {
  const course = buildCourse();
  const { A, B } = course.runs;
  const F = course.funnel;
  const fy = funnelShape(F);
  const LA = A.at(-1).s;
  const funnelLen = 0.6;
  const progress = (p) => {
    const r = Math.hypot(p[0] - F.center[0], p[2] - F.center[2]);
    const bottom = F.center[1] + fy(F.rh) - F.tube;
    if (r < F.R + 0.01 && p[1] < F.center[1] + F.wall + 0.02 && p[1] > bottom - 0.005)
      return { s: LA + Math.min(funnelLen, 0.25 * (1 - r / F.R) + (F.center[1] - p[1])), funnel: 1 };
    let best = Infinity;
    let s = 0;
    for (const [run, base] of [
      [A, 0],
      [B, LA + funnelLen],
    ])
      for (let i = 0; i < run.length; i += 2) {
        const c = run[i].c;
        const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
        if (d < best) {
          best = d;
          s = base + run[i].s;
        }
      }
    return { s, funnel: 0 };
  };

  const n = Math.ceil((FRAMES / FPS) * RATE) + 1;
  const finishS = LA + funnelLen + course.finish.s; // progress of the finish line
  const endB = B.at(-1);
  const fl = B[Math.max(0, B.length - 1 - Math.round(0.2 / 0.004))];
  const finishLook = new THREE.Vector3(...fl.c).addScaledVector(new THREE.Vector3(...fl.up), 0.015);
  const finishHead = Math.atan2(endB.f[2], endB.f[0]);
  const finishT = new Array(N).fill(Infinity);
  FINISH.forEach((f) => f.t != null && (finishT[f.ball] = f.t));
  // per sample: positions, progress, funnel flag of every marble
  const raw = [];
  const p = [0, 0, 0];
  for (let k = 0; k < n; k++) {
    const f = Math.round((k / RATE) * FPS);
    const m = [];
    for (let i = 0; i < N; i++) {
      framePos(i, f, p);
      m.push({ p: [...p], ...(p[1] < course.floorY - 0.02 ? { s: -1e9, funnel: 0 } : progress(p)) });
    }
    raw.push(m);
  }

  const look = new THREE.Vector3();
  const pos = new THREE.Vector3();
  let cache = null;
  const build = () => {
    const cx = new Float32Array(n);
    const cy = new Float32Array(n);
    const cz = new Float32Array(n);
    const spread = new Float32Array(n);
    const inFunnel = new Float32Array(n);
    const leadAll = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const t = k / RATE;
      const m = raw[k];
      let lead = -Infinity;
      m.forEach((b, i) => t < finishT[i] && (lead = Math.max(lead, b.s)));
      const allDone = lead === -Infinity;
      let ws = 0;
      let x = 0;
      let y = 0;
      let z = 0;
      let fun = 0;
      const w = m.map((b, i) => {
        if (b.s < -1e8) return 0;
        if (allDone) return 1;
        if (t >= finishT[i]) return 0.12 * Math.max(0, 1 - (t - finishT[i]) / 2);
        return Math.max(0.002, (1 - Math.min(1, (lead - b.s) / P.focus)) ** 2); // the leading group only
      });
      m.forEach((b, i) => {
        x += b.p[0] * w[i];
        y += b.p[1] * w[i];
        z += b.p[2] * w[i];
        fun += b.funnel * w[i];
        ws += w[i];
      });
      leadAll[k] = Math.max(k ? leadAll[k - 1] : -Infinity, ...m.map((b) => b.s));
      cx[k] = x / ws;
      cy[k] = y / ws;
      cz[k] = z / ws;
      inFunnel[k] = fun / ws;
      let s = 0;
      m.forEach((b, i) => (s = Math.max(s, Math.min(1, w[i] * 2) * Math.hypot(b.p[0] - cx[k], (b.p[1] - cy[k]) * 1.3, b.p[2] - cz[k]))));
      spread[k] = s;
    }
    // over the funnel: look at its middle (the marbles circle round it)
    for (let k = 0; k < n; k++) {
      const u = inFunnel[k] * 0.8;
      cx[k] += (F.center[0] - cx[k]) * u;
      cz[k] += (F.center[2] - cz[k]) * u;
      cy[k] += (F.center[1] - 0.04 - cy[k]) * u * 0.6;
    }
    // direction of travel: speed-weighted running average of the velocity (keeps the last one when standing)
    const hx = new Float32Array(n);
    const hz = new Float32Array(n);
    let ax = 1;
    let az = 0;
    for (let k = 0; k < n; k++) {
      const k0 = Math.max(0, k - 3);
      const k1 = Math.min(n - 1, k + 3);
      const vx = (cx[k1] - cx[k0]) * (RATE / (k1 - k0 || 1));
      const vz = (cz[k1] - cz[k0]) * (RATE / (k1 - k0 || 1));
      const g = Math.min(1, Math.hypot(vx, vz) * 0.25) * (1 - inFunnel[k]);
      ax += (vx - ax) * g;
      az += (vz - az) * g;
      const l = Math.hypot(ax, az) || 1;
      hx[k] = ax / l;
      hz[k] = az / l;
    }
    const spreadMax = spread.map((_, k) => {
      let mm = 0;
      for (let j = Math.max(0, k - 18); j <= Math.min(n - 1, k + 18); j++) mm = Math.max(mm, spread[j]);
      return mm;
    });
    const sg = P.smooth;
    const sx = smooth(cx, sg);
    const sy = smooth(cy, sg);
    const sz = smooth(cz, sg);
    const ss = smooth(spreadMax, sg * 1.5);
    const sf = smooth(inFunnel, 0.8);
    const shx = smooth(hx, P.turn);
    const shz = smooth(hz, P.turn);
    // camera angles per sample: the wanted side/elevation, turned or raised until nothing of the course is in the way
    const AZ = new Float32Array(n);
    const EL = new Float32Array(n);
    const DI = new Float32Array(n);
    const LX = new Float32Array(n);
    const LY = new Float32Array(n);
    const LZ = new Float32Array(n);
    const tries = [[0, 0]];
    for (const d of [20, 40, 60, 80, 105, 130, 160]) tries.push([d, 0], [-d, 0], [d, 18], [-d, 18]);
    tries.splice(1, 0, [0, 14], [0, 26]);
    let prevAz = null;
    for (let k = 0; k < n; k++) {
      const t = k / RATE;
      const fun = sf[k];
      const head = Math.atan2(shz[k], shx[k]);
      const az0 = head + ((P.azimuth + t * P.orbit) * Math.PI) / 180;
      const el0 = P.elevation + (P.funnelElevation - P.elevation) * fun;
      // smoothing cuts corners (hairpins): back off so the real middle of the group stays in the narrow 9:16 frame
      const dev = Math.hypot(sx[k] - cx[k], sy[k] - cy[k], sz[k] - cz[k]);
      const dist = Math.max(Math.min(P.maxDist, P.dist + ss[k] * P.spread + fun * 0.15), Math.min(P.maxDist * 1.5, (dev + 0.04) / 0.19));
      look.set(sx[k], sy[k], sz[k]);
      // the finish: from just before the winner arrives, a steady shot of the last straight and the queue
      const u = Math.min(1, Math.max(0, (leadAll[k] - (finishS - 0.75)) / 0.6));
      const e = u * u * (3 - 2 * u);
      let az1 = az0;
      let el1 = el0;
      let dist1 = dist;
      if (e > 0) {
        look.lerp(finishLook, e);
        const fa = finishHead + Math.PI * (165 / 180); // from behind, down the straight (tall frame)
        let da = fa - az0;
        while (da > Math.PI) da -= 2 * Math.PI;
        while (da < -Math.PI) da += 2 * Math.PI;
        az1 = az0 + da * e;
        el1 = el0 + (32 - el0) * e;
        dist1 = dist + (0.55 - dist) * e;
      }
      let best = null;
      for (const [da, de] of tries) {
        const az = az1 + (da * Math.PI) / 180;
        const el = Math.min(85, el1 + de);
        if (clearView(look, az, (el * Math.PI) / 180, dist1)) {
          best = [az, el];
          break;
        }
      }
      best ??= [az1, Math.min(85, el1 + 30)];
      // unwrap so smoothing never spins the long way round
      let a = best[0];
      if (prevAz != null) while (a - prevAz > Math.PI) a -= 2 * Math.PI;
      if (prevAz != null) while (a - prevAz < -Math.PI) a += 2 * Math.PI;
      prevAz = a;
      AZ[k] = a;
      EL[k] = best[1];
      DI[k] = dist1;
      LX[k] = look.x;
      LY[k] = look.y;
      LZ[k] = look.z;
    }
    cache = { key: keyOf(), x: smooth(LX, 0.15), y: smooth(LY, 0.15), z: smooth(LZ, 0.15), az: smooth(AZ, P.turn * 0.6), el: smooth(EL, P.turn * 0.6), d: smooth(DI, 0.3) };
  };
  const keyOf = () => ['smooth', 'focus', 'turn', 'azimuth', 'orbit', 'elevation', 'funnelElevation', 'dist', 'spread', 'maxDist'].map((k) => P[k]).join('|');

  // ---- what can block the view: channels (spheres along their centreline) and the funnel's bowl and tube
  const CELL = 0.06;
  const grid = new Map();
  const cellKey = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  for (const run of [A, B])
    for (let i = 0; i < run.length; i += 3) {
      const q = run[i];
      const r = Math.max(q.w / 2, q.h / 2) + 0.008;
      const c = [q.c[0] + q.up[0] * q.h * 0.4, q.c[1] + q.up[1] * q.h * 0.4, q.c[2] + q.up[2] * q.h * 0.4];
      const key = cellKey(...c);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push([...c, r]);
    }
  const blocked = (x, y, z) => {
    const r = Math.hypot(x - F.center[0], z - F.center[2]);
    const yy = y - F.center[1];
    if (r < F.R + 0.006 && yy < fy(Math.max(r, F.rh)) - 0.004 && yy > fy(F.rh) - F.tube - 0.01 && (r > F.rh + 0.006 || yy > fy(F.rh))) return true;
    if (r > F.R - 0.004 && r < F.R + 0.008 && yy < F.wall + 0.004 && yy > -0.01) return true; // rim wall
    const ix = Math.floor(x / CELL);
    const iy = Math.floor(y / CELL);
    const iz = Math.floor(z / CELL);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++) {
          const list = grid.get(`${ix + a},${iy + b},${iz + c}`);
          if (list) for (const s of list) if ((s[0] - x) ** 2 + (s[1] - y) ** 2 + (s[2] - z) ** 2 < s[3] * s[3]) return true;
        }
    return false;
  };
  function clearView(L, az, el, dist) {
    const dx = Math.cos(el) * Math.cos(az);
    const dy = Math.sin(el);
    const dz = Math.cos(el) * Math.sin(az);
    for (let d = 0.09; d <= dist; d += 0.015) if (blocked(L.x + dx * d, L.y + dy * d, L.z + dz * d)) return false;
    return true;
  }
  const smooth = (a, sigma) => {
    const r = Math.ceil(sigma * 3 * RATE);
    const w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / (sigma * RATE)) ** 2));
    const out = new Float32Array(a.length);
    for (let k = 0; k < a.length; k++) {
      let s = 0;
      let ws = 0;
      for (let j = -r; j <= r; j++) {
        const i = Math.min(a.length - 1, Math.max(0, k + j));
        s += a[i] * w[j + r];
        ws += w[j + r];
      }
      out[k] = s / ws;
    }
    return out;
  };
  const lerp = (a, x) => {
    const i = Math.max(0, Math.min(n - 1, x));
    const i0 = Math.floor(i);
    const i1 = Math.min(n - 1, i0 + 1);
    return a[i0] + (a[i1] - a[i0]) * (i - i0);
  };
  return {
    /** camera position and target for time t */
    at(t) {
      if (!cache || cache.key !== keyOf()) build();
      const x = t * RATE;
      look.set(lerp(cache.x, x), lerp(cache.y, x), lerp(cache.z, x));
      const az = lerp(cache.az, x);
      const el = (lerp(cache.el, x) * Math.PI) / 180;
      const dist = lerp(cache.d, x);
      pos.set(look.x + Math.cos(el) * Math.cos(az) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(el) * Math.sin(az) * dist);
      return { pos, look };
    },
  };
}
