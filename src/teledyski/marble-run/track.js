// Marble Run – the course, as pure data (no three.js): the same geometry feeds the physics bake
// (narzedzia/bake.mjs, Rapier colliders) and the picture (scene.js, meshes). Units: metres, y up.
//
// A run = a channel along a centreline built "turtle style" from pieces (straight / turn); slope and banking are
// smoothed along the length so there are no kinks the marble would bump on. The channel cross-section is a U with
// a flat floor, rounded corners and vertical walls. Other parts: pins (pegboard), the vortex funnel with its drop
// tube, boxes (start cap, gate, end stop).

export const BALL_R = 0.011; // 22 mm glass marbles
export const MARBLES = [
  { name: 'red', color: '#e8322e' },
  { name: 'orange', color: '#ff8a1c' },
  { name: 'yellow', color: '#f7d21e' },
  { name: 'green', color: '#2fae4a' },
  { name: 'blue', color: '#1f7ee8' },
  { name: 'purple', color: '#9a3bd0' },
];
export const GATE = { open: 1.2, lift: 0.05, dur: 0.12 }; // start gate: opens at [s], lifts by [m] over [s]
const DS = 0.004; // centreline sample step [m]
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- tiny vector helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / Math.hypot(...a));
export const vec = { add, sub, mul, dot, cross, norm };

/** quaternion [x,y,z,w] of the rotation whose columns are the basis vectors x, y, z */
export function basisQuat(x, y, z) {
  const [m00, m10, m20] = x;
  const [m01, m11, m21] = y;
  const [m02, m12, m22] = z;
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) {
    const s = 0.5 / Math.sqrt(tr + 1);
    q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const n = Math.hypot(...q);
  return q.map((v) => v / n);
}

// ---------------------------------------------------------------- runs (channels)
/**
 * pieces: { len, slope°, w?, w1?, h? } straight; { turn°(+ left), r, slope°, bank° } turn. Width/wall height carry on.
 * Returns samples { s, c (floor centre), f (forward), right, up (banked), w, h }.
 */
export function buildRun(start, yaw0, pieces, { smooth = 0.12 } = {}) {
  const ctrl = [];
  let w = pieces[0].w ?? 0.08;
  let h = pieces[0].h ?? 0.03;
  for (const p of pieces) {
    const len = p.turn != null ? Math.abs(p.turn * DEG) * p.r : p.len;
    const n = Math.max(1, Math.round(len / DS));
    const w0 = p.w ?? w;
    const w1 = p.w1 ?? w0;
    h = p.h ?? h;
    const k = p.turn != null ? Math.sign(p.turn) / p.r : 0; // + = left
    const bank = p.turn != null ? Math.sign(p.turn) * (p.bank ?? 0) * DEG : (p.bank ?? 0) * DEG;
    for (let i = 0; i < n; i++) ctrl.push({ k, slope: (p.slope ?? 0) * DEG, bank, w: w0 + ((w1 - w0) * (i + 0.5)) / n, h, ds: len / n, tag: p.tag });
    w = w1;
  }
  // slope and banking eased along the length (moving average over ±smooth metres)
  const m = Math.max(1, Math.round(smooth / DS));
  const eased = (key) => {
    const out = new Array(ctrl.length);
    let acc = 0;
    const pre = [0];
    for (const c of ctrl) pre.push((acc += c[key]));
    for (let i = 0; i < ctrl.length; i++) {
      const a = Math.max(0, i - m);
      const b = Math.min(ctrl.length, i + m + 1);
      out[i] = (pre[b] - pre[a]) / (b - a);
    }
    return out;
  };
  const slope = eased('slope');
  const bank = eased('bank');
  const samples = [];
  let c = [...start];
  let yaw = yaw0;
  let s = 0;
  const frame = (i) => {
    const hz = [Math.cos(yaw), 0, Math.sin(yaw)];
    const f = norm([hz[0] * Math.cos(slope[i]), -Math.sin(slope[i]), hz[2] * Math.cos(slope[i])]);
    const r0 = norm(cross(f, [0, 1, 0]));
    const u0 = cross(r0, f);
    const b = bank[i]; // + raises the right edge (outer side of a left turn)
    const right = add(mul(r0, Math.cos(b)), mul(u0, Math.sin(b)));
    const up = sub(mul(u0, Math.cos(b)), mul(r0, Math.sin(b)));
    return { f, right, up };
  };
  for (let i = 0; i <= ctrl.length; i++) {
    const j = Math.min(i, ctrl.length - 1);
    const fr = frame(j);
    samples.push({ s, c: [...c], ...fr, w: ctrl[j].w, h: ctrl[j].h, tag: ctrl[j].tag });
    if (i === ctrl.length) break;
    c = add(c, mul(fr.f, ctrl[i].ds));
    s += ctrl[i].ds;
    yaw -= ctrl[i].k * ctrl[i].ds;
  }
  return samples;
}

