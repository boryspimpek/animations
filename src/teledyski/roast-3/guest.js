// The guest, Helpy: a smart speaker sitting on the sofa – a dark plastic foot, a knitted fabric sleeve, a hard dark top
// cap (buttons and microphone holes on top, the "helpy" wordmark in front) with a light ring under it, and a power cord
// running across the cushion into the gap between the seat cushions – with two short rubber-hose legs sticking out from
// under it (Fix That style) that do not reach the floor. No face: a light
// glows softly through the fabric (no physical screen) – a soft band that swells with its voice and slides round the
// body towards whoever it pays attention to (the body itself barely turns); a dot runs to and fro
// while it "thinks" and the light ring round the top spins; while it plays his ex the light turns pink; at the end it
// celebrates (the ring runs through the colours, legs kick). The "I'm fine" special (twice): it freezes, legs together,
// the light turns to look straight ahead (into the lens); a wisp of cartoon smoke rises from its top – the second time
// thick smoke, sparks and a flickering light. Body and legs show the mood: bobbing with the voice (and
// its own laughs between the lines), swinging legs, crossed legs while listening, little hops when the house laughs.
// All from t.
import { makeHose } from './hose.js';
import { voice } from './muzyka.js';
import { clamp, rng, FONT } from './wspolne.js';

export const GUEST = {
  r: 0.36, // [m] radius
  h: 1.08, // [m] height
  fabric: 0xcdd0d8,
  cap: 0x23262d,
  glow: 0x5fd0ff, // the light through the fabric
  ex: 0xff4fa3, // while it plays his ex
  legs: 0x24262d,
  shoes: 0xf4f2ee,
  soles: 0x3a7bd5,
  cord: 0xe4e6ea, // the power cord
  glowK: 1, // glow strength
  swing: 1, // how much the legs swing
  smoke: 1, // "I'm fine": how much smoke (0 = none)
  smokeCol: 0xb3b5bd,
};

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export function createGuest(THREE, kit, { anchor, talk, hostAnchor, P = GUEST }) {
  const { mk, toon, canvasTex, olMat } = kit;
  const R = P.r;
  const H = P.h;
  const root = new THREE.Group(); // in the sofa seat (anchor), faces the sofa's front (+z)
  anchor.add(root);
  const body = new THREE.Group();
  root.add(body);

  // ------------------------------------------------------------ the device: dark plastic foot, fabric sleeve, hard top cap
  // with a light ring under it (a translucent strip between the fabric and the cap), buttons on top, a wordmark on the cap
  const FOOT = 0.055; // dark plastic base under the fabric
  const CAP = 0.11; // hard top cap
  const FAB = H - CAP - FOOT; // fabric height
  // knit fabric: rows of V stitches, heathered (a few darker and lighter threads), the light comes through the gaps
  const rnd = rng(31);
  const knit = canvasTex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#8e8e92';
      g.fillRect(0, 0, w, h);
      g.lineCap = 'round';
      g.lineWidth = 4.2;
      for (let y = 0; y < h; y += 16)
        for (let x = 0; x < w; x += 16) {
          const r = rnd();
          const l = r < 0.05 ? 188 : r > 0.95 ? 246 : 214 + Math.round(rnd() * 16);
          g.strokeStyle = `rgb(${l},${l},${l + 2})`;
          g.beginPath();
          g.moveTo(x + 3, y + 2);
          g.lineTo(x + 8, y + 13);
          g.moveTo(x + 13, y + 2);
          g.lineTo(x + 8, y + 13);
          g.stroke();
        }
    },
    [14, 5],
  );
  // fabric sleeve: rolls out of the foot, straight up, tucked under the cap; v = height (even rows)
  const prof = [];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    prof.push([R - 0.025 + Math.sin(a) * 0.025, FOOT + 0.025 - Math.cos(a) * 0.025]);
  }
  for (let i = 1; i <= 16; i++) prof.push([R, FOOT + 0.025 + ((FAB - 0.025) * i) / 16]);
  prof.push([R - 0.006, H - CAP + 0.004]);
  const bodyGeo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 96);
  {
    const pos = bodyGeo.attributes.position;
    const uv = bodyGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - FOOT) / FAB);
  }
  const fabric = toon(P.fabric, knit);
  const RING_Y = H - CAP; // the light ring, between the fabric and the cap
  const U = {
    uCol: { value: new THREE.Color(P.glow) },
    uBand: { value: 0 },
    uLen: { value: 0.1 },
    uY: { value: H * 0.6 },
    uScan: { value: 0 },
    uScanK: { value: 0 },
    uR: { value: R },
    uAng: { value: 0 }, // where on the body the light is (0 = the body's front)
    uRingY: { value: RING_Y },
    uRing: { value: 0.2 },
    uSpin: { value: 0 },
    uSpinK: { value: 0 },
  };
  fabric.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vObj;
