// Marble Run – physics bake: simulates the marbles once with Rapier (rigid bodies, real sizes and materials,
// 960 steps/s, CCD) on the course from ../track.js, records every marble at 120 fps and synthesises the sound
// (clacks, knocks, pings, rolling) from the contacts. The video only plays the recording back, so scrubbing,
// pause and rendering always show the same race.
//
//   node src/teledyski/marble-run/narzedzia/bake.mjs [--max 90] [--no-audio] [--out file.json]
//
// Writes dane/symulacja.json (positions/rotations, finish order, impacts) and public/assets/marble-run/marble-run.mp3.
import R from '@dimforge/rapier3d-compat';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCourse, runSurface, funnelSurface, gateLift, BALL_R, GATE, sampleAt, vec } from '../track.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const MAX_T = +opt('max', 90);
const OUT = opt('out', path.join(HERE, '../dane/symulacja.json'));
const AUDIO = !args.includes('--no-audio');

const STEPS = 960; // physics steps per second
const FPS = 120; // recorded frames per second
const DT = 1 / STEPS;
const PER_FRAME = STEPS / FPS;

// materials: friction, restitution (combine: restitution Min → glass-glass 0.9, glass-wood 0.5…)
const MAT = {
  glass: { friction: 0.35, restitution: 0.9 },
  wood: { friction: 0.55, restitution: 0.5 },
  metal: { friction: 0.25, restitution: 0.65 },
  plastic: { friction: 0.4, restitution: 0.55 },
};
const DENSITY = 2500; // glass, kg/m³

await R.init();
const course = buildCourse();
const world = new R.World({ x: 0, y: -9.81, z: 0 });
world.timestep = DT;
world.lengthUnit = 0.05; // tolerances for a centimetre-scale world
const info = new Map(); // collider handle → { kind, ball? }

function addFixed(desc, kind) {
  const m = MAT[kind];
  desc.setFriction(m.friction).setRestitution(m.restitution).setRestitutionCombineRule(R.CoefficientCombineRule.Min);
  const c = world.createCollider(desc);
  info.set(c.handle, { kind });
  return c;
}
const trimesh = (s) => R.ColliderDesc.trimesh(s.positions, s.indices, R.TriMeshFlags.FIX_INTERNAL_EDGES);

for (const run of Object.values(course.runs)) addFixed(trimesh(runSurface(run)), 'wood');
addFixed(trimesh(funnelSurface(course.funnel)), 'plastic');
for (const p of course.pins) {
  const [x, y, z, w] = p.quat;
  addFixed(R.ColliderDesc.cylinder(p.hh, p.r).setTranslation(...p.pos).setRotation({ x, y, z, w }), 'metal');
}
let gate = null;
for (const b of course.boxes) {
  const [x, y, z, w] = b.quat;
  const desc = R.ColliderDesc.cuboid(...b.half).setRotation({ x, y, z, w });
  if (b.id === 'gate') {
    const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...b.pos));
    const m = MAT.wood;
    desc.setFriction(m.friction).setRestitution(m.restitution).setRestitutionCombineRule(R.CoefficientCombineRule.Min);
    const c = world.createCollider(desc, body);
    info.set(c.handle, { kind: 'wood' });
    gate = { body, box: b };
  } else addFixed(desc.setTranslation(...b.pos), 'wood');
}

const balls = course.balls.map((b, i) => {
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...b.pos)
      .setCcdEnabled(true)
      .setLinearDamping(0.04) // air + rolling resistance
      .setAngularDamping(0.25)
      .setCanSleep(false),
  );
  const m = MAT.glass;
  const c = world.createCollider(
    R.ColliderDesc.ball(BALL_R).setDensity(DENSITY).setFriction(m.friction).setRestitution(m.restitution).setRestitutionCombineRule(R.CoefficientCombineRule.Min),
    body,
  );
  info.set(c.handle, { kind: 'glass', ball: i });
  return { body, collider: c, mass: body.mass(), finish: null, lost: null, last: new Map() };
});
const N = balls.length;

// finish line: crossing the plane at finish.s of run B
const fq = sampleAt(course.runs.B, course.finish.s);

