// Ruchy sceniczne diwy: każda funkcja (u, b, t) → częściowa poza; u = beat od początku ruchu (0..8), b = beat globalny.
// Poza liczona wyłącznie z czasu – można przewijać, a bezwładność = ta sama poza chwilę wcześniej.

const fr = (x) => x - Math.floor(x);
const pulse = (b, k = 5) => Math.exp(-fr(b) * k);
const sm = (x) => x * x * (3 - 2 * x);
/** klatki kluczowe [[czas, wartość], ...] z wygładzeniem */
export function kf(u, keys) {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (u <= t1) return v0 + (v1 - v0) * sm((u - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
}

const BODY = ['x', 'z', 'face', 'lift', 'crouch', 'hipX', 'hipTwist', 'hipTilt', 'lean', 'leanSide', 'twist', 'nod', 'tilt', 'turn'];
const SIDE = ['raise', 'fwd', 'bend', 'bendUp', 'armTwist', 'spread', 'shake', 'point', 'curl', 'flex', 'thigh', 'side', 'knee', 'foot', 'legTwist'];
export const POSE_KEYS = [...BODY, ...SIDE.flatMap((k) => [k + 'L', k + 'R'])];
const DEF = Object.fromEntries(POSE_KEYS.map((k) => [k, 0]));
DEF.curlL = DEF.curlR = 0.3;
DEF.spreadL = DEF.spreadR = 0.15;
DEF.bendL = DEF.bendR = 0.15;

export const MOVES = {
  spiew: {
    label: 'śpiew przy mikrofonie',
    ekran: () => ({ mode: 'fala' }),
    fn: (u, b) => {
      const p = pulse(b);
      const sw = Math.sin(Math.PI * b);
      const g = Math.sin((Math.PI * b) / 2);
      return {
        crouch: 0.012 + 0.012 * p,
        hipX: 0.022 * sw,
        hipTilt: 0.12 * sw,
        hipTwist: 0.08 * sw,
        lean: 0.05,
        leanSide: -0.06 * sw,
        nod: 0.1 * p - 0.06,
        tilt: 0.1 * g,
        // prawa ręka trzyma statyw mikrofonu
        raiseR: -0.5,
        fwdR: 1.15,
        bendR: 0.75,
        armTwistR: 0.4,
        curlR: 0.9,
        // lewa gestykuluje na beat
        raiseL: 0.55 + 0.25 * g,
        fwdL: 0.55,
        bendL: 1.25 - 0.45 * p,
        armTwistL: -0.2,
        spreadL: 0.4 + 0.6 * p,
        curlL: 0.1,
        flexL: -0.3 * p,
        kneeL: 0.12 * Math.max(0, sw),
        kneeR: 0.12 * Math.max(0, -sw),
      };
    },
  },
  biodra: {
    label: 'krążenie biodrami (przy mikrofonie)',
    ekran: () => ({ mode: 'oczy' }),
    look: (u, b) => Math.cos(Math.PI * b),
    fn: (u, b) => {
      // obie dłonie na statywie, biodra kreślą kółko (jedno na 2 beaty); przez 4 beaty zjeżdża w dół, potem wraca,
      // w drugiej połowie kółka w przeciwną stronę
      const dir = u < 4 ? 1 : -1;
      const ph = Math.PI * b * dir;
      const cx = Math.cos(ph);
      const sz = Math.sin(ph);
      const down = kf(u, [[0, 0], [3.6, 1], [4.4, 1], [8, 0]]);
      const env = kf(u, [[0, 0.5], [0.6, 1], [7.4, 1], [8, 0.5]]);
      return {
        crouch: 0.015 + 0.06 * down + 0.008 * (1 + sz) * env,
        hipX: 0.045 * cx * env,
        hipTilt: 0.16 * cx * env,
        hipTwist: 0.1 * sz * env,
        lean: 0.06 + 0.07 * sz * env + 0.05 * down, // biodra w tył – tułów do przodu
        leanSide: -0.1 * cx * env,
        twist: -0.04 * sz * env,
        tilt: 0.12 * cx * env,
        nod: -0.04 - 0.05 * sz * env + 0.06 * down,
        // obie dłonie na statywie mikrofonu (prawa jak w śpiewie, lewa w lustrze)
        raiseR: -0.5,
        fwdR: 1.15 + 0.1 * down,
        bendR: 0.75,
        armTwistR: 0.4,
        curlR: 0.9,
        raiseL: -0.5,
        fwdL: 1.15 + 0.1 * down,
        bendL: 0.75,
        armTwistL: 0.4,
        curlL: 0.9,
        kneeL: 0.06 * down + 0.14 * Math.max(0, cx) * env,
        kneeR: 0.06 * down + 0.14 * Math.max(0, -cx) * env,
        footL: 0.1 * Math.max(0, cx) * env,
        footR: 0.1 * Math.max(0, -cx) * env,
      };
    },
  },
  fala: {
    label: 'fala ręką (przy mikrofonie)',
    ekran: () => ({ mode: 'kropki' }),
    fn: (u, b) => {
      // prawa trzyma mikrofon, lewa robi falę bark → łokieć → nadgarstek (opóźnione fazy), ciało faluje razem z nią;
      // 0–4: ręka w bok na wysokości barku, 4–8: fala idzie wyżej, po skosie w górę
      const ph = Math.PI * b; // jedna fala na 2 beaty
      const W = (lag) => Math.sin(ph - lag);
      const high = kf(u, [[0, 0], [3.4, 0], [4.6, 1], [7.2, 1], [8, 0]]);
      const env = kf(u, [[0, 0.3], [0.7, 1], [7.4, 1], [8, 0.3]]);
      return {
        crouch: 0.02 + 0.018 * (1 + W(0)) * env,
        lean: 0.05 + 0.07 * W(0.6) * env,
        hipX: -0.02 * W(0) * env,
        hipTilt: -0.08 * W(0.3) * env,
        leanSide: 0.08 * W(0.9) * env,
        twist: 0.08,
        nod: -0.05 + 0.12 * W(1.5) * env,
        tilt: 0.1 * W(1.8) * env,
        turn: 0.15,
        // prawa trzyma mikrofon (jak w śpiewie)
        raiseR: -0.5,
        fwdR: 1.15,
        bendR: 0.75,
        armTwistR: 0.4,
        curlR: 0.9,
        // lewa: wąż – każdy staw z opóźnieniem względem poprzedniego
        raiseL: 0.3 + (1.05 + 0.5 * high) * env + 0.3 * W(0) * env,
        fwdL: 0.25 + 0.15 * W(0.4) * env,
        bendUpL: 0.55 * W(1.1) * env,
        bendL: 0.15,
        armTwistL: -0.3,
        flexL: 0.75 * W(2.1) * env,
        spreadL: 0.6 * env,
        curlL: 0.3 * (1 - env) + 0.25 * Math.max(0, W(2.6)),
        kneeL: 0.1 * Math.max(0, W(0)),
        kneeR: 0.1 * Math.max(0, -W(0)),
      };
    },
  },
  jazz: {
    label: 'jazz hands',
    ekran: (u) => ({ mode: u < 4 ? 'wykrzyknik' : 'haha' }),
    fn: (u, b) => {
      const p = pulse(b);
      const sw = Math.sin(Math.PI * b);
      const open = kf(u, [[0, 0.3], [0.6, 1], [7.4, 1], [8, 0.3]]);
      return {
        z: -0.05,
        crouch: 0.045 + 0.03 * p,
        lean: -0.1,
        hipX: 0.02 * sw,
        hipTilt: 0.08 * sw,
        tilt: 0.22 * sw,
        nod: -0.12,
        raiseL: 0.15 + 0.75 * open,
        raiseR: 0.15 + 0.75 * open,
        fwdL: 0.3,
        fwdR: 0.3,
        bendUpL: 1.55 * open,
        bendUpR: 1.55 * open,
        bendL: 0.25,
        bendR: 0.25,
        spreadL: open,
        spreadR: open,
        curlL: 0,
        curlR: 0,
        shakeL: open,
        shakeR: open,
        thighL: -0.08,
        sideL: 0.12,
        sideR: 0.12,
        kneeL: 0.1,
      };
    },
  },
  charleston: {
    label: 'charleston',
    ekran: () => ({ mode: 'oczy' }),
    look: (u, b) => Math.sin(Math.PI * b),
    fn: (u, b) => {
      const k = Math.sin(Math.PI * b); // co beat noga do przodu / do tyłu
      const sv = Math.sin(2 * Math.PI * b); // obroty stóp (palce do środka / na zewnątrz)
      const fw = Math.max(0, k);
      const bk = Math.max(0, -k);
      return {
        x: -0.32,
        lift: 0.012 * Math.abs(k),
        crouch: 0.03 + 0.02 * Math.abs(sv),
        lean: 0.1 + 0.06 * bk,
        twist: -0.18 * k,
        hipTwist: 0.12 * k,
        hipTilt: 0.06 * k,
        nod: 0.05 * Math.abs(sv),
        tilt: -0.12 * k,
        thighL: -0.62 * fw,
        kneeL: 0.25 * fw,
        footL: 0.4 * fw,
        thighR: 0.55 * bk,
        kneeR: 1.25 * bk,
        footR: 0.5 * bk,
        legTwistL: 0.4 * sv,
        legTwistR: 0.4 * sv,
        sideL: 0.06,
        sideR: 0.06,
        // ręce naprzemiennie, proste, dłonie otwarte
        fwdL: 0.95 * k,
        fwdR: -0.95 * k,
        raiseL: 0.35,
        raiseR: 0.35,
        bendL: 0.2,
        bendR: 0.2,
        spreadL: 1,
        spreadR: 1,
        curlL: 0,
        curlR: 0,
      };
    },
  },
  wskazuje: {
    label: 'wskazuje (roast)',
    ekran: (u) => ({ mode: u < 2 ? 'przewraca' : u < 6 ? 'e404' : 'pytajnik' }),
    fn: (u, b) => {
      const p = pulse(b, 7);
      const target = Math.floor(u / 2) % 2; // co 2 beaty inna ofiara na widowni
      const aim = kf(fr(u / 2) * 2, [[0, target ? 1 : 0], [0.3, target ? 0 : 1], [2, target ? 0 : 1]]);
      const sass = kf(u, [[0, 0], [0.8, 1], [7.4, 1], [8, 0]]);
      return {
        x: 0.0,
        z: 0.0,
        crouch: 0.015,
        hipX: 0.04 * sass,
        hipTilt: 0.2 * sass,
        leanSide: -0.1 * sass,
        twist: 0.12 - 0.2 * aim,
        turn: -0.15 - 0.25 * aim,
        tilt: 0.26 * sass,
        nod: 0.1 * p - 0.03,
        // lewa dłoń na biodrze
        raiseL: 0.85 * sass,
        armTwistL: 1.55 * sass,
        bendL: 2.0 * sass + 0.15,
        curlL: 0.6,
        // prawa wskazuje palcem, z dźgnięciem na beat
        raiseR: 0.2 + 0.4 * aim,
        fwdR: 1.35 * sass,
        bendR: 0.4 - 0.3 * p * sass,
        pointR: sass,
        flexR: 0.1,
        thighR: -0.15 * sass,
        kneeR: 0.35 * sass,
        footR: 0.3 * sass,
      };
    },
  },
  uklon: {
    label: 'ukłon (ciężka głowa)',
    ekran: (u) => ({ mode: u < 4 ? 'oczy' : u < 6.5 ? 'kropki' : 'wzrusza' }),
    fn: (u) => {
      // ukłon, przy którym ciężki monitor prawie ją przewraca
      const lean = kf(u, [[0, 0], [1, 0], [2.6, 0.5], [4.0, 0.5], [4.45, 0.78], [4.9, 0.58], [5.6, 0.45], [6.8, 0], [8, 0]]);
      const bow = Math.min(1, lean / 0.5);
      const st = kf(u, [[4.2, 0], [4.6, 1], [5.6, 1], [6.4, 0]]); // krok ratunkowy
      return {
        x: -0.3,
        z: 0.04 * st,
        crouch: 0.025 * bow,
        lean,
        // w ukłonie zerka ekranem na widownię, potem ciężki monitor ciągnie ją w dół
        nod: kf(u, [[0, 0], [2.6, -0.45], [4.0, -0.45], [4.45, 0.35], [5.2, -0.1], [6.8, 0]]),
        tilt: 0.1 * bow,
        // prawa ręka do piersi, lewa szeroko w bok
        raiseR: 0.35 * bow,
        fwdR: 0.45 * bow,
        bendR: 2.0 * bow,
        armTwistR: 1.45 * bow,
        curlR: 0.2,
        raiseL: 0.95 * bow + 0.5 * st,
        fwdL: -0.25 * bow,
        spreadL: bow,
        curlL: 0,
        // pozycja nóg: lewa krzyżuje się z tyłu (dyg)
        thighL: 0.25 * bow - 0.45 * st,
        kneeL: 0.5 * bow,
        sideL: -0.05 * bow,
        footL: 0.4 * bow,
      };
    },
  },
  shimmy: {
    label: 'shimmy (trzęsie ramionami)',
    ekran: (u) => ({ mode: u < 4 ? 'haha' : 'wykrzyknik' }),
    fn: (u, b) => {
      // szybkie trzęsienie ramion (ósemki), w dół przez 4 beaty i z powrotem; frędzle latają od skrętu tułowia
      const env = kf(u, [[0, 0.4], [0.5, 1], [7.5, 1], [8, 0.4]]);
      const sh = Math.sin(Math.PI * 4 * b) * env;
      const down = kf(u, [[0, 0], [3.6, 1], [4.4, 1], [8, 0]]);
      const sw = Math.sin(Math.PI * b);
      return {
        x: -0.32,
        crouch: 0.015 + 0.075 * down,
        lean: -0.12 + 0.1 * down,
        twist: 0.2 * sh,
        hipTwist: -0.06 * sh,
        hipX: 0.015 * sw,
        hipTilt: 0.05 * sw,
        turn: -0.14 * sh,
        tilt: 0.12 * sw,
        nod: -0.1 + 0.08 * down,
        // ręce nisko, rozłożone i lekko do tyłu – tułów ma wolną drogę
        raiseL: 0.6,
        raiseR: 0.6,
        fwdL: -0.2,
        fwdR: -0.2,
        bendL: 0.35,
        bendR: 0.35,
        spreadL: 1,
        spreadR: 1,
        curlL: 0,
        curlR: 0,
        flexL: 0.3,
        flexR: 0.3,
        sideL: 0.1,
        sideR: 0.1,
        kneeL: 0.08 * down,
        kneeR: 0.08 * down,
      };
    },
  },
  piruet: {
    label: 'piruet (obrót)',
    ekran: (u) => ({ mode: u < 2 ? 'oczy' : u < 4.2 ? 'ladowanie' : 'wykrzyknik' }),
    fn: (u, b) => {
      // zamach (0–2), pełny obrót na palcach (2–3,8), lądowanie „voilà” z ręką w górze, powrót
      const wind = kf(u, [[0, 0], [1.6, 1], [2, 1], [2.4, 0]]);
      const spin = kf(u, [[2, 0], [3.8, 2 * Math.PI]]);
      const up = kf(u, [[1.6, 0], [2.2, 1], [3.6, 1], [4.1, 0]]); // ręce nad głową w obrocie
      const ta = kf(u, [[3.6, 0], [4.1, 1], [6.6, 1], [7.8, 0]]); // voilà
      const p = pulse(b) * ta;
      return {
        x: 0.3,
        face: 0.45 * wind + (spin % (2 * Math.PI)),
        lift: 0.014 * up,
        crouch: 0.05 * wind + 0.03 * ta,
        lean: 0.06 * wind - 0.1 * ta,
        twist: 0.25 * wind,
        hipTilt: 0.12 * ta,
        leanSide: -0.08 * ta,
        tilt: 0.22 * ta,
        nod: -0.15 * ta + 0.06 * p,
        // obrót: ręce w V nad głową; voilà: lewa w górę po skosie, prawa w bok
        raiseL: 0.25 + 0.5 * wind + 2.2 * up + 2.0 * ta,
        raiseR: 0.25 + 0.5 * wind + 2.2 * up + 0.9 * ta,
        fwdL: 0.6 * wind + 0.25 * ta,
        fwdR: -0.3 * wind + 0.3 * ta,
        bendL: 0.9 * wind + 0.15,
        bendR: 0.9 * wind + 0.15,
        bendUpR: 0.5 * ta,
        spreadL: up + ta,
        spreadR: up + ta,
        curlL: 0.3 * (1 - up - ta),
        curlR: 0.3 * (1 - up - ta),
        flexR: -0.4 * ta,
        // lewa noga na palcach przy zamachu i w obrocie, w voilà wystawiona w bok na pięcie
        thighL: -0.1 * wind - 0.22 * ta,
        kneeL: 0.5 * wind + 0.25 * up,
        footL: 0.5 * wind - 0.4 * ta,
        sideL: 0.2 * ta,
        footR: 0.3 * up,
      };
    },
  },
  kankan: {
    label: 'kankan (wysokie kopnięcia)',
    ekran: (u) => ({ mode: u < 4 ? 'wykrzyknik' : 'haha' }),
    fn: (u, b) => {
      // na 2 beaty: kolano w górę, na beat kopnięcie prostą nogą; najpierw lewa, potem prawa
      const leg = Math.floor(u / 2) % 2 ? 'R' : 'L';
      const other = leg === 'L' ? 'R' : 'L';
      const w = fr(u / 2) * 2;
      const thigh = kf(w, [[0, 0], [0.35, -1.15], [0.85, -1.15], [1.08, -1.55], [1.55, -1.5], [2, 0]]);
      const knee = kf(w, [[0, 0], [0.35, 1.6], [0.85, 1.6], [1.08, 0.04], [1.55, 0.08], [2, 0]]);
      const foot = kf(w, [[0, 0], [0.35, 0.5], [1.08, 0.75], [1.55, 0.7], [2, 0]]);
      const k = kf(w, [[0, 0], [0.4, 1], [1.6, 1], [2, 0]]);
      const s = leg === 'L' ? 1 : -1;
      const hop = pulse(b, 7);
      return {
        x: -0.3,
        face: 0.55 * s * k, // obrót w stronę kopiącej nogi – kopnięcie widać z boku, nie prosto w kamerę
        lift: 0.012 * hop,
        crouch: 0.02 + 0.015 * (1 - hop),
        lean: -0.14 * k,
        leanSide: -0.08 * s * k,
        hipTilt: 0.06 * s * k,
        tilt: 0.2 * s * k,
        nod: -0.08 - 0.06 * hop,
        // obie dłonie na biodrach
        raiseL: 0.85,
        armTwistL: 1.55,
        bendL: 2.15,
        curlL: 0.6,
        raiseR: 0.85,
        armTwistR: 1.55,
        bendR: 2.15,
        curlR: 0.6,
        ['thigh' + leg]: thigh,
        ['knee' + leg]: knee,
        ['foot' + leg]: foot,
        ['side' + leg]: 0.2 * k,
        ['knee' + other]: 0.12 * (1 - hop),
      };
    },
  },
  pstryk: {
    label: 'pstrykanie palcami (luz)',
    ekran: () => ({ mode: 'oczy' }),
    look: (u, b) => Math.sin((Math.PI * b) / 2),
    fn: (u, b) => {
      // luzackie bujanie z ugięciem kolan na zmianę; pstryknięcia obiema dłońmi na co drugi beat (2 i 4)
      const sw = Math.sin(Math.PI * b);
      const odd = (((Math.floor(b) % 2) + 2) % 2) === 1;
      const sn = odd ? pulse(b, 6) : 0;
      const bob = pulse(b, 4);
      const g = Math.sin((Math.PI * b) / 2);
      return {
        x: 0.0,
        crouch: 0.02 + 0.02 * bob,
        hipX: 0.035 * sw,
        hipTilt: 0.14 * sw,
        hipTwist: 0.1 * sw,
        leanSide: -0.07 * sw,
        lean: -0.04,
        twist: 0.12 * g,
        turn: -0.25 * g,
        tilt: 0.14 * sw,
        nod: 0.12 * bob - 0.05,
        // przedramiona przed sobą, dłonie na wysokości piersi, pstryk: dłoń szarpie w dół, palce się zwijają
        raiseL: 0.12,
        raiseR: 0.12,
        fwdL: 0.5 - 0.12 * sn,
        fwdR: 0.5 - 0.12 * sn,
        bendL: 1.65 - 0.25 * sn,
        bendR: 1.65 - 0.25 * sn,
        bendUpL: -0.15,
        bendUpR: -0.15,
        armTwistL: -0.3,
        armTwistR: -0.3,
        flexL: -0.6 * sn,
        flexR: -0.6 * sn,
        curlL: 0.15 + 0.85 * sn,
        curlR: 0.15 + 0.85 * sn,
        spreadL: 0.2,
        spreadR: 0.2,
        kneeL: 0.22 * Math.max(0, sw),
        kneeR: 0.22 * Math.max(0, -sw),
        footL: 0.2 * Math.max(0, sw),
        footR: 0.2 * Math.max(0, -sw),
      };
    },
  },
  dramat: {
    label: 'dramat (omdlenie jak w niemym kinie)',
    ekran: (u) => ({ mode: u < 5.2 ? 'kropki' : 'haha' }),
    fn: (u, b) => {
      // dłoń do czoła, odchylenie w tył, westchnienia… i nagle „żartowałam” – prostuje się jak gdyby nigdy nic
      const dr = kf(u, [[0, 0], [1.6, 1], [5, 1], [5.4, 0]]);
      const sigh = Math.sin(Math.PI * Math.max(0, u - 1.6)) * kf(u, [[1.6, 0], [2.2, 1], [4.6, 1], [5, 0]]);
      const ok = kf(u, [[5, 0], [5.4, 1], [7, 1], [8, 0]]); // wyprostowana, dumna
      const p = pulse(b) * ok;
      return {
        x: 0.3,
        crouch: 0.02 * dr + 0.012 * sigh,
        lean: -0.2 * dr - 0.04 * sigh,
        leanSide: 0.14 * dr,
        twist: -0.15 * dr,
        hipTilt: -0.1 * dr + 0.1 * ok,
        tilt: 0.2 * dr - 0.12 * ok,
        nod: -0.35 * dr + 0.05 * sigh + (-0.12 + 0.08 * p) * ok,
        turn: 0.2 * dr,
        // prawa: grzbiet dłoni do czoła (do monitora)
        raiseR: 0.2 + 1.65 * dr,
        fwdR: 0.75 * dr,
        bendR: 0.15 + 1.75 * dr,
        armTwistR: -0.5 * dr,
        flexR: 0.5 * dr,
        curlR: 0.3 - 0.3 * dr,
        spreadR: 0.4 * dr,
        // lewa opada w bok i do tyłu, dłoń otwarta; po „żartowałam” – na biodro
        raiseL: 0.2 + 0.55 * dr + 0.65 * ok,
        fwdL: -0.45 * dr,
        bendL: 0.15 + 0.1 * dr + 1.85 * ok,
        armTwistL: 1.55 * ok,
        spreadL: dr,
        curlL: 0.3 - 0.3 * dr + 0.3 * ok,
        flexL: -0.3 * dr,
        // lewa noga zgięta w kolanie, na palcach
        thighL: -0.25 * dr,
        kneeL: 0.6 * dr,
        footL: 0.55 * dr,
      };
    },
  },
  palec: {
    label: 'nie-nie (grozi palcem)',
    ekran: (u) => ({ mode: u < 3 ? 'przewraca' : 'wykrzyknik' }),
    fn: (u, b) => {
      // „tsk tsk”: lewa na biodrze, prawa z palcem w górze macha na ósemki, głowa kręci przeciwnie
      const sass = kf(u, [[0, 0], [0.7, 1], [7.3, 1], [8, 0]]);
      const wag = Math.sin(Math.PI * 2 * b) * sass;
      const sw = Math.sin(Math.PI * b);
      return {
        x: 0.3,
        crouch: 0.015,
        hipX: 0.035 * sw * sass,
        hipTilt: (0.2 + 0.06 * sw) * sass,
        leanSide: -0.1 * sass,
        lean: -0.04,
        turn: -0.18 * wag,
        tilt: 0.18 * sass - 0.08 * sw * sass,
        nod: -0.05,
        raiseL: 0.85 * sass,
        armTwistL: 1.55 * sass,
        bendL: 2.0 * sass + 0.15,
        curlL: 0.6,
        raiseR: 0.3 + 0.3 * sass,
        fwdR: 0.95 * sass,
        bendR: 0.15 + 1.5 * sass,
        bendUpR: 0.32 * wag,
        armTwistR: 0.25 * sass,
        pointR: sass,
        curlR: 0.3 + 0.6 * sass,
        thighR: -0.12 * sass,
        kneeR: 0.3 * sass,
        footR: 0.3 * sass,
      };
    },
  },
  wzrusza: {
    label: 'wzruszenie ramion (no i co?)',
    ekran: () => ({ mode: 'wzrusza' }),
    fn: (u, b) => {
      // dwa wzruszenia (na beat 0 i 4): podskok ramion, dłonie wnętrzem do góry, głowa przechylona
      const v = fr(u / 4) * 4;
      const sh = kf(v, [[0, 0], [0.25, 1], [1.8, 1], [2.6, 0]]);
      const side = Math.floor(u / 4) % 2 ? -1 : 1;
      const pop = Math.exp(-v * 6);
      return {
        x: 0.0,
        lift: 0.008 * pop,
        crouch: 0.02 * (1 - sh) + 0.01,
        lean: -0.06 * sh,
        leanSide: 0.06 * side * sh,
        hipX: -0.025 * side * sh,
        hipTilt: -0.12 * side * sh,
        tilt: 0.3 * side * sh,
        nod: -0.1 * sh,
        turn: 0.12 * side * sh,
        // łokcie przy bokach, przedramiona w bok, dłonie otwarte wnętrzem do góry
        raiseL: 0.15 + 0.25 * sh,
        raiseR: 0.15 + 0.25 * sh,
        fwdL: 0.25 * sh,
        fwdR: 0.25 * sh,
        bendL: 0.2 + 1.2 * sh,
        bendR: 0.2 + 1.2 * sh,
        bendUpL: 0.75 * sh,
        bendUpR: 0.75 * sh,
        armTwistL: -0.6 * sh,
        armTwistR: -0.6 * sh,
        flexL: 0.5 * sh,
        flexR: 0.5 * sh,
        spreadL: 0.15 + 0.85 * sh,
        spreadR: 0.15 + 0.85 * sh,
        curlL: 0.3 * (1 - sh),
        curlR: 0.3 * (1 - sh),
        ['knee' + (side > 0 ? 'R' : 'L')]: 0.2 * sh,
        ['foot' + (side > 0 ? 'R' : 'L')]: 0.25 * sh,
      };
    },
  },
  koniec: {
    label: 'koniec (wyłączenie)',
    ekran: (u) => ({ mode: u < 2 ? 'wykrzyknik' : 'micdrop', off: kf(u, [[4, 0], [5.2, 1]]) }),
    fn: (u, b) => {
      const up = kf(u, [[0, 0], [0.6, 1], [4, 1], [4.6, 0.6]]);
      const slump = kf(u, [[4.8, 0], [5.6, 1]]);
      const p = pulse(b) * (u < 4 ? 1 : 0);
      const dangle = 0.12 * Math.sin(Math.PI * 2 * (u - 5.6) * 0.8) * Math.exp(-Math.max(0, u - 5.6) * 1.5) * slump;
      return {
        crouch: 0.03 * up + 0.07 * slump,
        lean: -0.08 * up + 0.28 * slump,
        nod: -0.1 * up + 0.42 * slump,
        tilt: 0.32 * slump,
        // ta-da: ręce w górę w V
        raiseL: 2.2 * up * (1 - slump) + 0.05 * slump + dangle,
        raiseR: 2.2 * up * (1 - slump) + 0.05 * slump - dangle,
        bendUpL: 0.4 * up * (1 - slump),
        bendUpR: 0.4 * up * (1 - slump),
        fwdL: 0.2 * up + 0.25 * slump,
        fwdR: 0.2 * up + 0.25 * slump,
        bendL: 0.15 + 0.1 * p,
        bendR: 0.15 + 0.1 * p,
        spreadL: up * (1 - slump),
        spreadR: up * (1 - slump),
        curlL: 0.6 * slump,
        curlR: 0.6 * slump,
        kneeL: 0.3 * slump,
        thighL: -0.1 * slump,
        sideR: 0.08 * slump,
      };
    },
  },
};

export const SHOW = ['spiew', 'biodra', 'fala', 'jazz', 'charleston', 'shimmy', 'wskazuje', 'pstryk', 'kankan', 'palec', 'piruet', 'wzrusza', 'dramat', 'uklon', 'koniec'];
export const LEN = 8; // długość ruchu w beatach
export const FIRST = 'spiew'; // poprzednik pierwszego ruchu w trybie „pokaz”
MOVES.koniec.once = true; // nie zapętla się: po wyłączeniu zostaje zgaszona

function movePose(id, u, b) {
  return { ...DEF, ...MOVES[id].fn(u, b) };
}
/** miejsce w ruchu: zapętlone co LEN beatów (koniec – raz, potem stoi) */
const loopU = (id, u) => (MOVES[id].once ? u : fr(u / LEN) * LEN);

/**
 * który ruch i w którym miejscu. mode: klucz ruchu (zapętlony), 'pokaz' (wszystkie po kolei) albo choreografia –
 * tablica [{ b, ruch }] posortowana po b (beat początku; ruch trwa do następnego znacznika i zaczyna się od początku).
 * u – beat od wejścia w ruch (bez zapętlenia, do przenikania), pu – miejsce w poprzednim ruchu.
 */
export function where(mode, b) {
  if (Array.isArray(mode)) {
    let i = -1;
    for (let k = 0; k < mode.length && mode[k].b <= b + 1e-6; k++) i = k;
    if (!mode.length) return { id: FIRST, u: fr(b / LEN) * LEN, prev: null };
    // przed pierwszym znacznikiem: stoi już w miejscu pierwszego ruchu, w jego pozie startowej (bez dojazdu od mikrofonu)
    if (i < 0) return { id: mode[0].ruch, u: 0, prev: null };
    const prev = i > 0 ? mode[i - 1] : null;
    return { id: mode[i].ruch, u: b - mode[i].b, prev: prev?.ruch ?? null, pu: prev ? b - prev.b : 0 };
  }
  if (mode !== 'pokaz') return { id: mode, u: fr(b / LEN) * LEN, prev: null }; // jeden ruch w pętli (też koniec – podgląd)
  const n = SHOW.length;
  const k = Math.floor(b / LEN);
  const i = ((k % n) + n) % n;
  const u = b - k * LEN;
  return { id: SHOW[i], u, prev: SHOW[(i + n - 1) % n], pu: u + LEN };
}

/** pełna poza w beacie b (z przenikaniem między ruchami przez pierwszy beat) */
export function poseAt(mode, b) {
  const w = where(mode, b);
  const P = movePose(w.id, loopU(w.id, w.u), b);
  if (w.prev && w.u < 1) {
    const Q = movePose(w.prev, loopU(w.prev, w.pu), b);
    const k = sm(Math.max(0, w.u));
    for (const key of POSE_KEYS) P[key] = Q[key] + (P[key] - Q[key]) * k;
  }
  return P;
}

export function screenAt(mode, b) {
  const w = where(mode, b);
  const m = MOVES[w.id];
  const u = loopU(w.id, w.u);
  return { ...m.ekran(u), u, look: m.look?.(u, b) ?? 0, ruch: w.id };
}