uniform vec3 uCol; uniform float uBand, uLen, uY, uScan, uScanK, uR, uAng, uRingY, uRing, uSpin, uSpinK;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float a0 = atan(vObj.x, vObj.z);
  float ang = mod(a0 - uAng + 3.14159265, 6.2831853) - 3.14159265; // 0 = where the light faces
  float s = ang * uR;                          // arc length [m]
  float dy = vObj.y - uY;
  float front = smoothstep(1.7, 1.1, abs(ang)); // only on the facing half
  // the band (a pill), soft as through cloth, with a wide halo
  vec2 q = vec2(max(abs(s) - uLen, 0.0), dy);
  float d = length(q);
  float band = (1.0 - smoothstep(0.012, 0.06, d)) + 0.35 * exp(-d * d / 0.012);
  // thinking: a dot running to and fro
  vec2 q2 = vec2(s - uScan * 0.17, dy);
  float dot2 = (1.0 - smoothstep(0.012, 0.05, length(q2))) + 0.3 * exp(-dot(q2, q2) / 0.006);
  // the light ring above spills onto the fabric just under it (the spinning head too)
  float rl = exp(-pow(uRingY - vObj.y, 2.0) / 0.0016);
  float tail = mod(uSpin - a0 + 6.2831853, 6.2831853);
  float ring = 0.55 * rl * (uRing + uSpinK * 1.8 * exp(-tail * 1.4));
  float knit = texture2D(map, vMapUv).r;        // light threads in front, the light comes through the gaps
  float through = 0.55 + 0.7 * (1.0 - knit);
  vec3 g = uCol * (band * uBand + dot2 * uScanK) * front;
  g += uCol * ring;
  totalEmissiveRadiance += g * through;
}`,
      );
  };
  mk(bodyGeo, fabric, body, null, 0.02);
  // the foot: dark plastic, a little narrower than the fabric
  const capMat = toon(P.cap);
  mk(new THREE.CylinderGeometry(R - 0.012, R - 0.03, FOOT + 0.006, 64), capMat, body, [0, (FOOT + 0.006) / 2, 0], 0.012);
  // the cap: flush with the fabric, a soft bevel round the top
  const BEV = 0.03;
  const capProf = [
    [R - 0.004, H - CAP],
    [R, H - CAP + 0.004],
  ];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    capProf.push([R - BEV + Math.cos(a) * BEV, H - BEV + Math.sin(a) * BEV]);
  }
  capProf.push([0, H]);
  mk(new THREE.LatheGeometry(capProf.map(([x, y]) => new THREE.Vector2(x, y)), 96), capMat, body, null, 0.02);
  // the light ring: a translucent strip at the cap's lower edge – dark plastic when off, the light's colour when on;
  // spins with a bright head while it thinks (same uniforms as the fabric)
  const ringMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uBase: { value: new THREE.Color(P.cap).multiplyScalar(0.55) } },
    vertexShader: /* glsl */ `varying vec3 vObj; void main(){ vObj = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uCol, uBase; uniform float uRing, uSpin, uSpinK; varying vec3 vObj;
void main(){
  float a0 = atan(vObj.x, vObj.z);
  float tail = mod(uSpin - a0 + 6.2831853, 6.2831853);
  float k = uRing + uSpinK * 1.8 * exp(-tail * 1.4);
  gl_FragColor = vec4(uBase + uCol * k, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0015, R + 0.0015, 0.016, 96, 1, true), ringMat);
  ring.position.y = RING_Y + 0.006;
  body.add(ring);
  // top: buttons (action dot, mic off, volume − / +) and a ring of microphone holes, seen from above
  const topTex = canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#' + new THREE.Color(P.cap).getHexString();
    g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(255,255,255,.05)';
    g.beginPath();
    g.arc(c, c, c * 0.9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,.6)'; // microphone holes
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      g.beginPath();
      g.arc(c + Math.cos(a) * c * 0.74, c + Math.sin(a) * c * 0.74, 5, 0, Math.PI * 2);
      g.fill();
    }
    const btn = (x, y, icon) => {
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath();
      g.arc(x, y, 44, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = g.fillStyle = '#a7adb8';
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      if (icon === 'dot') g.arc(x, y, 11, 0, Math.PI * 2), g.fill();
      if (icon === '+' || icon === '-') g.moveTo(x - 18, y), g.lineTo(x + 18, y);
      if (icon === '+') g.moveTo(x, y - 18), g.lineTo(x, y + 18);
      if (icon === 'mic') g.arc(x, y, 20, 0, Math.PI * 2), g.moveTo(x - 20, y + 20), g.lineTo(x + 20, y - 20);
      if (icon !== 'dot') g.stroke();
    };
    btn(c, c + c * 0.42, 'dot'); // front (the canvas's bottom is the speaker's front)
    btn(c, c - c * 0.42, 'mic');
    btn(c - c * 0.42, c, '-');
    btn(c + c * 0.42, c, '+');
  });
  const topFace = new THREE.Mesh(new THREE.CircleGeometry(R - BEV, 64), toon(0xffffff, topTex));
  topFace.rotation.x = -Math.PI / 2;
  topFace.position.y = H + 0.0008;
  topFace.receiveShadow = true;
  body.add(topFace);
  // wordmark on the front of the cap
  const MARK = 0.6; // [rad] how wide the decal is
  const markTex = canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#b4bac5';
    g.font = `600 78px ${FONT.chat}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('helpy', w / 2, h / 2 + 4);
  });
  const markMat = toon(0xffffff, markTex);
  Object.assign(markMat, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mark = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.001, R + 0.001, (MARK * R) / 4, 24, 1, true, -MARK / 2, MARK), markMat);
  mark.position.y = H - CAP + 0.004 + (H - BEV - (H - CAP + 0.004)) / 2;
  body.add(mark);

  // ------------------------------------------------------------ legs: short rubber hoses + cartoon shoes
  const legMat = toon(P.legs);
  const shoeMat = toon(P.shoes);
  const soleMat = toon(P.soles);
  const legs = [-1, 1].map((side) => {
    const hose = makeHose(THREE, 18, 10);
    const mesh = mk(hose.geo, legMat, root, null, 0.014);
    mesh.frustumCulled = false;
    const shoe = new THREE.Group();
    root.add(shoe);
    const toe = mk(new THREE.SphereGeometry(1, 18, 12), shoeMat, shoe, [0, 0.0, 0.06], 0.012);
    toe.scale.set(0.088, 0.066, 0.135);
    const sole = mk(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), soleMat, shoe, [0, -0.014, 0.06], 0.01);
    sole.scale.set(0.093, 0.04, 0.14);
    mk(new THREE.TorusGeometry(0.05, 0.016, 8, 18), shoeMat, shoe, [0, 0.03, -0.01], 0.008).rotation.x = Math.PI / 2; // cuff
    return { side, hose, shoe };
  });
  // ------------------------------------------------------------ power cord: out of the foot at the back, across the cushion
  // and down into the gap between the seat cushions (plugged in somewhere under the sofa). The first stretch follows the
  // body (a hose), the rest lies still. Anchor frame: the cushion top is at y ≈ 0.03, the cushions' gap at x = −guest.x.
  const cordMat = toon(P.cord);
  const CORD_R = 0.011;
  const cordHose = makeHose(THREE, 12, 8);
  const cordMesh = mk(cordHose.geo, cordMat, root, null, 0.006);
  cordMesh.frustumCulled = false;
  const GAP_X = -anchor.position.x;
  const cordAt = new THREE.Vector3(-0.42, 0.03 + CORD_R, -0.2); // where it starts lying still
  const cordRest = new THREE.CatmullRomCurve3(
    [cordAt.clone(), new THREE.Vector3(-0.52, 0.04, -0.13), new THREE.Vector3(GAP_X + 0.03, 0.036, -0.05), new THREE.Vector3(GAP_X, 0.0, -0.01), new THREE.Vector3(GAP_X, -0.12, 0.02)],
  );
  mk(new THREE.TubeGeometry(cordRest, 32, CORD_R, 8), cordMat, root, null, 0.006);
  const cordOut = new THREE.Vector3();
  const cordMid = new THREE.Vector3();
  const CORD_EXIT = new THREE.Vector3(-(R - 0.012) * 0.62, 0.042, -(R - 0.012) * 0.78); // back left of the foot (body frame)

  // ------------------------------------------------------------ "I'm fine": cartoon smoke puffs (and sparks) from the top
  const PUFFS = 40;
  const puffGeo = new THREE.SphereGeometry(1, 12, 8);
  const puffs = new THREE.InstancedMesh(puffGeo, toon(P.smokeCol), PUFFS);
  const puffOl = new THREE.InstancedMesh(puffGeo, olMat(0.1), PUFFS);
  puffOl.instanceMatrix = puffs.instanceMatrix;
  const SPARKS = 12;
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.55, 0.08), toneMapped: false }), SPARKS);
  for (const im of [puffs, puffOl, sparks]) {
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = false;
    root.add(im);
  }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const M4 = new THREE.Matrix4();
  const Q0 = new THREE.Quaternion();
  const pv = new THREE.Vector3();
  const ps = new THREE.Vector3();
  const topAt = new THREE.Vector3();
  const h1 = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  /** smoke and sparks at t (from the "I'm fine" windows – the first one small, the second one big) */
  function smoke(t) {
    let n = 0;
    let k = 0;
    topAt.set(0, H + 0.005, 0).applyMatrix4(body.matrix);
    for (const f of talk.fines) {
      const big = f.n > 0;
      if (P.smoke <= 0 || t < f.word - 0.1 || t > f.b + 2.5) continue;
      const gap = big ? 0.07 : 0.17; // a new puff every … s
      const until = big ? f.b - 0.2 : f.wordEnd + 0.25;
      const count = Math.floor((until - f.word) / gap);
      for (let i = 0; i < count && n < PUFFS; i++) {
        const b = f.word + i * gap + h1(i + 9 * f.n) * gap * 0.5;
        const life = 1.1 + 0.5 * h1(i * 3 + 1);
        const a = t - b;
        if (a < 0 || a >= life) continue;
        const u = a / life;
        const r = (0.032 + 0.022 * h1(i * 5 + 2)) * (big ? 2.1 : 1) * P.smoke * (0.55 + 0.9 * u) * Math.min(1, a / 0.18) * (1 - ease((u - 0.65) / 0.35));
        const side = (h1(i * 7 + 3) - 0.5) * (big ? 0.16 : 0.06);
        pv.set(topAt.x + side + Math.sin(a * 2.6 + i) * 0.05 * a, topAt.y + a * (big ? 0.55 : 0.38) + r * 0.6, topAt.z + (h1(i * 11 + 4) - 0.5) * 0.06);
        puffs.setMatrixAt(n++, M4.compose(pv, Q0, ps.setScalar(Math.max(0, r))));
      }
      if (!big) continue;
      // sparks: two bursts round the top seam as the "fiiiine" ends
      for (let j = 0; j < SPARKS && k < SPARKS; j++) {
        const b = f.wordEnd - 0.2 + (j < SPARKS / 2 ? 0 : 0.42) + h1(j * 13 + 5) * 0.06;
        const a = t - b;
        if (a < 0 || a > 0.55) continue;
        const th = h1(j * 17 + 6) * Math.PI * 2;
        const sp = 0.7 + 0.6 * h1(j * 19 + 7);
        const rr = R - 0.08;
        pv.set(topAt.x + Math.cos(th) * (rr + sp * a), topAt.y + (1.1 + 0.8 * h1(j * 23 + 8)) * a - 4.5 * a * a, topAt.z + Math.sin(th) * (rr + sp * a));
        sparks.setMatrixAt(k++, M4.compose(pv, Q0, ps.setScalar(0.022 * (1 - a / 0.55) * P.smoke)));
      }
    }
    for (let i = n; i < PUFFS; i++) puffs.setMatrixAt(i, ZERO);
    for (let i = k; i < SPARKS; i++) sparks.setMatrixAt(i, ZERO);
    puffs.instanceMatrix.needsUpdate = true;
    sparks.instanceMatrix.needsUpdate = true;
    puffs.material.color.set(P.smokeCol);
  }
  /** the light flickers as the second "fiiiine" ends (a short circuit) */
  function flicker(t) {
    const f = talk.fines[1];
    if (!f || P.smoke <= 0) return 1;
    const a = t - (f.wordEnd - 0.2);
    if (a < 0 || a > 0.75) return 1;
    return Math.sin(t * 61) + Math.sin(t * 23.7) > 0.3 ? 1 : 0.08;
  }

  const exCol = new THREE.Color();
  const hip = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const foot = new THREE.Vector3();
  const LEG_R = (u) => 0.05 - 0.008 * u;

  // where the host is, in the guest's (anchor) frame: the angle to turn towards him
  anchor.updateWorldMatrix(true, false);
  const hp = hostAnchor.getWorldPosition(new THREE.Vector3());
  anchor.worldToLocal(hp);
  const TO_HOST = Math.atan2(hp.x, hp.z);
  const BODY_YAW = TO_HOST * 0.12; // the body hardly turns – the light does
  /** where the light faces (angle in the anchor frame) at t */
  function lightAim(t) {
    const st = talk.at(t);
    if (st.fine > 0.5) return 0; // "I'm fine": straight ahead, into the lens
    if (st.outro > 0.5) return 0; // the applause: to the house
    if (st.speaker === 'host') return TO_HOST * 0.4; // listening to the host (he sits almost side-on to the sofa)
    if (st.woman > 0.3 || st.speaker === 'woman') return -0.1; // the woman in the audience
    if (st.speaker === 'guest') return TO_HOST * 0.12;
    return TO_HOST * 0.4;
  }

  // ------------------------------------------------------------ state → pose, light
  function apply(t) {
    const st = talk.at(t);
    const v = clamp(voice('guest', t) * 1.3, 0, 1); // its words and its own laughs / throat clearing between them
    const talking = st.speaker === 'guest';
    const ownLaugh = st.sound?.who === 'guest' && st.sound.kind === 'laugh' ? v : 0;
    const outro = st.outro;
    // pleased while the house claps (not while talking), kicking with joy at the end
    const happy = Math.max(st.laughing ? clamp(st.power, 0, 1.5) : 0, ownLaugh, outro * (0.7 + 0.3 * st.clap), talking ? 0 : 0.45 * st.clap);
    const ahem = st.sound?.who === 'guest' && st.sound.kind === 'sound' ? v : 0; // clearing its throat: a little jolt
    // facing: towards the host (a little open to the house), to the woman while she stands, front for the house
    // "I'm fine": frozen – no bobbing, straight ahead
    const still = 1 - st.fine;
    const yaw = BODY_YAW * (1 - st.woman) * still;
    let aim = 0;
    for (let i = 0; i < 8; i++) aim += lightAim(t - i * 0.07);
    U.uAng.value = aim / 8 - yaw;
    body.rotation.set((-0.04 * v - 0.06 * happy * Math.abs(Math.sin(t * 9)) + 0.08 * ahem) * still, yaw, Math.sin(t * 2.1) * 0.09 * st.think);
    body.position.y = (0.012 * v * Math.abs(Math.sin(t * 18)) + 0.05 * happy * Math.abs(Math.sin(t * 8.5)) + 0.004 * Math.sin(t * 1.7)) * still;
    body.scale.set(1 - 0.015 * v * still, 1 + 0.03 * v * still, 1 - 0.015 * v * still);

    // light
    const breath = 0.3 + 0.08 * Math.sin(t * 1.6);
    const band = (talking ? 0.6 + 1.4 * v : breath + 1.2 * ownLaugh + 0.5 * happy * Math.abs(Math.sin(t * 13))) * (1 - st.think);
    // "I'm fine": a calm, steady light that barely moves with the voice
    U.uBand.value = P.glowK * (band * still + (0.85 + 0.35 * v) * st.fine) * flicker(t);
    U.uLen.value = (talking ? 0.07 + 0.12 * v : 0.08 + 0.1 * ownLaugh) * still + 0.13 * st.fine;
    U.uScan.value = Math.sin(t * 5.5);
    U.uScanK.value = st.think * P.glowK * 1.2;
    // colour: its own light, pink while it plays his ex, running through the colours while the house applauds at the end
    U.uCol.value.set(P.glow).lerp(exCol.set(P.ex), st.ex);
    if (outro > 0) U.uCol.value.lerp(exCol.setHSL((t * 0.25) % 1, 0.85, 0.6), outro);
    U.uRing.value = (0.22 + 0.5 * v * still + 0.5 * outro) * P.glowK * (1 - 0.6 * st.think) * flicker(t);
    U.uSpin.value = t * 7;
    U.uSpinK.value = Math.max(st.think, 0.8 * outro) * P.glowK;

    // legs (anchor frame): hips under the front of the body; feet stick out over the cushion edge
    body.updateMatrix();
    const sw = P.swing * still;
    const cross = ease((Math.sin(t * 0.31) - 0.35) / 0.3) * (talking ? 0 : 1) * (1 - happy) * still; // now and then, while listening
    for (const L of legs) {
      const s = L.side;
      const ph = s > 0 ? 0 : Math.PI;
      hip.set(s * 0.13, 0.1, R * 0.62).applyMatrix4(body.matrix);
      // swinging alternately (slow while listening, with the voice while talking)
      const swing = Math.sin(t * (talking ? 4.2 : 2.4) + ph) * 0.06 * sw;
      // over the cushion edge and hanging in the air (they don't reach the floor)
      let fx = s * (0.2 - 0.09 * st.fine), // "I'm fine": feet together
        fy = -0.06 + swing + v * 0.05 * Math.sin(t * 11 + ph) * still - 0.03 * st.fine,
        fz = 0.72;
      // crossed at the ankles
      fx += cross * -s * 0.16;
      fy += cross * (s > 0 ? 0.05 : -0.02);
      // happy: kicking
      fy += happy * 0.12 * Math.abs(Math.sin(t * 10 + ph)) * still;
      // thinking: one foot taps fast
      if (s > 0) fy += st.think * 0.04 * Math.sin(t * 16);
      foot.set(fx, fy, fz);
      // the knee: out over the cushion edge, so the leg bends down over it
      mid.copy(hip).add(foot).multiplyScalar(0.5);
      mid.z += 0.04;
      mid.y += 0.07;
      L.hose.update(hip, mid, foot, LEG_R);
      L.shoe.position.copy(foot);
      L.shoe.rotation.set(-0.1 + (fy + 0.06) * 1.8, s * 0.15 * still + cross * -s * 0.3, 0);
    }
    // the cord's first stretch: from the foot (moves with the body) to where it lies on the cushion
    cordOut.copy(CORD_EXIT).applyMatrix4(body.matrix);
    cordMid.copy(cordOut).add(cordAt).multiplyScalar(0.5);
    cordMid.y = Math.max(cordOut.y, cordAt.y) + 0.012;
    cordHose.update(cordOut, cordMid, cordAt, () => CORD_R);
    smoke(t);
  }

  const top = new THREE.Object3D();
  top.position.y = H + 0.05;
  body.add(top);
  // by its right shoulder (seen from the front) – the bubble goes there in the "I'm fine" special, the smoke rises from the top
  const side = new THREE.Object3D();
  side.position.set(R + 0.04, H * 0.8, 0.1);
  body.add(side);
  return {
    group: root,
    body,
    top,
    side,
    update: apply,
  };
}
