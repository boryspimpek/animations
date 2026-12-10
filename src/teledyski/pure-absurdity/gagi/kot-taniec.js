// Gag w zakończeniu: czarny kot (ten sam co na dachach w intro) tańczy na płycie chodnika i wskakuje do drzwi.
// Kot czeka na płycie (domyślnie 35, za drzwiami – bohater tam nie dochodzi): siedzi i kiwa głową w rytm.
// L13 "Pure": staje na tylnych łapach i tańczy – kołysanie na boki co beat, łapa w górę, przytupywanie,
// ugięcie i kiwnięcie głową na beacie, ogon jak metronom. "heavy" → podskok z obrotem, ląduje na "beat" (ta-da!).
// Gdy z chodnika wyrastają drzwi: opada na cztery łapy, patrzy na nie, biegnie i dobiega, kiedy się otwierają.
// Beat przed bohaterem daje susa do środka i znika w progu (przycięcie płaszczyzną drzwi jak u bohatera).
import { beat, beatPos, beatTime } from '../muzyka.js';
import { createCatRig, smooth } from './kot.js';

import { momentValues } from '../../../core/sceny.js';

// momenty (pas „⏱ momenty” na osi czasu; tu domyślne sekundy)
export const MOMENTY = {
  taniec: { t: 55.46, label: 'cat dances' }, // „Pure” (L13) – staje na tylnych łapach
  obrot: { t: 57.741, label: 'cat: spin' }, // „heavy”
  tada: { t: 58.16, label: 'cat: ta-da' }, // „beat”
};

export const CAT_DANCE = { label: 'Cat dances and jumps through the door' };

/**
 * x, z – gdzie tańczy, pojawia – od kiedy tam jest [s], kierunek – obrót przodem do kamery [rad],
 * skala – wielkość kota; door – gag drzwi (x, ZD), stop – chwila [s], w której bohater staje przed drzwiami
 */