// ---------------------------------------------------------------- simulation
const pos = []; // per frame: N × [x,y,z]
const rot = []; // per frame: N × [x,y,z,w]
const roll = []; // per frame: N × [speed, surface code]  (0 = in the air)
const impacts = []; // { t, kind, v, ball, x }
const SURF = { wood: 1, plastic: 2, metal: 3, glass: 4 };
let t = 0;
let step = 0;
let doneAt = null;

const record = () => {
  const P = [];
  const Q = [];
  const L = [];
  for (const b of balls) {
    const p = b.body.translation();
    const q = b.body.rotation();
    const v = b.body.linvel();
    P.push(p.x, p.y, p.z);
    Q.push(q.x, q.y, q.z, q.w);
    let surf = 0;
    world.contactPairsWith(b.collider, (o) => {
      const k = info.get(o.handle)?.kind;
      if (k && k !== 'glass') world.contactPair(b.collider, o, (m) => m.numContacts() && (surf = SURF[k]));
    });
    L.push(Math.hypot(v.x, v.y, v.z), surf);
  }
  pos.push(P);
  rot.push(Q);
  roll.push(L);
};

record();
while (t < MAX_T) {
  if (gate) {
    const l = gateLift(t + DT);
    const [ux, uy, uz] = gate.box.frame.up;
    gate.body.setNextKinematicTranslation({ x: gate.box.pos[0] + ux * l, y: gate.box.pos[1] + uy * l, z: gate.box.pos[2] + uz * l });
  }
  world.step();
  step++;
  t = step * DT;

  // impacts: normal impulse per contact pair in this step → Δv; steady rolling is ~g·dt
  for (let i = 0; i < N; i++) {
    const b = balls[i];
    world.contactPairsWith(b.collider, (o) => {
      const oi = info.get(o.handle);
      if (!oi || (oi.ball != null && oi.ball < i)) return; // ball pairs once
      let J = 0;
      let nrm = null;
      world.contactPair(b.collider, o, (m) => {
        for (let k = 0; k < m.numContacts(); k++) J += m.contactImpulse(k);
        nrm = m.normal();
      });
      const mass = oi.ball != null ? (b.mass * balls[oi.ball].mass) / (b.mass + balls[oi.ball].mass) : b.mass;
      const dv = J / mass;
      const key = o.handle;
      const last = b.last.get(key) ?? -1;
      if (dv > 0.03 && t - last > 0.02 && t > 0.3) {
        const p = b.body.translation();
        impacts.push({ t: +t.toFixed(4), kind: oi.kind === 'glass' ? 'glass' : oi.kind, v: +dv.toFixed(3), ball: i, other: oi.ball ?? null, x: +p.x.toFixed(3), z: +p.z.toFixed(3) });
      }
      if (dv > 0.012) b.last.set(key, t);
    });
  }

  // finish / lost
  for (const b of balls) {
    const p = b.body.translation();
    if (b.finish == null && b.lost == null) {
      const d = vec.sub([p.x, p.y, p.z], fq.c);
      if (vec.dot(d, fq.f) > 0 && Math.hypot(...d) < 0.12) b.finish = t;
      if (p.y < course.floorY - 0.05) {
        b.lost = t;
        b.body.setEnabled(false); // stays where it fell (out of the picture)
      }
      if (b.lost === t) console.log(`  lost: ${course.balls[balls.indexOf(b)].name} at ${t.toFixed(2)} s, last seen above floor`);
    }
  }
  if (doneAt == null && balls.every((b) => b.finish != null || b.lost != null)) doneAt = t;
  if (step % PER_FRAME === 0) record();
  if (doneAt != null && t > doneAt + 3.5) break;
}

// ---------------------------------------------------------------- report
const order = balls
  .map((b, i) => ({ i, name: course.balls[i].name, finish: b.finish, lost: b.lost }))
  .sort((a, b) => (a.finish ?? 1e9) - (b.finish ?? 1e9));
console.log(`simulated ${t.toFixed(2)} s (${pos.length} frames), impacts: ${impacts.length}`);
for (const o of order) console.log(`  ${o.name.padEnd(7)} ${o.finish != null ? `finish ${o.finish.toFixed(2)} s` : o.lost != null ? `LOST at ${o.lost.toFixed(2)} s` : 'did not finish'}`);
const counts = impacts.reduce((m, e) => ((m[e.kind] = (m[e.kind] ?? 0) + 1), m), {});
console.log('  impacts by kind:', counts);