/** sample of a run at arclength s (nearest; samples are 4 mm apart) */
export const sampleAt = (run, s) => run[Math.max(0, Math.min(run.length - 1, Math.round(s / DS)))];
/** world point at (lateral x, height y) of the channel cross-section at arclength s */
export const runPoint = (run, s, x, y) => {
  const q = sampleAt(run, s);
  return add(q.c, add(mul(q.right, x), mul(q.up, y)));
};

/** inner cross-section (left rim → floor → right rim) as [x, y] points; fillet radius rf */
function profile(w, h, rf = 0.012) {
  rf = Math.min(rf, w / 2 - 0.002, h - 0.002);
  const pts = [];
  const hw = w / 2;
  pts.push([-hw, h], [-hw, h * 0.5 + rf * 0.5], [-hw, rf]);
  const arc = (cx, a0, a1) => {
    for (let i = 1; i < 6; i++) {
      const a = a0 + ((a1 - a0) * i) / 6;
      pts.push([cx + rf * Math.cos(a), rf + rf * Math.sin(a)]);
    }
  };
  arc(-hw + rf, Math.PI, Math.PI * 1.5);
  const nf = 8;
  for (let i = 0; i <= nf; i++) pts.push([-hw + rf + ((w - 2 * rf) * i) / nf, 0]);
  arc(hw - rf, Math.PI * 1.5, Math.PI * 2);
  pts.push([hw, rf], [hw, h * 0.5 + rf * 0.5], [hw, h]);
  return pts;
}
const PROFILE_N = profile(0.08, 0.03).length;

/** collision surface of a run: inner U only, triangles facing into the channel */
export function runSurface(run) {
  const P = PROFILE_N;
  const positions = new Float32Array(run.length * P * 3);
  run.forEach((q, i) => {
    profile(q.w, q.h).forEach(([x, y], j) => {
      const p = add(q.c, add(mul(q.right, x), mul(q.up, y)));
      positions.set(p, (i * P + j) * 3);
    });
  });
  const idx = [];
  for (let i = 0; i < run.length - 1; i++)
    for (let j = 0; j < P - 1; j++) {
      const a = i * P + j;
      const b = a + P;
      const c = a + 1;
      const d = b + 1;
      idx.push(a, c, b, c, d, b);
    }
  return { positions, indices: new Uint32Array(idx) };
}

/**
 * visual channel: inner surface, outer shell (inner offset by `thick`), rim lips and both end faces.
 * Returns { positions, uvs, indices } (normals: computeVertexNormals; strips have their own vertices).
 */
export function runVisual(run, thick = 0.006) {
  const P = PROFILE_N;
  const pos = [];
  const uv = [];
  const idx = [];
  const prof = run.map((q) => {
    const pin = profile(q.w, q.h);
    // outward offset (2D normal away from the channel interior)
    const out = pin.map((p, j) => {
      const a = pin[Math.max(0, j - 1)];
      const b = pin[Math.min(P - 1, j + 1)];
      let nx = b[1] - a[1];
      let ny = -(b[0] - a[0]);
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l; // left-hand normal of a left→right walk = pointing down/outward
      return [p[0] + nx * thick, p[1] + ny * thick];
    });
    return { pin, out };
  });
  const world = (q, [x, y]) => add(q.c, add(mul(q.right, x), mul(q.up, y)));
  // strip along the run: get(i) → array of 2D points; flip – winding
  const strip = (get, flip, vScale = 1) => {
    const base = pos.length / 3;
    const n = get(0).length;
    run.forEach((q, i) => {
      let v = 0;
      const pts = get(i);
      pts.forEach((p, j) => {
        if (j) v += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]);
        pos.push(...world(q, p));
        uv.push(q.s * 2, v * vScale * 2);
      });
    });
    for (let i = 0; i < run.length - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j;
        const b = a + n;
        const c = a + 1;
        const d = b + 1;
        if (flip) idx.push(a, b, c, c, b, d);
        else idx.push(a, c, b, c, d, b);
      }
  };
  strip((i) => prof[i].pin, false);
  strip((i) => prof[i].out, true);
  strip((i) => [prof[i].pin[0], prof[i].out[0]], true);
  strip((i) => [prof[i].pin[P - 1], prof[i].out[P - 1]], false);
  // end faces
  const face = (i, flip) => {
    const q = run[i];
    const base = pos.length / 3;
    for (let j = 0; j < P; j++) {
      pos.push(...world(q, prof[i].pin[j]), ...world(q, prof[i].out[j]));
      uv.push(prof[i].pin[j][0] * 2, prof[i].pin[j][1] * 2, prof[i].out[j][0] * 2, prof[i].out[j][1] * 2);
    }
    for (let j = 0; j < P - 1; j++) {
      const a = base + 2 * j;
      if (flip) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      else idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
  };
  face(0, false);
  face(run.length - 1, true);
  return { positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: new Uint32Array(idx) };
}