export function createCatDance(THREE, kit, { x, z = 0.75, pojawia = 45, kierunek = -2.3, skala = 1.3, door, stop, momenty = {} }) {
  const { taniec: T_UP, obrot: T_HEAVY, tada: T_BEAT } = momentValues(MOMENTY, momenty);
  const rig = createCatRig(THREE, kit);
  const { root, cat, pose } = rig;
  const params = { pojawia, kierunek, skala };

  // cień pod kotem
  const blobGeo = new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2);
  const blob = new THREE.Mesh(blobGeo, null);
  blob.position.y = 0.016;
  kit.reg(blob, 'blob', { edges: false });

  // beaty drzwi: wyrastają (−8), kot rusza (−6), drzwi się otwierają i kot dobiega (−2), sus (−1), bohater staje (0)
  const bpStop = beatPos(stop);
  const BP_RISE = bpStop - 8;
  const BP_RUN = bpStop - 6;
  const BP_OPEN = bpStop - 2;
  const BP_LEAP = bpStop - 1;
  const LEAP = 0.6; // długość susa [beat]
  const Z = z;
  const ZD = door.ZD ?? -0.6;
  const front = new THREE.Vector3(door.x + 0.3, 0, 0.35); // przed drzwiami, z prawej (bohater nadchodzi z lewej)
  const inside = new THREE.Vector3(door.x + 0.05, 0, ZD - 0.8);
  // przycinanie płaszczyzną drzwi: widać tylko część kota przed drzwiami (z > ZD)
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, 1), 100);

  const focus = new THREE.Vector3(x, 0.6, Z);
  const start = new THREE.Vector3(x, 0, Z);
  const p = new THREE.Vector3();
  return {
    rig,
    groups: [root, blob],
    focus,
    clip,
    params,
    update(st) {
      const bp = beatPos(st);
      const show = st >= params.pojawia && bp < BP_LEAP + LEAP;
      root.visible = blob.visible = show;
      clip.constant = bp >= BP_LEAP ? -ZD : 100;
      if (!show) return;
      cat.scale.setScalar(params.skala);
      const { pulse } = beat(st);
      const c = Math.cos(Math.PI * bp); // +1 / −1 na kolejnych beatach
      const snap = Math.sign(c) * Math.pow(Math.abs(c), 0.6); // dłużej trzyma pozę na beacie
      const P = { t: st };
      let yaw = params.kierunek;
      let y = 0;
      p.copy(start);

      if (bp < BP_RISE) {
        // ---- taniec w miejscu (do chwili, gdy wyrastają drzwi)
        const up = smooth((st - T_UP) / 0.35);
        const sit = 1 - up;
        Object.assign(P, {
          sit,
          up,
          roll: (0.05 * sit + 0.2 * up) * snap,
          armL: Math.max(0, snap),
          armR: Math.max(0, -snap),
          stepR: 0.6 * Math.max(0, snap) * up,
          stepL: 0.6 * Math.max(0, -snap) * up,
          dip: 0.1 * pulse * up,
          nod: pulse,
          tailSwing: Math.sin((Math.PI * bp) / (1 + sit)),
        });
        // "heavy" → podskok z obrotem, lądowanie na "beat"; potem obie łapy w górę (ta-da)
        const h = (st - T_HEAVY) / (T_BEAT - T_HEAVY);
        if (h >= 0 && h < 1) {
          y = 0.5 * 4 * h * (1 - h);
          yaw -= 2 * Math.PI * smooth(h);
          Object.assign(P, { armL: 1, armR: 1, stepL: 0.7, stepR: 0.7, roll: 0, dip: 0 });
        }
        const td = st - T_BEAT;
        if (td >= 0 && td < 0.9) {
          const k = 1 - smooth((td - 0.5) / 0.4);
          P.armL = P.armL * (1 - k) + k;
          P.armR = P.armR * (1 - k) + k;
          P.roll *= 1 - k;
          P.dip = Math.max(P.dip, 0.28 * Math.exp(-td * 9));
        }
      } else if (bp < BP_RUN) {
        // ---- drzwi wyrastają: opada na cztery łapy i patrzy na nie
        const w = bp - BP_RISE;
        const up = 1 - smooth(w / 0.8);
        Object.assign(P, { up, roll: 0.2 * snap * up, look: -0.7 * smooth((w - 0.3) / 0.6), land: up > 0 ? 0 : Math.max(0, 1 - (w - 0.8) / 0.4) });
      } else if (bp < BP_OPEN) {
        // ---- biegnie do drzwi; na ostatnim beacie skręca przodem do nich
        const u = (bp - BP_RUN) / (BP_OPEN - BP_RUN);
        p.lerpVectors(start, front, smooth(u) * 0.15 + u * 0.85);
        const dist = p.distanceTo(start);
        yaw = params.kierunek + (-Math.PI - params.kierunek) * smooth(u / 0.12) - (Math.PI / 2) * smooth((u - 0.8) / 0.2);
        Object.assign(P, { walk: smooth(u * 8), phase: (2 * Math.PI * dist) / (0.45 * params.skala), look: -0.7 * (1 - smooth(u / 0.15)) });
      } else if (bp < BP_LEAP) {
        // ---- drzwi się otwierają: przyczajenie
        p.copy(front);
        yaw = -1.5 * Math.PI;
        Object.assign(P, { crouch: smooth((bp - BP_OPEN) / 0.4) });
      } else {
        // ---- sus do środka (w progu znika)
        const u = Math.min(1, (bp - BP_LEAP) / LEAP);
        p.lerpVectors(front, inside, u);
        y = 0.4 * 4 * u * (1 - u);
        yaw = -1.5 * Math.PI;
        Object.assign(P, { air: 1, airU: u, pitch: 0.6 * (1 - 2 * u) });
      }
      root.position.set(p.x, y, p.z);
      root.rotation.set(0, yaw, 0);
      pose(P);
      blob.position.set(p.x, 0.016, p.z);
      blob.scale.setScalar(params.skala * Math.max(0.2, 1 - y * 1.2));
      blob.visible = p.z > ZD;
      focus.set(p.x, 0.6, p.z);
    },
    dispose() {
      rig.dispose();
      blobGeo.dispose();
    },
  };
}
