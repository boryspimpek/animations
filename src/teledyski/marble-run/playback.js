// Marble Run – playback of the baked physics (dane/symulacja.json from narzedzia/bake.mjs): marble i at time t,
// interpolated between the recorded frames (120 fps; positions lerped, rotations slerped). Before 0 – the first
// frame, after the end – the last one.
import SIM from './dane/symulacja.json';

const bytes = (b64) => {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return new Int16Array(out.buffer);
};
const POS = bytes(SIM.pos);
const ROT = bytes(SIM.rot);
export const N = SIM.balls;
export const FPS = SIM.fps;
export const FRAMES = SIM.frames;
export const DURATION = SIM.duration;
export const FINISH = SIM.finish; // [{ ball, t }] in finishing order
export { SIM };

/** recorded position of marble i in frame f → out [x,y,z] */
export function framePos(i, f, out) {
  const k = (Math.max(0, Math.min(FRAMES - 1, f)) * N + i) * 3;
  out[0] = POS[k] / SIM.posScale;
  out[1] = POS[k + 1] / SIM.posScale;
  out[2] = POS[k + 2] / SIM.posScale;
  return out;
}

export function createPlayback(THREE) {
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const quat = (i, f, q) => {
    const k = (Math.max(0, Math.min(FRAMES - 1, f)) * N + i) * 4;
    return q.set(ROT[k] / 32767, ROT[k + 1] / 32767, ROT[k + 2] / 32767, ROT[k + 3] / 32767).normalize();
  };
  return {
    /** marble i at time t → sets position (Vector3) and quaternion */
    at(i, t, position, quaternion) {
      const x = Math.max(0, Math.min(FRAMES - 1, t * FPS));
      const f = Math.floor(x);
      const u = x - f;
      framePos(i, f, a);
      framePos(i, f + 1, b);
      position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      if (quaternion) quaternion.slerpQuaternions(quat(i, f, qa), quat(i, f + 1, qb), u);
    },
  };
}