// ---------------------------------------------------------------- vortex funnel
/** funnel height below the rim at radius r: y = -k (1/r − 1/R), steeper cone inside rc */
export function funnelShape({ R, rh, rc, k }) {
  const yc = -k * (1 / rc - 1 / R);
  const slopeC = k / (rc * rc); // continue the slope at rc linearly (a cone) down to the hole
  return (r) => (r >= rc ? -k * (1 / r - 1 / R) : yc - slopeC * (rc - r) * 1.6);
}

/** funnel surface + rim wall + drop tube as one triangle soup with inward/upward faces */
export function funnelSurface(F, { segments = 128, rings = 44 } = {}) {
  const y = funnelShape(F);
  const { center: C, R, rh, wall, tube } = F;
  const rs = [];
  rs.push({ r: R, y: wall }); // rim wall top
  rs.push({ r: R, y: 0 });
  for (let i = 1; i <= rings; i++) {
    const u = i / rings;
    const r = R - (R - rh) * (1 - (1 - u) * (1 - u)); // rings denser towards the hole (steeper there)
    rs.push({ r, y: y(r) });
  }
  // the drop tube below the hole
  const yh = y(rh);
  for (let i = 1; i <= 6; i++) rs.push({ r: rh, y: yh - (tube * i) / 6 });
  return lathe(C, rs, segments);
}

/** surface of revolution around a vertical axis at C; rs = [{ r, y }] top → bottom; faces point into the axis/up */
export function lathe(C, rs, segments, { outward = false } = {}) {
  const positions = new Float32Array(rs.length * segments * 3);
  rs.forEach(({ r, y }, i) => {
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      positions.set([C[0] + r * Math.cos(a), C[1] + y, C[2] + r * Math.sin(a)], (i * segments + j) * 3);
    }
  });
  const idx = [];
  const P = (i, j) => [positions[(i * segments + j) * 3], positions[(i * segments + j) * 3 + 1], positions[(i * segments + j) * 3 + 2]];
  for (let i = 0; i < rs.length - 1; i++)
    for (let j = 0; j < segments; j++) {
      const j1 = (j + 1) % segments;
      const a = i * segments + j;
      const b = i * segments + j1;
      const c = (i + 1) * segments + j;
      const d = (i + 1) * segments + j1;
      // winding chosen from the hint: towards the axis, a bit above
      for (const [p, q, s] of [
        [a, b, c],
        [b, d, c],
      ]) {
        const pa = P(Math.floor(p / segments), p % segments);
        const pb = P(Math.floor(q / segments), q % segments);
        const pc = P(Math.floor(s / segments), s % segments);
        const n = cross(sub(pb, pa), sub(pc, pa));
        const mid = mul(add(add(pa, pb), pc), 1 / 3);
        let hint = sub([C[0], mid[1] + 0.03, C[2]], mid);
        if (outward) hint = mul(hint, -1);
        if (dot(n, hint) >= 0) idx.push(p, q, s);
        else idx.push(p, s, q);
      }
    }
  return { positions, indices: new Uint32Array(idx) };
}

// ---------------------------------------------------------------- the course
/** a box: centre, half extents, quaternion [x,y,z,w] (from a run frame) */
function boxOn(run, s, { x = 0, y, half, kind = 'wood', id }) {
  const q = sampleAt(run, s);
  const pos = add(q.c, add(mul(q.right, x), mul(q.up, y)));
  return { id, kind, pos, half, quat: basisQuat(q.f, q.up, q.right), frame: { f: q.f, up: q.up, right: q.right } };
}