// ---------------------------------------------------------------- write the recording (int16, base64)
const SCALE = 4000; // 0.25 mm
const posI = new Int16Array(pos.length * N * 3);
const rotI = new Int16Array(rot.length * N * 4);
pos.forEach((P, f) => P.forEach((v, k) => (posI[f * N * 3 + k] = Math.round(v * SCALE))));
rot.forEach((Q, f) => Q.forEach((v, k) => (rotI[f * N * 4 + k] = Math.round(v * 32767))));
const b64 = (a) => Buffer.from(a.buffer).toString('base64');
const duration = Math.ceil(t * 10) / 10;
await writeFile(
  OUT,
  JSON.stringify({
    fps: FPS,
    frames: pos.length,
    duration,
    balls: N,
    gate: GATE,
    finish: order.map((o) => ({ ball: o.i, t: o.finish != null ? +o.finish.toFixed(3) : null })),
    posScale: SCALE,
    pos: b64(posI),
    rot: b64(rotI),
  }) + '\n',
);
console.log(`→ ${path.relative(ROOT, OUT)} (${((posI.byteLength + rotI.byteLength) / 1024).toFixed(0)} kB raw)`);

// ---------------------------------------------------------------- sound
if (AUDIO) {
  const SR = 48000;
  const n = Math.ceil(duration * SR);
  const Lch = new Float32Array(n);
  const Rch = new Float32Array(n);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // listener ≈ middle of the marbles (the camera follows them): pan by x offset from the centre at that time
  const centreAt = (tt) => {
    const f = Math.min(pos.length - 1, Math.max(0, Math.round(tt * FPS)));
    let x = 0;
    for (let i = 0; i < N; i++) x += pos[f][i * 3];
    return x / N;
  };
  const put = (i, s, pan) => {
    if (i < 0 || i >= n) return;
    Lch[i] += s * Math.cos(((pan + 1) * Math.PI) / 4);
    Rch[i] += s * Math.sin(((pan + 1) * Math.PI) / 4);
  };

  // modal impact: a few damped sines + a short noise click
  const MODES = {
    glass: { f: [3400, 6100, 9300, 12800], d: [0.03, 0.02, 0.012, 0.008], g: [1, 0.75, 0.5, 0.3], click: 0.6, gain: 0.55 },
    wood: { f: [820, 1650, 2700, 4100], d: [0.022, 0.014, 0.009, 0.006], g: [1, 0.55, 0.35, 0.2], click: 0.9, gain: 0.5, thump: 190 },
    metal: { f: [2550, 4180, 7350, 10100], d: [0.35, 0.22, 0.12, 0.07], g: [1, 0.6, 0.4, 0.2], click: 0.5, gain: 0.32 },
    plastic: { f: [1250, 2480, 4600], d: [0.02, 0.013, 0.008], g: [1, 0.6, 0.3], click: 0.8, gain: 0.45 },
  };
  for (const e of impacts) {
    const M = MODES[e.kind] ?? MODES.wood;
    const amp = M.gain * Math.min(1.2, Math.pow(e.v / 0.6, 0.85));
    const pan = Math.max(-0.8, Math.min(0.8, (e.x - centreAt(e.t)) * 2.5));
    const i0 = Math.round(e.t * SR);
    const fj = 1 + (rnd() - 0.5) * 0.1;
    const len = Math.round(Math.max(...M.d) * 6 * SR);
    for (let k = 0; k < len; k++) {
      const tt = k / SR;
      let s = 0;
      for (let m = 0; m < M.f.length; m++) s += M.g[m] * Math.exp(-tt / M.d[m]) * Math.sin(2 * Math.PI * M.f[m] * fj * tt + m);
      if (M.thump) s += 0.8 * Math.exp(-tt / 0.012) * Math.sin(2 * Math.PI * M.thump * tt);
      if (k < 48) s += M.click * (rnd() * 2 - 1) * (1 - k / 48);
      put(i0 + k, amp * s * 0.35, pan);
    }
  }

  // rolling: band-passed noise whose brightness and loudness follow the speed, wobbling with the rotation
  for (let b = 0; b < N; b++) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    let lp = 0;
    let phase = 0;
    let env = 0;
    let o1 = 0;
    let o2 = 0;
    for (let i = 0; i < n; i++) {
      const ff = (i / SR) * FPS;
      const f0 = Math.min(roll.length - 1, Math.floor(ff));
      const f1 = Math.min(roll.length - 1, f0 + 1);
      const u = ff - f0;
      const v = roll[f0][b * 2] * (1 - u) + roll[f1][b * 2] * u;
      const surf = roll[f0][b * 2 + 1];
      const target = surf === 1 || surf === 2 ? Math.min(1, Math.pow(v / 1.2, 1.3)) : 0;
      env += (target - env) * (target > env ? 0.004 : 0.0015);
      if (env < 1e-4 && target === 0) continue;
      const fc = (surf === 2 ? 900 : 380) + 700 * Math.min(2, v);
      const q = surf === 2 ? 3 : 1.4;
      const w0 = (2 * Math.PI * fc) / SR;
      const alpha = Math.sin(w0) / (2 * q);
      const a0 = 1 + alpha;
      const noise = rnd() * 2 - 1;
      const y = ((alpha * noise - alpha * x2) - -2 * Math.cos(w0) * y1 - (1 - alpha) * y2) / a0;
      x2 = x1;
      x1 = noise;
      y2 = y1;
      y1 = y;
      lp += (noise - lp) * 0.012; // low rumble
      phase += (v / (2 * Math.PI * BALL_R)) / SR;
      const wob = 1 + 0.35 * Math.sin(2 * Math.PI * phase);
      // two one-pole low-passes (~2.5 kHz) take the hiss off the band-pass skirts
      o1 += (0.22 * y + 1.6 * lp - o1) * 0.28;
      o2 += (o1 - o2) * 0.28;
      const s = env * wob * o2 * 0.8;
      const xb = pos[f0][b * 3];
      put(i, s * 0.5, Math.max(-0.7, Math.min(0.7, (xb - centreAt(i / SR)) * 2.5)));
    }
  }

  // small room: Freeverb-ish combs + allpasses, a little wet
  const reverb = (inp) => {
    const out = new Float32Array(n);
    const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round(d * 1.09)), i: 0, f: 0 }));
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (const c of combs) {
        const y = c.buf[c.i];
        c.f = y * 0.75 + c.f * 0.25;
        c.buf[c.i] = inp[i] * 0.015 + c.f * 0.72;
        c.i = (c.i + 1) % c.buf.length;
        s += y;
      }
      out[i] = s;
    }
    for (const d of [556, 441, 341]) {
      const buf = new Float32Array(d);
      let k = 0;
      for (let i = 0; i < n; i++) {
        const b = buf[k];
        const y = -out[i] + b;
        buf[k] = out[i] + b * 0.5;
        k = (k + 1) % d;
        out[i] = y;
      }
    }
    return out;
  };
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) mono[i] = (Lch[i] + Rch[i]) * 0.5;
  const wet = reverb(mono);
  let peak = 1e-9;
  for (let i = 0; i < n; i++) {
    Lch[i] += wet[i] * 0.9;
    Rch[i] += wet[i] * 0.9;
    peak = Math.max(peak, Math.abs(Lch[i]), Math.abs(Rch[i]));
  }
  const g = 0.9 / peak;
  const wav = Buffer.alloc(44 + n * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 4, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 4, 40);
  const sat = (v) => Math.tanh(v * 1.2) / Math.tanh(1.2);
  for (let i = 0; i < n; i++) {
    wav.writeInt16LE(Math.round(sat(Lch[i] * g) * 32000), 44 + i * 4);
    wav.writeInt16LE(Math.round(sat(Rch[i] * g) * 32000), 46 + i * 4);
  }
  const dir = path.join(ROOT, 'public/assets/marble-run');
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, 'marble-run.wav');
  await writeFile(tmp, wav);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '192k', path.join(dir, 'marble-run.mp3')]);
  await rm(tmp);
  console.log(`→ public/assets/marble-run/marble-run.mp3 (${duration} s, peak gain ${g.toFixed(2)})`);
}