export function buildCourse() {
  // ---- run A: start → narrowing straight → two hairpins → pegboard → bend → over the funnel
  const A = buildRun([0, 1.6, 0], 0, [
    { len: 0.26, slope: 3, w: 0.17, h: 0.035, tag: 'start' },
    { len: 0.9, slope: 7, w1: 0.075 },
    { len: 0.15, slope: 6, h: 0.04 },
    { turn: 180, r: 0.22, slope: 4, bank: 16, tag: 'hairpin1' },
    { len: 0.85, slope: 6 },
    { turn: -180, r: 0.22, slope: 4, bank: 16, tag: 'hairpin2' },
    { len: 0.2, slope: 6, w1: 0.26 },
    { len: 0.6, slope: 20, tag: 'pegboard' },
    { len: 0.22, slope: 9, w1: 0.075 },
    { len: 0.1, slope: 5 },
    { turn: 90, r: 0.3, slope: 4, bank: 14 },
    { len: 0.45, slope: 4, tag: 'toFunnel' },
  ]);

  // pegboard pins: staggered rows across the steep part
  const pins = [];
  const pegStart = A.findIndex((q) => q.tag === 'pegboard');
  const pegEnd = A.findLastIndex((q) => q.tag === 'pegboard');
  const s0 = A[pegStart].s + 0.07;
  const s1 = A[pegEnd].s - 0.07;
  const rows = 8;
  for (let i = 0; i < rows; i++) {
    const s = s0 + ((s1 - s0) * i) / (rows - 1);
    const q = sampleAt(A, s);
    const n = i % 2 ? 5 : 4;
    const gap = 0.052;
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * gap;
      if (Math.abs(x) > q.w / 2 - 0.02) continue;
      const pos = add(q.c, add(mul(q.right, x), mul(q.up, 0.012)));
      pins.push({ pos, quat: basisQuat(q.right, q.up, mul(q.f, -1)), r: 0.0032, hh: 0.012, kind: 'metal' });
    }
  }

  // ---- vortex funnel: the run ends tangentially inside the rim, a bit above the rim wall
  const endA = A[A.length - 1];
  const F = { R: 0.24, rh: 0.02, rc: 0.06, k: 0.015, wall: 0.035, tube: 0.12 };
  const rEntry = F.R - 0.035;
  const leftA = mul(endA.right, -1);
  const horiz = norm([leftA[0], 0, leftA[2]]);
  F.center = [endA.c[0] + horiz[0] * rEntry, endA.c[1] - F.wall - 0.012, endA.c[2] + horiz[2] * rEntry];
  const fy = funnelShape(F);
  const funnelBottom = F.center[1] + fy(F.rh) - F.tube;

  // ---- run B: from under the funnel, S-bends, the finish straight against the end stop
  const startB = [F.center[0], funnelBottom - 0.03, F.center[2]];
  // first piece heads away from the funnel's own run (continue roughly the same way as A ended)
  const yawB = Math.atan2(endA.f[2], endA.f[0]) + Math.PI / 2;
  const B = buildRun(add(startB, [-Math.cos(yawB) * 0.042, 0, -Math.sin(yawB) * 0.042]), yawB, [
    { len: 0.12, slope: 5, w: 0.075, h: 0.07, tag: 'catch' },
    { len: 0.23, slope: 7, h: 0.04 },
    { turn: -70, r: 0.32, slope: 4, bank: 14 },
    { turn: 140, r: 0.32, slope: 4, bank: 14 },
    { turn: -70, r: 0.32, slope: 4, bank: 14 },
    { len: 0.3, slope: 3, w1: 0.05 },
    { len: 0.9, slope: 2, tag: 'finish' },
  ]);
  const finishS = B[B.findIndex((q) => q.tag === 'finish')].s + 0.15;

  const boxes = [
    boxOn(A, 0.004, { y: 0.03, half: [0.004, 0.03, A[0].w / 2], id: 'capA' }),
    boxOn(A, 0.205, { y: 0.024, half: [0.004, 0.024, A[0].w / 2 - 0.001], id: 'gate' }),
    boxOn(B, 0.004, { y: 0.06, half: [0.004, 0.06, B[0].w / 2], id: 'capB' }),
    boxOn(B, B.at(-1).s - 0.004, { y: 0.03, half: [0.004, 0.03, B.at(-1).w / 2], id: 'stopB' }),
  ];

  // marbles in a loose row behind the gate (small deterministic jitter)
  const balls = MARBLES.map((m, i) => {
    const x = (i - (MARBLES.length - 1) / 2) * 0.026 + Math.sin(i * 12.9898) * 0.002;
    const s = 0.165 - ((i * 7) % 3) * 0.004;
    return { ...m, pos: runPoint(A, s, x, BALL_R + 0.0005) };
  });

  return {
    runs: { A, B },
    pins,
    funnel: F,
    boxes,
    balls,
    finish: { run: 'B', s: finishS },
    floorY: funnelBottom - 0.35,
  };
}

/** gate offset along its up vector at time t (kinematic) */
export function gateLift(t) {
  const u = Math.min(1, Math.max(0, (t - GATE.open) / GATE.dur));
  return GATE.lift * u * u * (3 - 2 * u);
}
